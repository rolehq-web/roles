import db from "../../../config/db.js";
import constant from "../../../config/constant.js";
import middleware from "../../../middleware/middleware.js";
import { cleanProfile } from "../../../config/profileExtractor.js";
import { startProfileBuild } from "../../../config/profileBuilder.js";
import { loadResumePoint } from "./onboardingModule.js";
import common from "../../../config/common.js";
import cloudinary from "../../../config/cloudinary.js";

const { ONBOARDING_STEP, PROFILE_SOURCES, PROFILE_STATUS, BUILD_STATUS, VERIFICATION_STATUS, PROFILE_FILES, RESUME_STORAGE } = constant;

const FILE_CONTENT_TYPES = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    png: "image/png",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

// Keeps only file ids that are the user's own uploads (proof on entries, file on projects); anything else → null
const keepOwnFiles = async (client, userId, p) => {
    const lists = [p.experience, p.education, p.certifications];
    const ids = [...lists.flat().map((e) => e.proof_file_id), ...p.projects.map((x) => x.file_id)].filter(Boolean);
    if (ids.length === 0) {
        return;
    }
    const own = await client.query(
        "SELECT id FROM profile_files WHERE user_id = $1 AND is_deleted = 0 AND id = ANY($2::bigint[])",
        [userId, ids],
    );
    const ok = new Set(own.rows.map((row) => Number(row.id)));
    lists.flat().forEach((e) => { if (e.proof_file_id && !ok.has(e.proof_file_id)) e.proof_file_id = null; });
    p.projects.forEach((x) => { if (x.file_id && !ok.has(x.file_id)) x.file_id = null; });
};

// ---------- Helpers ----------

const PROFILE_COLUMNS = `full_name, headline, city, about, experience, education, skills, certifications, projects,
    strengths, growth_areas, disability, date_of_birth, gender, extracted,
    source, status, build_status, build_error, published_at, updated_at`;

// ---------- Which entries come from the documents ----------
// An entry keeps from_documents only when it is exactly (any case / spacing) an entry the resume had (`extracted`):
// changed or added by hand → self-declared. Decided here, never taken from what the app sends
const norm = (value) => (value === null || value === undefined ? "" : String(value).toLowerCase().replace(/\s+/g, " ").trim());
const ENTRY_KEYS = {
    experience: (e) => [e.title, e.company, e.start, e.end, e.is_current].map(norm).join("|"),
    education: (e) => [e.degree, e.field, e.institution, e.start_year, e.year].map(norm).join("|"),
    certifications: (c) => [c.name, c.issuer, c.year].map(norm).join("|"),
};
const markFromDocuments = (list, extracted, kind) => {
    const fromResume = new Set((extracted?.[kind] || []).map(ENTRY_KEYS[kind]));
    return list.map((entry) => ({ ...entry, from_documents: fromResume.has(ENTRY_KEYS[kind](entry)) }));
};

// Where a job seeker may save their card: right after verification, and later from the app
const SAVE_STEPS = [ONBOARDING_STEP.BUILD_PROFILE, ONBOARDING_STEP.ACTIVE];

// "2023-04" → months since year 0 ("2023" counts from January)
const toMonth = (text) => {
    if (!text) {
        return null;
    }
    const [year, month] = text.split("-").map(Number);
    return year * 12 + (month ? month - 1 : 0);
};

// Months of work experience: every job's months counted once, even when two jobs overlap
export const experienceMonths = (experience) => {
    const now = new Date();
    const thisMonth = now.getFullYear() * 12 + now.getMonth();
    const ranges = experience
        .map((e) => [toMonth(e.start), e.is_current ? thisMonth : toMonth(e.end)])
        .filter(([start, end]) => start !== null && end !== null && end >= start)
        .sort((a, b) => a[0] - b[0]);

    let total = 0;
    let lastEnd = -1;
    for (const [start, end] of ranges) {
        const from = Math.max(start, lastEnd + 1);
        if (end >= from) {
            total += end - from + 1;
            lastEnd = end;
        }
    }
    return ranges.length > 0 ? total : null;
};

// Does the name on the documents look like the account's name? (a shared word of 2+ letters, any case / order).
// false → the app warns the job seeker: these may be someone else's documents
const nameMatches = (a, b) => {
    const words = (name) => new Set((name || "").toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 1));
    const first = words(a);
    return [...words(b)].some((w) => first.has(w));
};

// Is there a card to show? (a row made by a build that is running or failed holds none yet)
const hasCard = (row) => row.status === PROFILE_STATUS.PUBLISHED || row.build_status === BUILD_STATUS.DONE
    || (row.build_status === null && Boolean(row.full_name));

// The card for the app. Each experience / education / certification entry gets verified: true only when it comes
// from the documents AND the documents passed the check after Submit (users.verification_status = verified).
// Everything else shows "Add proof" (self-declared)
const profileView = (row, account) => {
    const isVerified = account.verification_status === VERIFICATION_STATUS.VERIFIED;
    const withBadge = (list) => list.map(({ from_documents: fromDocuments, ...entry }) => ({
        ...entry,
        from_documents: Boolean(fromDocuments),
        verified: Boolean(fromDocuments) && isVerified,
    }));
    const experience = withBadge(row.experience);
    const education = withBadge(row.education);
    const certifications = withBadge(row.certifications);
    return {
        full_name: row.full_name,
        headline: row.headline,
        city: row.city,
        about: row.about,
        experience,
        education,
        skills: row.skills,
        certifications,
        projects: row.projects,
        strengths: row.strengths,
        growth_areas: row.growth_areas,
        disability: row.disability,
        date_of_birth: row.date_of_birth, // "YYYY-MM-DD" from DigiLocker (identity step), or null
        gender: row.gender,
        source: row.source,
        status: row.status,
        experience_months: experienceMonths(row.experience),
        name_matches_account: row.full_name ? nameMatches(row.full_name, account.full_name) : true,
        // entries recruiters see as self-declared
        needs_proof: [...experience, ...education, ...certifications].filter((e) => !e.verified).length,
        published_at: row.published_at,
        updated_at: row.updated_at,
    };
};

// What GET /profile/me and POST /profile/auto-build answer: the build's state, and the card when there is one.
// build.status: null (never built), building, done, failed (build.message says why, in the request's language)
const profileState = (res, row, account) => ({
    build: {
        status: row?.build_status ?? null,
        message: row?.build_status === BUILD_STATUS.FAILED && row.build_error ? middleware.translate(res, row.build_error) : null,
        // Only an unexpected error is worth "Try again": the same documents give the same result
        can_retry: row?.build_status === BUILD_STATUS.FAILED && row.build_error === "rest_profile_build_failed",
    },
    can_auto_build: account.onboarding_step === ONBOARDING_STEP.BUILD_PROFILE && row?.status !== PROFILE_STATUS.PUBLISHED,
    // The check of the documents after Submit: pending (up to 7 days), verified, failed
    verification: { status: account.verification_status, due_at: account.verification_due_at },
    // From DigiLocker, also while there is no card yet ("Write your card" shows it)
    date_of_birth: row?.date_of_birth ?? null,
    profile: row && hasCard(row) ? profileView(row, account) : null,
});

const loadAccount = async (client, userId, lock = false) => {
    const result = await client.query(
        `SELECT id, role, full_name, onboarding_step, candidate_type, company_type, verification_status, verification_due_at
         FROM users WHERE id = $1 AND is_deleted = 0 ${lock ? "FOR UPDATE" : ""}`,
        [userId],
    );
    return result.rows[0];
};

const loadProfileRow = async (userId) => {
    const result = await db.query(
        `SELECT ${PROFILE_COLUMNS} FROM candidate_profiles WHERE user_id = $1 AND is_deleted = 0`,
        [userId],
    );
    return result.rows[0];
};

// ---------- APIs ----------

const profileModule = {
    // Upload a file for the card (form-data "file", purpose proof | project): PDF, JPG, PNG, DOC, DOCX up to
    // PROFILE_FILES.MAX_MB, type checked from the bytes. Answers its id; the app puts it on the entry / project and
    // saves the card. Cloudinary profiles/<user id> (private), or encrypted on this server until Cloudinary is set up
    async uploadFile(request, res) {
        const userId = request.loginUser.id;
        const file = request.file;
        let saved = null;
        try {
            if (!file) {
                return middleware.sendError(res, "rest_file_required");
            }
            const fileName = common.cleanFileName(file.originalname);
            const fileType = common.fileTypeOf(file);
            if (!fileType || !PROFILE_FILES.TYPES.includes(fileType)) {
                return middleware.sendError(res, "rest_file_type_not_allowed", { file: fileName, allowed_types: PROFILE_FILES.TYPES });
            }
            if (cloudinary.isReady()) {
                const up = await cloudinary.uploadPrivateBytes(`${PROFILE_FILES.CLOUDINARY_FOLDER}/${userId}`, file.buffer, fileType);
                saved = { storage: RESUME_STORAGE.CLOUDINARY, cloudinary_public_id: up.public_id, stored_name: null };
            } else {
                saved = { storage: RESUME_STORAGE.LOCAL, cloudinary_public_id: null, stored_name: await common.saveEncryptedFile(userId, file.buffer) };
            }
            const row = await db.query(
                `INSERT INTO profile_files (user_id, purpose, original_name, file_type, size_bytes, storage, stored_name, cloudinary_public_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, original_name, file_type, size_bytes`,
                [userId, request.body.purpose, fileName, fileType, file.size, saved.storage, saved.stored_name, saved.cloudinary_public_id],
            );
            const f = row.rows[0];
            return middleware.sendSuccess(res, "rest_profile_file_uploaded", {
                file: { id: Number(f.id), name: f.original_name, type: f.file_type, size: f.size_bytes },
            });
        } catch (error) {
            if (saved?.cloudinary_public_id) await cloudinary.removeFile(saved.cloudinary_public_id);
            if (saved?.stored_name) await common.removeFiles([saved.stored_name]);
            return middleware.sendServerError(res, "profileModule.uploadFile", error);
        }
    },

    // Open a card file: the job seeker's own, or (recruiters) a job seeker they matched with.
    // { url, file_name } (Cloudinary, a few minutes) or the file itself
    async openFile(request, res) {
        const userId = request.loginUser.id;
        const fileId = Number(request.params.id);
        try {
            const result = await db.query(
                `SELECT f.original_name, f.file_type, f.storage, f.stored_name, f.cloudinary_public_id FROM profile_files f
                 WHERE f.id = $1 AND f.is_deleted = 0
                   AND (f.user_id = $2 OR EXISTS (SELECT 1 FROM matches m WHERE m.candidate_id = f.user_id
                                                  AND m.employer_id = $2 AND m.is_deleted = 0))`,
                [Number.isSafeInteger(fileId) ? fileId : 0, userId],
            );
            const row = result.rows[0];
            if (!row) {
                return middleware.sendError(res, "rest_profile_file_not_found");
            }
            if (row.storage === RESUME_STORAGE.CLOUDINARY && cloudinary.isReady()) {
                return middleware.sendSuccess(res, "rest_keywords_success", { url: cloudinary.tempLink(row.cloudinary_public_id), file_name: row.original_name });
            }
            const bytes = row.storage === RESUME_STORAGE.CLOUDINARY
                ? await cloudinary.readFile(row.cloudinary_public_id)
                : await common.readEncryptedFile(row.stored_name);
            res.set({
                "Content-Type": FILE_CONTENT_TYPES[row.file_type],
                "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.original_name)}`,
                "Cache-Control": "no-store",
            });
            return res.send(bytes);
        } catch (error) {
            return middleware.sendServerError(res, "profileModule.openFile", error);
        }
    },

    // The card and the state of its background build. The app polls this every few seconds while
    // build.status is "building"
    async getProfile(request, res) {
        const userId = request.loginUser.id;
        try {
            const account = await loadAccount(db, userId);
            const row = await loadProfileRow(userId);
            return middleware.sendSuccess(res, "rest_keywords_success", profileState(res, row, account));
        } catch (error) {
            return middleware.sendServerError(res, "profileModule.getProfile", error);
        }
    },

    // "Build it from my documents": starts the background build (Submit already starts it; this is for
    // "Try again" or when it never ran). Returns at once; the app polls GET /profile/me.
    // Already built from the same documents → nothing is read again
    async autoBuild(request, res) {
        const userId = request.loginUser.id;
        try {
            const account = await loadAccount(db, userId);
            if (account.onboarding_step !== ONBOARDING_STEP.BUILD_PROFILE) {
                return middleware.sendError(res, "rest_profile_build_not_allowed");
            }
            await startProfileBuild(userId);
            const row = await loadProfileRow(userId);
            return middleware.sendSuccess(res, "rest_keywords_success", profileState(res, row, account));
        } catch (error) {
            return middleware.sendServerError(res, "profileModule.autoBuild", error);
        }
    },

    // "Save and start discovering": saves the checked / edited card and publishes it. The first save takes the
    // job seeker into the app (onboarding_step build_profile → active). Later saves (Edit profile) only update the card
    async saveProfile(request, res) {
        const userId = request.loginUser.id;
        const body = request.body;
        const p = cleanProfile(body);
        const client = await db.connect();
        try {
            await client.query("BEGIN");
            const account = await loadAccount(client, userId, true);
            if (!SAVE_STEPS.includes(account.onboarding_step)) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_profile_not_allowed");
            }

            await keepOwnFiles(client, userId, p);

            // What the resume said (if a build ran): decides which entries keep from_documents
            const existing = await client.query(
                "SELECT extracted FROM candidate_profiles WHERE user_id = $1 AND is_deleted = 0 FOR UPDATE",
                [userId],
            );
            const extracted = existing.rows[0]?.extracted ?? null;
            const experience = markFromDocuments(p.experience, extracted, "experience");
            const education = markFromDocuments(p.education, extracted, "education");
            const certifications = markFromDocuments(p.certifications, extracted, "certifications");

            // A build still running can't overwrite the card afterwards: it only writes drafts (profileBuilder).
            // date_of_birth is never written here (DigiLocker only). gender is the job seeker's own pick (constant
            // PROFILE_GENDERS, "Prefer not to say" included); an app that doesn't send it keeps the saved value ($17)
            const saved = await client.query(
                `INSERT INTO candidate_profiles (user_id, full_name, headline, city, about, experience, education, skills,
                     certifications, projects, strengths, growth_areas, disability, source, status, gender, published_at)
                 VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb, $11, $12, $13, $14, $15, $16, NOW())
                 ON CONFLICT (user_id) WHERE is_deleted = 0 DO UPDATE SET
                     full_name = EXCLUDED.full_name, headline = EXCLUDED.headline, city = EXCLUDED.city,
                     about = EXCLUDED.about, experience = EXCLUDED.experience, education = EXCLUDED.education,
                     skills = EXCLUDED.skills, certifications = EXCLUDED.certifications, projects = EXCLUDED.projects,
                     strengths = EXCLUDED.strengths, growth_areas = EXCLUDED.growth_areas,
                     disability = EXCLUDED.disability, status = EXCLUDED.status,
                     gender = CASE WHEN $17::boolean THEN EXCLUDED.gender ELSE candidate_profiles.gender END,
                     published_at = COALESCE(candidate_profiles.published_at, NOW())
                 RETURNING ${PROFILE_COLUMNS}`,
                [userId, p.full_name, p.headline, p.city, p.about, JSON.stringify(experience), JSON.stringify(education),
                    JSON.stringify(p.skills), JSON.stringify(certifications), JSON.stringify(p.projects),
                    body.strengths, body.growth_areas, body.disability || null, PROFILE_SOURCES.MANUAL, PROFILE_STATUS.PUBLISHED,
                    body.gender || null, body.gender !== undefined],
            );

            if (account.onboarding_step === ONBOARDING_STEP.BUILD_PROFILE) {
                await client.query("UPDATE users SET onboarding_step = $2 WHERE id = $1", [userId, ONBOARDING_STEP.ACTIVE]);
                account.onboarding_step = ONBOARDING_STEP.ACTIVE;
            }
            await client.query("COMMIT");

            return middleware.sendSuccess(res, "rest_profile_saved", {
                profile: profileView(saved.rows[0], account),
                ...(await loadResumePoint(account)),
            });
        } catch (error) {
            await client.query("ROLLBACK");
            return middleware.sendServerError(res, "profileModule.saveProfile", error);
        } finally {
            client.release();
        }
    },
};

export default profileModule;
