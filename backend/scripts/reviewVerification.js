// Decides a user's verification after their documents were checked (until an admin panel exists).
//
//   npm run verification:review -- <user id> verified
//   npm run verification:review -- <user id> failed "The employment letter could not be confirmed"
//   npm run verification:review -- pending          (lists who is waiting, oldest first)
//   npm run verification:review -- <user id> documents   (their steps, and their files decrypted into storage/review/<id>)
//   npm run verification:review -- <user id> clean       (deletes storage/review/<id>; verified / failed do it too)
//
// Documents are kept encrypted (on Cloudinary, or in storage/documents for older uploads). "documents" writes the
// originals to storage/review/<user id>/ on this computer only (git-ignored) so they can be opened and checked against
// the government registers (MCA for companies, Companies House…). Delete them when done.
//
// verified → their submitted steps become verified and entries from their documents show the Verified badge.
// failed   → they are logged out everywhere and can't log in or use any API again (the reason is shown at login).
import "dotenv/config";
import fs from "fs";
import path from "path";
import db from "../config/db.js";
import constant from "../config/constant.js";
import common from "../config/common.js";

const REVIEW_DIR = "storage/review";
const reviewFolder = (userId) => path.join(REVIEW_DIR, String(userId));

const { VERIFICATION_STATUS, STEP_STATUS } = constant;

const listPending = async () => {
    const result = await db.query(
        `SELECT id, role, full_name, email, verification_completed_at AS submitted_at, verification_due_at AS due_at
         FROM users WHERE verification_status = $1 AND is_deleted = 0 ORDER BY verification_due_at`,
        [VERIFICATION_STATUS.PENDING],
    );
    console.table(result.rows);
};

const decide = async (userId, decision, reason) => {
    const client = await db.connect();
    try {
        await client.query("BEGIN");
        const user = await client.query(
            "SELECT id, full_name, verification_status FROM users WHERE id = $1 AND is_deleted = 0 FOR UPDATE",
            [userId],
        );
        if (!user.rows[0]) {
            throw new Error(`No user ${userId}`);
        }
        if (!user.rows[0].verification_status) {
            throw new Error(`User ${userId} hasn't submitted their verification yet`);
        }

        await client.query(
            `UPDATE users SET verification_status = $2, verification_decided_at = NOW(), verification_failed_reason = $3
             WHERE id = $1`,
            [userId, decision, decision === VERIFICATION_STATUS.FAILED ? reason : null],
        );
        if (decision === VERIFICATION_STATUS.VERIFIED) {
            await client.query(
                "UPDATE verification_steps SET status = $2 WHERE user_id = $1 AND status = $3 AND is_deleted = 0",
                [userId, STEP_STATUS.VERIFIED, STEP_STATUS.SUBMITTED],
            );
        } else {
            // Logged out on every device at once (tokenMiddleware refuses them anyway)
            await client.query("UPDATE user_devices SET token_hash = NULL, is_active = 0 WHERE user_id = $1", [userId]);
        }
        await client.query("COMMIT");
        console.log(`User ${userId} (${user.rows[0].full_name}): ${decision}${reason ? ` — ${reason}` : ""}`);
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

// Who the user is, each verification step, and their documents decrypted into storage/review/<id>
const showDocuments = async (userId) => {
    const user = await db.query(
        `SELECT id, role, full_name, email, candidate_type, company_type, onboarding_step, verification_status,
                verification_completed_at AS submitted_at, verification_due_at AS due_at
         FROM users WHERE id = $1 AND is_deleted = 0`,
        [userId],
    );
    if (!user.rows[0]) {
        throw new Error(`No user ${userId}`);
    }
    console.table(user.rows);

    const steps = await db.query(
        `SELECT id, step_key, status, doc_type, business_type, domain, work_email, client_name, provider, updated_at
         FROM verification_steps WHERE user_id = $1 AND is_deleted = 0 ORDER BY id`,
        [userId],
    );
    console.table(steps.rows.map((row) => Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null))));

    const jobs = await db.query(
        "SELECT company_name, company_industry FROM jobs WHERE employer_id = $1 AND is_deleted = 0 ORDER BY created_at DESC LIMIT 1",
        [userId],
    );
    if (jobs.rows[0]) {
        console.log(`Company name on their newest job: ${jobs.rows[0].company_name}${jobs.rows[0].company_industry ? ` (${jobs.rows[0].company_industry})` : ""}`);
    }

    const docs = await db.query(
        `SELECT d.id, d.original_name, d.stored_name, d.file_type, s.step_key
         FROM verification_documents d JOIN verification_steps s ON s.id = d.step_id AND s.is_deleted = 0
         WHERE d.user_id = $1 AND d.is_deleted = 0 ORDER BY s.id, d.id`,
        [userId],
    );
    if (docs.rows.length === 0) {
        console.log("No documents.");
        return;
    }
    const folder = reviewFolder(userId);
    await fs.promises.mkdir(folder, { recursive: true });
    for (const doc of docs.rows) {
        const safeName = common.cleanFileName(doc.original_name).replace(/[^\w. -]/g, "_");
        const target = path.join(folder, `${doc.step_key}-${doc.id}-${safeName}`);
        try {
            await fs.promises.writeFile(target, await common.readEncryptedFile(doc.stored_name));
            console.log(`${doc.step_key.padEnd(22)} ${path.resolve(target)}  (${common.isCloudinaryFile(doc.stored_name) ? "Cloudinary" : "this server"})`);
        } catch (error) {
            console.log(`${doc.step_key.padEnd(22)} ${doc.original_name}: not readable here (${error.code === "ENOENT" ? "saved on another server's disk" : error.message})`);
        }
    }
    console.log(`
Open the files above, check them, then: npm run verification:review -- ${userId} verified | failed "reason"`);
};

const cleanDocuments = async (userId) => {
    await fs.promises.rm(reviewFolder(userId), { recursive: true, force: true });
};

const [arg, decision, ...reasonWords] = process.argv.slice(2);
const reason = reasonWords.join(" ").trim().slice(0, 256) || null;
try {
    if (arg === "pending") {
        await listPending();
    } else if (/^\d+$/.test(arg || "") && decision === "documents") {
        await showDocuments(Number(arg));
    } else if (/^\d+$/.test(arg || "") && decision === "clean") {
        await cleanDocuments(Number(arg));
        console.log(`Removed ${reviewFolder(arg)}`);
    } else if (/^\d+$/.test(arg || "") && [VERIFICATION_STATUS.VERIFIED, VERIFICATION_STATUS.FAILED].includes(decision)) {
        if (decision === VERIFICATION_STATUS.FAILED && !reason) {
            throw new Error("Give a reason for a failed verification (the user sees it when they try to log in)");
        }
        await decide(Number(arg), decision, reason);
        await cleanDocuments(Number(arg)); // the decrypted copies aren't needed any more
    } else {
        console.log('Usage: npm run verification:review -- pending  |  <user id> documents  |  <user id> verified  |  <user id> failed "reason"  |  <user id> clean');
        process.exitCode = 1;
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await db.end();
}
