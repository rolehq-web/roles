// Chat: one thread per match (see database/migrations/010_chat.sql). Only the two sides of a match can read or
// write it. Messages are text, a file (≤ CHAT.FILE_MB) or the job seeker's resume.
// The list and the unread counts come from one query: matches keeps the thread's last message and how far each side
// has read, so nothing is counted from scratch. The app polls GET /:id/messages?after= while a chat is open.
import db from "../../../config/db.js";
import common from "../../../config/common.js";
import constant from "../../../config/constant.js";
import cloudinary from "../../../config/cloudinary.js";
import middleware from "../../../middleware/middleware.js";
import { sendDefaultResume, importVerificationResumes } from "./resumeModule.js";

const { ROLES, CHAT, RESUME_STORAGE } = constant;

const CONTENT_TYPES = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    png: "image/png",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

const MESSAGE_COLUMNS = "id, sender_id, kind, body, file_name, file_type, file_size, created_at";

// ---------- Helpers ----------

const idFrom = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// One message for the app (never where the file is kept)
const messageView = (row, userId) => ({
    id: Number(row.id),
    kind: row.kind,
    text: row.kind === "text" ? row.body : null,
    file: row.kind === "file" ? { name: row.file_name, type: row.file_type, size: row.file_size } : null,
    mine: Number(row.sender_id) === userId,
    created_at: row.created_at,
});

// The match behind a thread, if the user is one of its two sides. side = candidate | employer
const loadThread = async (client, userId, matchId, lock = false) => {
    if (!matchId) {
        return null;
    }
    const result = await client.query(
        `SELECT id, candidate_id, employer_id, job_id, status, last_message_id, candidate_read_id, employer_read_id
         FROM matches WHERE id = $1 AND is_deleted = 0 AND (candidate_id = $2 OR employer_id = $2)
         ${lock ? "FOR UPDATE" : ""}`,
        [matchId, userId],
    );
    const match = result.rows[0];
    if (!match) {
        return null;
    }
    return { ...match, side: Number(match.candidate_id) === userId ? ROLES.CANDIDATE : ROLES.EMPLOYER };
};

// Saves a message and makes it the thread's last one (one transaction, the match row locked so two messages at the
// same moment keep last_message_id right). The sender has read everything up to their own message
const saveMessage = async (userId, matchId, fields) => {
    const client = await db.connect();
    try {
        await client.query("BEGIN");
        const thread = await loadThread(client, userId, matchId, true);
        if (!thread) {
            await client.query("ROLLBACK");
            return { errorKey: "rest_chat_not_found" };
        }
        if (thread.status !== "active") {
            await client.query("ROLLBACK");
            return { errorKey: "rest_chat_closed" };
        }
        const saved = await client.query(
            `INSERT INTO chat_messages (match_id, sender_id, kind, body, file_name, file_type, file_size, storage,
                 stored_name, cloudinary_public_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING ${MESSAGE_COLUMNS}`,
            [matchId, userId, fields.kind, fields.body ?? null, fields.file_name ?? null, fields.file_type ?? null,
                fields.file_size ?? null, fields.storage ?? null, fields.stored_name ?? null, fields.cloudinary_public_id ?? null],
        );
        const message = saved.rows[0];
        const readColumn = thread.side === ROLES.CANDIDATE ? "candidate_read_id" : "employer_read_id";
        await client.query(
            `UPDATE matches SET last_message_id = $2, last_message_at = $3, ${readColumn} = $2 WHERE id = $1`,
            [matchId, message.id, message.created_at],
        );
        await client.query("COMMIT");
        return { message: messageView(message, userId) };
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
    } finally {
        client.release();
    }
};

// The text of a message in the chat list
const previewOf = (row) => {
    if (row.kind === "file") return row.file_name;
    if (row.kind === "resume") return "Resume shared";
    return row.body;
};

// ---------- APIs ----------

const chatModule = {
    // Your chats, newest conversation first: who (the match's card id), the last message and how many are unread.
    // One query: the last message by its id on matches, the unread count from the (match_id, id) index
    async listChats(request, res) {
        const userId = request.loginUser.id;
        try {
            const result = await db.query(
                `SELECT m.id, m.candidate_id, m.job_id, m.status, m.last_message_at, m.created_at,
                        lm.id AS last_id, lm.sender_id AS last_sender, lm.kind AS last_kind, lm.body AS last_body,
                        lm.file_name AS last_file_name,
                        (SELECT COUNT(*) FROM chat_messages c
                         WHERE c.match_id = m.id AND c.is_deleted = 0 AND c.sender_id <> $1
                           AND c.id > CASE WHEN m.candidate_id = $1 THEN m.candidate_read_id ELSE m.employer_read_id END
                        )::int AS unread
                 FROM matches m
                 LEFT JOIN chat_messages lm ON lm.id = m.last_message_id AND lm.is_deleted = 0
                 WHERE m.is_deleted = 0 AND (m.candidate_id = $1 OR m.employer_id = $1)
                 ORDER BY COALESCE(m.last_message_at, m.created_at) DESC, m.id DESC
                 LIMIT 200`,
                [userId],
            );
            const isCandidate = request.loginUser.role === ROLES.CANDIDATE;
            const chats = result.rows.map((row) => ({
                match_id: Number(row.id),
                // the same card id as /matching (job-<id> for job seekers, c<user>-j<job> for recruiters)
                card_id: isCandidate ? `job-${row.job_id}` : `c${row.candidate_id}-j${row.job_id}`,
                status: row.status,
                unread: row.unread,
                last_message: row.last_id
                    ? {
                        id: Number(row.last_id),
                        kind: row.last_kind,
                        preview: previewOf({ kind: row.last_kind, body: row.last_body, file_name: row.last_file_name }),
                        mine: Number(row.last_sender) === userId,
                        created_at: row.last_message_at,
                    }
                    : null,
                updated_at: row.last_message_at || row.created_at,
            }));
            return middleware.sendSuccess(res, "rest_keywords_success", {
                chats,
                unread_total: chats.reduce((sum, chat) => sum + chat.unread, 0),
            });
        } catch (error) {
            return middleware.sendServerError(res, "chatModule.listChats", error);
        }
    },

    // A page of one thread, oldest → newest. ?before=<id>: older messages (scrolling up); ?after=<id>: newer ones
    // (polling). Neither: the newest CHAT.PAGE. has_more = there are older ones than this page
    async listMessages(request, res) {
        const userId = request.loginUser.id;
        const { before, after } = request.body;
        try {
            const thread = await loadThread(db, userId, idFrom(request.params.id));
            if (!thread) {
                return middleware.sendError(res, "rest_chat_not_found");
            }
            let rows;
            if (after !== undefined) {
                const result = await db.query(
                    `SELECT ${MESSAGE_COLUMNS} FROM chat_messages
                     WHERE match_id = $1 AND is_deleted = 0 AND id > $2 ORDER BY id ASC LIMIT $3`,
                    [thread.id, after, CHAT.PAGE * 4],
                );
                rows = result.rows;
            } else {
                const result = await db.query(
                    `SELECT ${MESSAGE_COLUMNS} FROM chat_messages
                     WHERE match_id = $1 AND is_deleted = 0 ${before !== undefined ? "AND id < $3" : ""}
                     ORDER BY id DESC LIMIT $2`,
                    before !== undefined ? [thread.id, CHAT.PAGE + 1, before] : [thread.id, CHAT.PAGE + 1],
                );
                rows = result.rows.reverse();
            }
            const hasMore = after === undefined && rows.length > CHAT.PAGE;
            if (hasMore) {
                rows = rows.slice(1);
            }
            const otherRead = thread.side === ROLES.CANDIDATE ? thread.employer_read_id : thread.candidate_read_id;
            return middleware.sendSuccess(res, "rest_keywords_success", {
                match_id: Number(thread.id),
                status: thread.status,
                messages: rows.map((row) => messageView(row, userId)),
                has_more: hasMore,
                // the other side has read your messages up to this id ("Seen")
                seen_up_to: Number(otherRead),
            });
        } catch (error) {
            return middleware.sendServerError(res, "chatModule.listMessages", error);
        }
    },

    // Send a text ({ text }) or, job seekers, their resume ({ resume: true })
    async sendMessage(request, res) {
        const userId = request.loginUser.id;
        const { text, resume } = request.body;
        try {
            if (resume && request.loginUser.role !== ROLES.CANDIDATE) {
                return middleware.sendError(res, "rest_chat_resume_candidates");
            }
            // Only a resume that exists can be shared (the recruiter opens the current default one)
            if (resume) {
                await importVerificationResumes(userId);
                const own = await db.query(
                    "SELECT 1 FROM candidate_resumes WHERE user_id = $1 AND is_default = 1 AND is_deleted = 0",
                    [userId],
                );
                if (own.rowCount === 0) {
                    return middleware.sendError(res, "rest_chat_no_resume");
                }
            }
            const fields = resume ? { kind: "resume" } : { kind: "text", body: text };
            const result = await saveMessage(userId, idFrom(request.params.id), fields);
            if (result.errorKey) {
                return middleware.sendError(res, result.errorKey);
            }
            return middleware.sendSuccess(res, "rest_chat_sent", { message: result.message });
        } catch (error) {
            return middleware.sendServerError(res, "chatModule.sendMessage", error);
        }
    },

    // Send a file (form-data "file"): PDF, JPG, PNG, DOC, DOCX up to CHAT.FILE_MB, type checked from its bytes.
    // Kept on Cloudinary (chats/<match id>, private) or, until Cloudinary is set up, encrypted on this server
    async sendFile(request, res) {
        const userId = request.loginUser.id;
        const matchId = idFrom(request.params.id);
        const file = request.file;
        let saved = null; // { storage, stored_name | cloudinary_public_id }
        try {
            if (!file) {
                return middleware.sendError(res, "rest_file_required");
            }
            const fileName = common.cleanFileName(file.originalname);
            const fileType = common.fileTypeOf(file);
            if (!fileType || !CHAT.FILE_TYPES.includes(fileType)) {
                return middleware.sendError(res, "rest_file_type_not_allowed", { file: fileName, allowed_types: CHAT.FILE_TYPES });
            }
            // Checked before the upload, so a stranger can't fill storage
            if (!(await loadThread(db, userId, matchId))) {
                return middleware.sendError(res, "rest_chat_not_found");
            }
            if (cloudinary.isReady()) {
                const uploaded = await cloudinary.uploadPrivateBytes(`${CHAT.CLOUDINARY_FOLDER}/${matchId}`, file.buffer, fileType);
                saved = { storage: RESUME_STORAGE.CLOUDINARY, cloudinary_public_id: uploaded.public_id };
            } else {
                saved = { storage: RESUME_STORAGE.LOCAL, stored_name: await common.saveEncryptedFile(userId, file.buffer) };
            }
            const result = await saveMessage(userId, matchId, {
                kind: "file", file_name: fileName, file_type: fileType, file_size: file.size, ...saved,
            });
            if (result.errorKey) {
                await chatModule.removeStored(saved);
                return middleware.sendError(res, result.errorKey);
            }
            return middleware.sendSuccess(res, "rest_chat_sent", { message: result.message });
        } catch (error) {
            if (saved) await chatModule.removeStored(saved);
            return middleware.sendServerError(res, "chatModule.sendFile", error);
        }
    },

    // Removes a file saved for a message that wasn't saved after all
    async removeStored(saved) {
        if (saved.storage === RESUME_STORAGE.CLOUDINARY) {
            await cloudinary.removeFile(saved.cloudinary_public_id);
        } else if (saved.stored_name) {
            await common.removeFiles([saved.stored_name]);
        }
    },

    // Open a file or resume message: { url } (Cloudinary, a few minutes) or the file itself
    async openFile(request, res) {
        const userId = request.loginUser.id;
        try {
            const thread = await loadThread(db, userId, idFrom(request.params.id));
            if (!thread) {
                return middleware.sendError(res, "rest_chat_not_found");
            }
            const result = await db.query(
                `SELECT kind, sender_id, file_name, file_type, storage, stored_name, cloudinary_public_id
                 FROM chat_messages WHERE id = $1 AND match_id = $2 AND is_deleted = 0 AND kind IN ('file', 'resume')`,
                [idFrom(request.params.messageId), thread.id],
            );
            const row = result.rows[0];
            if (!row) {
                return middleware.sendError(res, "rest_chat_not_found");
            }
            // A shared resume = the job seeker's current default resume
            if (row.kind === "resume") {
                return await sendDefaultResume(res, Number(thread.candidate_id));
            }
            if (row.storage === RESUME_STORAGE.CLOUDINARY && cloudinary.isReady()) {
                return middleware.sendSuccess(res, "rest_keywords_success", { url: cloudinary.tempLink(row.cloudinary_public_id), file_name: row.file_name });
            }
            const bytes = row.storage === RESUME_STORAGE.CLOUDINARY
                ? await cloudinary.readFile(row.cloudinary_public_id)
                : await common.readEncryptedFile(row.stored_name);
            res.set({
                "Content-Type": CONTENT_TYPES[row.file_type],
                "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.file_name)}`,
                "Cache-Control": "private, max-age=300",
            });
            return res.send(bytes);
        } catch (error) {
            return middleware.sendServerError(res, "chatModule.openFile", error);
        }
    },

    // You read the thread up to message_id (only ever moves forward, never past the last message)
    async markRead(request, res) {
        const userId = request.loginUser.id;
        try {
            const thread = await loadThread(db, userId, idFrom(request.params.id));
            if (!thread) {
                return middleware.sendError(res, "rest_chat_not_found");
            }
            const column = thread.side === ROLES.CANDIDATE ? "candidate_read_id" : "employer_read_id";
            const result = await db.query(
                `UPDATE matches SET ${column} = GREATEST(${column}, LEAST($2, COALESCE(last_message_id, 0)))
                 WHERE id = $1 RETURNING ${column} AS read_id`,
                [thread.id, request.body.message_id],
            );
            return middleware.sendSuccess(res, "rest_keywords_success", { read_id: Number(result.rows[0].read_id) });
        } catch (error) {
            return middleware.sendServerError(res, "chatModule.markRead", error);
        }
    },
};

export default chatModule;
