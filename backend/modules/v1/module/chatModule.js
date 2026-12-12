// Chat: one conversation per job seeker + recruiter (see database/migrations/010_chat.sql). A job seeker matched with
// the same recruiter for two jobs has two matches but one chat: the messages of all their matches are shown together,
// and a new message goes into their newest open match. Nothing new is stored: a message still belongs to one match.
// :id in the URLs = any of the pair's match ids; the list answers the oldest one (it never changes).
// Only the two sides can read or write it. Messages are text, a file (≤ CHAT.FILE_MB) or the job seeker's resume.
// The list and the unread counts come from one query: matches keeps each match's last message and how far each side
// has read, so nothing is counted from scratch. The app polls GET /:id/messages?after= while a chat is open.
import db from "../../../config/db.js";
import common from "../../../config/common.js";
import constant from "../../../config/constant.js";
import cloudinary from "../../../config/cloudinary.js";
import realtime from "../../../config/realtime.js";
import middleware from "../../../middleware/middleware.js";
import { sendDefaultResume, importVerificationResumes, moveLocalResumesToCloudinary } from "./resumeModule.js";

const { ROLES, CHAT, RESUME_STORAGE, REALTIME } = constant;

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

// The conversation behind :id, if the user is one of its two sides: every match of that job seeker with that
// recruiter. side = candidate | employer. ids = the pair's match ids (oldest first); id = the oldest (the chat's id);
// writeId = the newest open match (new messages go there; null = every match is closed, read-only);
// otherRead = how far the other side has read. lock: the write match's row is locked (FOR UPDATE)
const loadThread = async (client, userId, matchId, lock = false) => {
    if (!matchId) {
        return null;
    }
    const found = await client.query(
        "SELECT candidate_id, employer_id FROM matches WHERE id = $1 AND is_deleted = 0 AND (candidate_id = $2 OR employer_id = $2)",
        [matchId, userId],
    );
    const pair = found.rows[0];
    if (!pair) {
        return null;
    }
    const result = await client.query(
        `SELECT id, status, candidate_read_id, employer_read_id FROM matches
         WHERE candidate_id = $1 AND employer_id = $2 AND is_deleted = 0 ORDER BY id`,
        [pair.candidate_id, pair.employer_id],
    );
    const matches = result.rows;
    const side = Number(pair.candidate_id) === userId ? ROLES.CANDIDATE : ROLES.EMPLOYER;
    const open = matches.filter((m) => m.status === "active");
    const writeId = open.length ? Number(open[open.length - 1].id) : null;
    if (lock && writeId) {
        await client.query("SELECT id FROM matches WHERE id = $1 FOR UPDATE", [writeId]);
    }
    const otherColumn = side === ROLES.CANDIDATE ? "employer_read_id" : "candidate_read_id";
    return {
        id: Number(matches[0].id),
        ids: matches.map((m) => Number(m.id)),
        candidate_id: pair.candidate_id,
        employer_id: pair.employer_id,
        side,
        status: writeId ? "active" : "closed",
        writeId,
        otherRead: Math.max(0, ...matches.map((m) => Number(m[otherColumn]) || 0)),
    };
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
        if (!thread.writeId) {
            await client.query("ROLLBACK");
            return { errorKey: "rest_chat_closed" };
        }
        const saved = await client.query(
            `INSERT INTO chat_messages (match_id, sender_id, kind, body, file_name, file_type, file_size, storage,
                 stored_name, cloudinary_public_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING ${MESSAGE_COLUMNS}`,
            [thread.writeId, userId, fields.kind, fields.body ?? null, fields.file_name ?? null, fields.file_type ?? null,
                fields.file_size ?? null, fields.storage ?? null, fields.stored_name ?? null, fields.cloudinary_public_id ?? null],
        );
        const message = saved.rows[0];
        const readColumn = thread.side === ROLES.CANDIDATE ? "candidate_read_id" : "employer_read_id";
        await client.query(
            `UPDATE matches SET last_message_id = $2, last_message_at = $3, ${readColumn} = $2 WHERE id = $1`,
            [thread.writeId, message.id, message.created_at],
        );
        await client.query("COMMIT");
        return { message: messageView(message, userId), thread, row: message };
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

// Real time: the new message to both sides (the sender's other tabs and devices too), each with their own `mine`
const pushMessage = (thread, row) => {
    for (const userId of [Number(thread.candidate_id), Number(thread.employer_id)]) {
        realtime.sendTo(userId, { type: "message:new", chat_id: thread.id, message: messageView(row, userId) });
    }
};

// ---------- APIs ----------

const chatModule = {
    // A ticket to open the real-time socket (config/realtime.js): { ticket, url, expires_in_seconds }. url = this
    // server's address as ws(s)://…/ws (BASE_URL when set, otherwise the address this request came to)
    async realtimeTicket(request, res) {
        try {
            const base = (process.env.BASE_URL || `${request.protocol}://${request.get("host")}`).replace(/\/+$/, "");
            return middleware.sendSuccess(res, "rest_keywords_success", {
                ticket: realtime.makeTicket(request.loginUser.id, request.loginUser.device_id),
                url: base.replace(/^http/, "ws") + REALTIME.PATH,
                expires_in_seconds: REALTIME.TICKET_SECONDS,
            });
        } catch (error) {
            return middleware.sendServerError(res, "chatModule.realtimeTicket", error);
        }
    },

    // Your chats, newest conversation first: one per job seeker + recruiter, with every job they matched for, the
    // last message and how many are unread. One query: each match's last message by its id on matches, the unread
    // count from the (match_id, id) index, then the pair's matches added up
    async listChats(request, res) {
        const userId = request.loginUser.id;
        try {
            const result = await db.query(
                `WITH mine AS (
                     SELECT m.id, m.candidate_id, m.employer_id, m.job_id, m.status, m.last_message_id, m.last_message_at,
                            m.created_at, j.title AS job_title,
                            (SELECT COUNT(*) FROM chat_messages c
                             WHERE c.match_id = m.id AND c.is_deleted = 0 AND c.sender_id <> $1
                               AND c.id > CASE WHEN m.candidate_id = $1 THEN m.candidate_read_id ELSE m.employer_read_id END
                            )::int AS unread
                     FROM matches m
                     LEFT JOIN jobs j ON j.id = m.job_id
                     WHERE m.is_deleted = 0 AND (m.candidate_id = $1 OR m.employer_id = $1)
                 ), pairs AS (
                     SELECT candidate_id, employer_id, MIN(id) AS chat_id, MAX(last_message_id) AS last_message_id,
                            MAX(COALESCE(last_message_at, created_at)) AS updated_at, SUM(unread)::int AS unread,
                            BOOL_OR(status = 'active') AS is_open,
                            json_agg(json_build_object('match_id', id, 'job_id', job_id, 'title', job_title) ORDER BY id) AS jobs
                     FROM mine GROUP BY candidate_id, employer_id
                 )
                 SELECT p.chat_id, p.candidate_id, p.updated_at, p.unread, p.is_open, p.jobs, k.job_id,
                        lm.id AS last_id, lm.sender_id AS last_sender, lm.kind AS last_kind, lm.body AS last_body,
                        lm.file_name AS last_file_name, lm.created_at AS last_at
                 FROM pairs p
                 JOIN matches k ON k.id = p.chat_id
                 LEFT JOIN chat_messages lm ON lm.id = p.last_message_id AND lm.is_deleted = 0
                 ORDER BY p.updated_at DESC, p.chat_id DESC
                 LIMIT 200`,
                [userId],
            );
            const isCandidate = request.loginUser.role === ROLES.CANDIDATE;
            // the same card id as /matching (job-<id> for job seekers, c<user>-j<job> for recruiters)
            const cardOf = (candidateId, jobId) => (isCandidate ? `job-${jobId}` : `c${candidateId}-j${jobId}`);
            const chats = result.rows.map((row) => ({
                match_id: Number(row.chat_id),
                card_id: cardOf(row.candidate_id, row.job_id),
                // every job this pair matched for, oldest first (card_id: the match's card in Matches)
                jobs: row.jobs.map((job) => ({
                    match_id: Number(job.match_id),
                    job_id: Number(job.job_id),
                    title: job.title,
                    card_id: cardOf(row.candidate_id, job.job_id),
                })),
                status: row.is_open ? "active" : "closed",
                unread: row.unread,
                last_message: row.last_id
                    ? {
                        id: Number(row.last_id),
                        kind: row.last_kind,
                        preview: previewOf({ kind: row.last_kind, body: row.last_body, file_name: row.last_file_name }),
                        mine: Number(row.last_sender) === userId,
                        created_at: row.last_at,
                    }
                    : null,
                updated_at: row.updated_at,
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
                     WHERE match_id = ANY($1::bigint[]) AND is_deleted = 0 AND id > $2 ORDER BY id ASC LIMIT $3`,
                    [thread.ids, after, CHAT.PAGE * 4],
                );
                rows = result.rows;
            } else {
                const result = await db.query(
                    `SELECT ${MESSAGE_COLUMNS} FROM chat_messages
                     WHERE match_id = ANY($1::bigint[]) AND is_deleted = 0 ${before !== undefined ? "AND id < $3" : ""}
                     ORDER BY id DESC LIMIT $2`,
                    before !== undefined ? [thread.ids, CHAT.PAGE + 1, before] : [thread.ids, CHAT.PAGE + 1],
                );
                rows = result.rows.reverse();
            }
            const hasMore = after === undefined && rows.length > CHAT.PAGE;
            if (hasMore) {
                rows = rows.slice(1);
            }
            return middleware.sendSuccess(res, "rest_keywords_success", {
                match_id: thread.id,
                status: thread.status,
                messages: rows.map((row) => messageView(row, userId)),
                has_more: hasMore,
                // the other side has read your messages up to this id ("Seen")
                seen_up_to: thread.otherRead,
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
            // Only a resume that exists can be shared (the recruiter opens the current default one). A resume still
            // on this server (copied from verification) moves to Cloudinary now, so the recruiter opens it from there
            if (resume) {
                await importVerificationResumes(userId);
                await moveLocalResumesToCloudinary(userId);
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
            pushMessage(result.thread, result.row);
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
            const thread = await loadThread(db, userId, matchId);
            if (!thread) {
                return middleware.sendError(res, "rest_chat_not_found");
            }
            if (!thread.writeId) {
                return middleware.sendError(res, "rest_chat_closed");
            }
            if (cloudinary.isReady()) {
                const uploaded = await cloudinary.uploadPrivateBytes(`${CHAT.CLOUDINARY_FOLDER}/${thread.writeId}`, file.buffer, fileType);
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
            pushMessage(result.thread, result.row);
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
                 FROM chat_messages WHERE id = $1 AND match_id = ANY($2::bigint[]) AND is_deleted = 0 AND kind IN ('file', 'resume')`,
                [idFrom(request.params.messageId), thread.ids],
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

    // You read the conversation up to message_id: every match of the pair (only ever moves forward, never past a
    // match's last message)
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
                 WHERE id = ANY($1::bigint[]) RETURNING ${column} AS read_id`,
                [thread.ids, request.body.message_id],
            );
            const readId = Math.max(0, ...result.rows.map((row) => Number(row.read_id)));
            // Real time: the other side sees "Seen" at once
            const otherId = thread.side === ROLES.CANDIDATE ? thread.employer_id : thread.candidate_id;
            realtime.sendTo(otherId, { type: "chat:read", chat_id: thread.id, seen_up_to: readId });
            return middleware.sendSuccess(res, "rest_keywords_success", { read_id: readId });
        } catch (error) {
            return middleware.sendServerError(res, "chatModule.markRead", error);
        }
    },
};

export default chatModule;
