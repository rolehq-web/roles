// Decides a user's verification after their documents were checked (until an admin panel exists).
//
//   npm run verification:review -- <user id> verified
//   npm run verification:review -- <user id> failed "The employment letter could not be confirmed"
//   npm run verification:review -- pending          (lists who is waiting, oldest first)
//
// verified → their submitted steps become verified and entries from their documents show the Verified badge.
// failed   → they are logged out everywhere and can't log in or use any API again (the reason is shown at login).
import "dotenv/config";
import db from "../config/db.js";
import constant from "../config/constant.js";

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

const [arg, decision, ...reasonWords] = process.argv.slice(2);
const reason = reasonWords.join(" ").trim().slice(0, 256) || null;
try {
    if (arg === "pending") {
        await listPending();
    } else if (/^\d+$/.test(arg || "") && [VERIFICATION_STATUS.VERIFIED, VERIFICATION_STATUS.FAILED].includes(decision)) {
        if (decision === VERIFICATION_STATUS.FAILED && !reason) {
            throw new Error("Give a reason for a failed verification (the user sees it when they try to log in)");
        }
        await decide(Number(arg), decision, reason);
    } else {
        console.log('Usage: npm run verification:review -- <user id> verified | failed "reason"  |  pending');
        process.exitCode = 1;
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await db.end();
}
