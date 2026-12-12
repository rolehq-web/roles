import crypto from "crypto";
import db from "../../../config/db.js";
import common from "../../../config/common.js";
import constant from "../../../config/constant.js";
import middleware from "../../../middleware/middleware.js";
import cloudinary from "../../../config/cloudinary.js";

const { RESUMES, RESUME_STORAGE, CLOUDINARY } = constant;

// ---------- Helpers ----------

const RESUME_COLUMNS = "id, name, tags, original_name, file_type, size_bytes, document_id, is_default, created_at";

const CONTENT_TYPES = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

// One resume for the app (never stored_name or sha256)
const resumeView = (row) => ({
    id: row.id,
    name: row.name,
    tags: row.tags,
    file_name: row.original_name,
    file_type: row.file_type,
    size_bytes: row.size_bytes,
    is_default: row.is_default === 1,
    from_verification: row.document_id !== null,
    uploaded_at: row.created_at,
});

// The job seeker's resumes: the default first, then the newest
const loadResumes = async (client, userId) => {
    const result = await client.query(
        `SELECT ${RESUME_COLUMNS} FROM candidate_resumes
         WHERE user_id = $1 AND is_deleted = 0
         ORDER BY is_default DESC, created_at DESC, id DESC`,
        [userId],
    );
    return result.rows.map(resumeView);
};

// What every resume API answers: the list and the upload limits
const listData = async (client, userId) => ({
    resumes: await loadResumes(client, userId),
    limits: { max: RESUMES.MAX, max_mb: RESUMES.MAX_MB, types: RESUMES.TYPES },
});

// Runs work(client) in a transaction with the user's row locked: two requests of one user at the same moment
// (two uploads, upload + make default) can't leave two defaults or pass RESUMES.MAX.
// work returns a language key to refuse (everything is rolled back), or nothing to save
const inUserTransaction = async (userId, work) => {
    const client = await db.connect();
    try {
        await client.query("BEGIN");
        await client.query("SELECT id FROM users WHERE id = $1 FOR UPDATE", [userId]);
        const errorKey = await work(client);
        await client.query(errorKey ? "ROLLBACK" : "COMMIT");
        return errorKey || null;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const countResumes = async (client, userId) => {
    const result = await client.query(
        "SELECT COUNT(*)::int AS n FROM candidate_resumes WHERE user_id = $1 AND is_deleted = 0",
        [userId],
    );
    return result.rows[0].n;
};

// No default (the first resume, or the default was deleted): the newest one becomes the default
const ensureDefault = async (client, userId) => {
    await client.query(
        `UPDATE candidate_resumes SET is_default = 1
         WHERE id = (SELECT id FROM candidate_resumes WHERE user_id = $1 AND is_deleted = 0
                     ORDER BY created_at DESC, id DESC LIMIT 1)
           AND NOT EXISTS (SELECT 1 FROM candidate_resumes WHERE user_id = $1 AND is_deleted = 0 AND is_default = 1)`,
        [userId],
    );
};

// Erases a deleted resume's file: on Cloudinary, or the encrypted copy here
const removeResumeFile = async (row) => {
    if (row.storage === RESUME_STORAGE.CLOUDINARY) {
        if (cloudinary.isReady()) await cloudinary.removeFile(row.cloudinary_public_id);
        return;
    }
    await common.removeFiles([row.stored_name]);
};

// "Pdf resume - final.pdf" → "Pdf resume - final"
const nameFromFile = (fileName) => fileName.replace(/\.[a-z0-9]{1,5}$/i, "").trim().slice(0, RESUMES.NAME) || "Resume";

// "Product Design, Figma" → ["Product Design", "Figma"] (no repeats, cut to RESUMES.TAGS / RESUMES.TAG)
const parseTags = (text) => {
    const seen = new Set();
    const tags = [];
    for (const raw of (text || "").split(",")) {
        const tag = raw.replace(/\s+/g, " ").trim().slice(0, RESUMES.TAG);
        if (tag && !seen.has(tag.toLowerCase()) && tags.length < RESUMES.TAGS) {
            seen.add(tag.toLowerCase());
            tags.push(tag);
        }
    }
    return tags;
};

// The id in the path, or null
const resumeIdOf = (request) => {
    const id = Number(request.params.id);
    return Number.isInteger(id) && id > 0 ? id : null;
};

// The resume files the job seeker uploaded during verification (RESUMES.IMPORT_STEPS, PDF / Word only) are copied
// into their resumes once. A copy the job seeker deleted is never copied in again (document_id is kept).
// Most useful step first gets the highest id, so with no default yet it becomes the default
export const importVerificationResumes = async (userId) => {
    const pending = await db.query(
        `SELECT d.id, d.original_name, d.stored_name, d.file_type, d.size_bytes, d.sha256
         FROM verification_documents d
         JOIN verification_steps s ON s.id = d.step_id AND s.is_deleted = 0
         WHERE d.user_id = $1 AND d.is_deleted = 0 AND s.step_key = ANY($2::text[]) AND d.file_type = ANY($3::text[])
           AND NOT EXISTS (SELECT 1 FROM candidate_resumes r
                           WHERE r.user_id = d.user_id AND (r.document_id = d.id OR (r.sha256 = d.sha256 AND r.is_deleted = 0)))
         ORDER BY array_position($2::text[], s.step_key::text) DESC, d.id DESC`,
        [userId, RESUMES.IMPORT_STEPS, RESUMES.TYPES],
    );
    if (pending.rows.length === 0) {
        return;
    }

    const written = [];
    try {
        await inUserTransaction(userId, async (client) => {
            let room = RESUMES.MAX - (await countResumes(client, userId));
            for (const doc of pending.rows) {
                if (room <= 0) {
                    break;
                }
                let storedName;
                try {
                    storedName = await common.copyEncryptedFile(userId, doc.stored_name);
                } catch (error) {
                    console.error(`resumeModule: verification document ${doc.id} not copied:`, error.message);
                    continue;
                }
                written.push(storedName);
                // Copied by another request a moment ago (same file): skip it
                const saved = await client.query(
                    `INSERT INTO candidate_resumes (user_id, name, original_name, stored_name, file_type, size_bytes, sha256, document_id)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                     ON CONFLICT (user_id, sha256) WHERE is_deleted = 0 DO NOTHING
                     RETURNING id`,
                    [userId, nameFromFile(doc.original_name), doc.original_name, storedName, doc.file_type,
                        doc.size_bytes, doc.sha256, doc.id],
                );
                if (saved.rows.length === 0) {
                    await common.removeFiles([written.pop()]);
                    continue;
                }
                room -= 1;
            }
            await ensureDefault(client, userId);
        });
    } catch (error) {
        await common.removeFiles(written);
        throw error;
    }
};

// Resumes still kept on this server (copied from verification) are moved to Cloudinary once it is set up, so every
// resume opens from Cloudinary. One user at a time (row locked); a file that fails stays here and is tried next time
export const moveLocalResumesToCloudinary = async (userId) => {
    if (!cloudinary.isReady()) {
        return;
    }
    const local = await db.query(
        "SELECT 1 FROM candidate_resumes WHERE user_id = $1 AND storage = $2 AND is_deleted = 0 LIMIT 1",
        [userId, RESUME_STORAGE.LOCAL],
    );
    if (local.rows.length === 0) {
        return;
    }
    const moved = [];
    await inUserTransaction(userId, async (client) => {
        const rows = await client.query(
            "SELECT id, stored_name, file_type FROM candidate_resumes WHERE user_id = $1 AND storage = $2 AND is_deleted = 0",
            [userId, RESUME_STORAGE.LOCAL],
        );
        for (const row of rows.rows) {
            try {
                const bytes = await common.readEncryptedFile(row.stored_name);
                const uploaded = await cloudinary.uploadResumeBytes(userId, bytes, row.file_type);
                await client.query(
                    `UPDATE candidate_resumes SET storage = $2, cloudinary_public_id = $3, file_url = $4, stored_name = NULL
                     WHERE id = $1`,
                    [row.id, RESUME_STORAGE.CLOUDINARY, uploaded.public_id, cloudinary.fileUrl(uploaded.public_id, uploaded.version)],
                );
                moved.push(row.stored_name);
            } catch (error) {
                console.error(`resumeModule: resume ${row.id} not moved to Cloudinary:`, error.message || error);
            }
        }
    });
    await common.removeFiles(moved);
};

// For Settings: how many resumes and which one is the default
export const resumeSummary = async (userId) => {
    await importVerificationResumes(userId);
    const result = await db.query(
        `SELECT COUNT(*)::int AS count, MAX(name) FILTER (WHERE is_default = 1) AS default_name
         FROM candidate_resumes WHERE user_id = $1 AND is_deleted = 0`,
        [userId],
    );
    return result.rows[0];
};

// A matched recruiter opens the job seeker's default resume: { url, file_name } (a Cloudinary link that works for a
// few minutes). A resume still on this server (copied from verification) is moved to Cloudinary first; only when
// that fails (or Cloudinary isn't set up) is the file itself sent. The caller has checked they matched
export const sendDefaultResume = async (res, candidateId) => {
    await importVerificationResumes(candidateId);
    await moveLocalResumesToCloudinary(candidateId);
    const result = await db.query(
        `SELECT original_name, storage, stored_name, cloudinary_public_id, file_type FROM candidate_resumes
         WHERE user_id = $1 AND is_default = 1 AND is_deleted = 0`,
        [candidateId],
    );
    const row = result.rows[0];
    if (!row) {
        return middleware.sendError(res, "rest_match_no_resume");
    }
    if (row.storage === RESUME_STORAGE.CLOUDINARY && cloudinary.isReady()) {
        return middleware.sendSuccess(res, "rest_keywords_success", {
            url: cloudinary.tempLink(row.cloudinary_public_id),
            file_name: row.original_name,
        });
    }
    const bytes = row.storage === RESUME_STORAGE.CLOUDINARY
        ? await cloudinary.readFile(row.cloudinary_public_id)
        : await common.readEncryptedFile(row.stored_name);
    res.set({
        "Content-Type": CONTENT_TYPES[row.file_type],
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.original_name)}`,
        "Cache-Control": "no-store",
    });
    return res.send(bytes);
};

// ---------- APIs ----------

const resumeModule = {
    // The job seeker's resumes (the resume from verification is copied in the first time)
    async listResumes(request, res) {
        const userId = request.loginUser.id;
        try {
            await importVerificationResumes(userId);
            await moveLocalResumesToCloudinary(userId);
            return middleware.sendSuccess(res, "rest_keywords_success", await listData(db, userId));
        } catch (error) {
            return middleware.sendServerError(res, "resumeModule.listResumes", error);
        }
    },

    // Upload, step 1: the signature the browser needs to upload one file straight to Cloudinary
    // (into resumes/<user id>, under a name the server picks). body: { file_type: pdf | doc | docx }
    async uploadSignature(request, res) {
        const userId = request.loginUser.id;
        try {
            if (!cloudinary.isReady()) {
                return middleware.sendError(res, "rest_resume_upload_unavailable");
            }
            if ((await countResumes(db, userId)) >= RESUMES.MAX) {
                return middleware.sendError(res, "rest_resume_limit", { max: RESUMES.MAX });
            }
            return middleware.sendSuccess(res, "rest_keywords_success", {
                ...cloudinary.signedResumeUpload(userId, request.body.file_type),
                max_mb: RESUMES.MAX_MB,
            });
        } catch (error) {
            return middleware.sendServerError(res, "resumeModule.uploadSignature", error);
        }
    },

    // Upload, step 2: the browser sends what Cloudinary answered (public_id, version, signature) with the name and tags.
    // The server checks the answer really came from Cloudinary and is in the job seeker's folder, reads the file once
    // to check its real type, size and that it isn't saved already, then saves its link. It becomes the default.
    // A refused file is removed from Cloudinary again
    async saveUploadedResume(request, res) {
        const userId = request.loginUser.id;
        const { public_id: publicId, version, signature, file_name: rawFileName } = request.body;
        let keepFile = false;
        try {
            if (!cloudinary.isReady()) {
                return middleware.sendError(res, "rest_resume_upload_unavailable");
            }
            // Not from Cloudinary, or not this job seeker's upload: nothing is touched
            if (!cloudinary.isInResumeFolder(userId, publicId) || !cloudinary.isGenuineUpload(publicId, version, signature)) {
                keepFile = true;
                return middleware.sendError(res, "rest_resume_upload_invalid");
            }
            const already = await db.query(
                "SELECT 1 FROM candidate_resumes WHERE cloudinary_public_id = $1 AND is_deleted = 0",
                [publicId],
            );
            if (already.rows.length > 0) {
                keepFile = true; // sent twice: the first one saved it
                return middleware.sendSuccess(res, "rest_resume_uploaded", await listData(db, userId));
            }

            // The real type from the first bytes (the name only says what it should be), and the size
            const bytes = await cloudinary.readFile(publicId);
            const fileName = common.cleanFileName(rawFileName || publicId.split("/").pop());
            const fileType = common.fileTypeOf({ originalname: publicId, buffer: bytes });
            if (!fileType || !RESUMES.TYPES.includes(fileType)) {
                return middleware.sendError(res, "rest_file_type_not_allowed", { file: fileName, allowed_types: RESUMES.TYPES });
            }
            if (bytes.length > RESUMES.MAX_MB * 1024 * 1024) {
                return middleware.sendError(res, "rest_file_too_large");
            }
            const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
            const name = request.body.name || nameFromFile(fileName);
            const tags = parseTags(request.body.tags);

            const errorKey = await inUserTransaction(userId, async (client) => {
                if ((await countResumes(client, userId)) >= RESUMES.MAX) {
                    return "rest_resume_limit";
                }
                const same = await client.query(
                    "SELECT 1 FROM candidate_resumes WHERE user_id = $1 AND sha256 = $2 AND is_deleted = 0",
                    [userId, sha256],
                );
                if (same.rows.length > 0) {
                    return "rest_resume_duplicate";
                }
                await client.query(
                    "UPDATE candidate_resumes SET is_default = 0 WHERE user_id = $1 AND is_default = 1 AND is_deleted = 0",
                    [userId],
                );
                await client.query(
                    `INSERT INTO candidate_resumes (user_id, name, tags, original_name, storage, cloudinary_public_id, file_url,
                         file_type, size_bytes, sha256, is_default)
                     VALUES ($1, $2, $3::jsonb, $4, $5, $6, $7, $8, $9, $10, 1)`,
                    [userId, name, JSON.stringify(tags), fileName, RESUME_STORAGE.CLOUDINARY, publicId,
                        cloudinary.fileUrl(publicId, version), fileType, bytes.length, sha256],
                );
            });
            if (errorKey) {
                return middleware.sendError(res, errorKey, errorKey === "rest_resume_limit" ? { max: RESUMES.MAX } : null);
            }
            keepFile = true;
            return middleware.sendSuccess(res, "rest_resume_uploaded", await listData(db, userId));
        } catch (error) {
            return middleware.sendServerError(res, "resumeModule.saveUploadedResume", error);
        } finally {
            // Refused (or failed) after the checks passed: the file isn't kept on Cloudinary
            if (!keepFile) {
                await cloudinary.removeFile(publicId);
            }
        }
    },

    // "Make default": the resume recruiters see unless the job seeker picks another
    async makeDefault(request, res) {
        const userId = request.loginUser.id;
        const resumeId = resumeIdOf(request);
        try {
            if (!resumeId) {
                return middleware.sendError(res, "rest_resume_not_found");
            }
            const errorKey = await inUserTransaction(userId, async (client) => {
                const found = await client.query(
                    "SELECT 1 FROM candidate_resumes WHERE id = $1 AND user_id = $2 AND is_deleted = 0",
                    [resumeId, userId],
                );
                if (found.rows.length === 0) {
                    return "rest_resume_not_found";
                }
                await client.query(
                    "UPDATE candidate_resumes SET is_default = 0 WHERE user_id = $1 AND is_default = 1 AND is_deleted = 0 AND id <> $2",
                    [userId, resumeId],
                );
                await client.query("UPDATE candidate_resumes SET is_default = 1 WHERE id = $1 AND is_default = 0", [resumeId]);
            });
            if (errorKey) {
                return middleware.sendError(res, errorKey);
            }
            return middleware.sendSuccess(res, "rest_resume_default_set", await listData(db, userId));
        } catch (error) {
            return middleware.sendServerError(res, "resumeModule.makeDefault", error);
        }
    },

    // Delete a resume (the file is erased, here or on Cloudinary). Deleting the default makes the newest one left the default
    async deleteResume(request, res) {
        const userId = request.loginUser.id;
        const resumeId = resumeIdOf(request);
        let removed = null;
        try {
            if (!resumeId) {
                return middleware.sendError(res, "rest_resume_not_found");
            }
            const errorKey = await inUserTransaction(userId, async (client) => {
                const deleted = await client.query(
                    `UPDATE candidate_resumes SET is_deleted = 1, is_default = 0
                     WHERE id = $1 AND user_id = $2 AND is_deleted = 0 RETURNING storage, stored_name, cloudinary_public_id`,
                    [resumeId, userId],
                );
                if (deleted.rows.length === 0) {
                    return "rest_resume_not_found";
                }
                removed = deleted.rows[0];
                await ensureDefault(client, userId);
            });
            if (errorKey) {
                return middleware.sendError(res, errorKey);
            }
            await removeResumeFile(removed);
            return middleware.sendSuccess(res, "rest_resume_deleted", await listData(db, userId));
        } catch (error) {
            return middleware.sendServerError(res, "resumeModule.deleteResume", error);
        }
    },

    // Open: a Cloudinary link to the file that works for a few minutes (CLOUDINARY.LINK_SECONDS). url null = the
    // file is still on this server (Cloudinary not set up yet): the app reads it with GET /:id/file
    async resumeLink(request, res) {
        const userId = request.loginUser.id;
        const resumeId = resumeIdOf(request);
        try {
            if (!resumeId) {
                return middleware.sendError(res, "rest_resume_not_found");
            }
            const result = await db.query(
                "SELECT storage, cloudinary_public_id FROM candidate_resumes WHERE id = $1 AND user_id = $2 AND is_deleted = 0",
                [resumeId, userId],
            );
            const row = result.rows[0];
            if (!row) {
                return middleware.sendError(res, "rest_resume_not_found");
            }
            const onCloudinary = row.storage === RESUME_STORAGE.CLOUDINARY && cloudinary.isReady();
            return middleware.sendSuccess(res, "rest_keywords_success", {
                url: onCloudinary ? cloudinary.tempLink(row.cloudinary_public_id) : null,
                expires_in_seconds: onCloudinary ? CLOUDINARY.LINK_SECONDS : null,
            });
        } catch (error) {
            return middleware.sendServerError(res, "resumeModule.resumeLink", error);
        }
    },

    // The file itself, to open in the browser (read from Cloudinary or decrypted here). Only the job seeker's own resumes
    async downloadResume(request, res) {
        const userId = request.loginUser.id;
        const resumeId = resumeIdOf(request);
        try {
            if (!resumeId) {
                return middleware.sendError(res, "rest_resume_not_found");
            }
            const result = await db.query(
                `SELECT original_name, storage, stored_name, cloudinary_public_id, file_type
                 FROM candidate_resumes WHERE id = $1 AND user_id = $2 AND is_deleted = 0`,
                [resumeId, userId],
            );
            const row = result.rows[0];
            if (!row) {
                return middleware.sendError(res, "rest_resume_not_found");
            }
            const bytes = row.storage === RESUME_STORAGE.CLOUDINARY
                ? await cloudinary.readFile(row.cloudinary_public_id)
                : await common.readEncryptedFile(row.stored_name);
            res.set({
                "Content-Type": CONTENT_TYPES[row.file_type],
                "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.original_name)}`,
                "Cache-Control": "no-store",
            });
            return res.send(bytes);
        } catch (error) {
            return middleware.sendServerError(res, "resumeModule.downloadResume", error);
        }
    },
};

export default resumeModule;
