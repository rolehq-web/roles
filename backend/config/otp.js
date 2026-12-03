import db from "./db.js";
import common from "./common.js";
import constant from "./constant.js";
import mail from "./mail.js";

const { OTP_EXPIRY_MINUTES, OTP_RESEND_SECONDS, OTP_MAX_PER_HOUR, OTP_MAX_ATTEMPTS, DEV_OTP } = constant;

// One-time codes: the SMS code at sign-up and the email code for a recruiter's work email.
// target_hash = common.hashTarget(the phone number / email): where the code went is never stored as text.
// Only a keyed hash of the code is stored, and only the newest code for a target is accepted
const otp = {
    // Makes a new code for this target, within the limits: one every OTP_RESEND_SECONDS and OTP_MAX_PER_HOUR an hour
    // (nobody can flood a phone / mailbox or run up the SMS bill).
    // Returns { code, otpId, isDemo }, or { errorKey, data } when a limit is reached.
    // isDemo = the code is the fixed test code (constant.DEV_OTP) and nothing is really sent
    async create({ target_hash, purpose, user_id = null, ip = null }) {
        const recent = await db.query(
            `SELECT COUNT(*) AS sent_last_hour,
                    FLOOR(EXTRACT(EPOCH FROM NOW() - MAX(created_at)))::int AS seconds_since_last
             FROM otp_codes
             WHERE target_hash = $1 AND created_at > NOW() - INTERVAL '1 hour'`,
            [target_hash],
        );
        const { sent_last_hour, seconds_since_last } = recent.rows[0];

        if (seconds_since_last !== null && seconds_since_last < OTP_RESEND_SECONDS) {
            return { errorKey: "rest_otp_wait_before_resend", data: { retry_after_seconds: OTP_RESEND_SECONDS - seconds_since_last } };
        }
        if (sent_last_hour >= OTP_MAX_PER_HOUR) {
            return { errorKey: "rest_otp_limit_reached" };
        }

        // An email code that is really emailed (MAIL_ENABLED=true outside production) is random; others are 123456 in development
        const reallySent = constant.EMAIL_OTP_PURPOSES.includes(purpose) && mail.isMailEnabled();
        const isDemo = process.env.NODE_ENV !== "production" && !reallySent;
        const code = common.generateOtp(reallySent);
        const saved = await db.query(
            `INSERT INTO otp_codes (target_hash, purpose, user_id, otp_hash, expires_at, request_ip)
             VALUES ($1, $2, $3, $4, NOW() + make_interval(mins => $5::int), $6)
             RETURNING id`,
            [target_hash, purpose, user_id, common.hashOtp(code), OTP_EXPIRY_MINUTES, ip],
        );
        return { code, otpId: saved.rows[0].id, isDemo };
    },

    // What a "code sent" answer tells the app. created = what create() returned. demo_code is sent only for the fixed
    // test code, so the app can show it to testers; never in production, and never for a code that is really sent
    sentData(created) {
        const data = { expires_in_seconds: OTP_EXPIRY_MINUTES * 60, resend_after_seconds: OTP_RESEND_SECONDS };
        if (created.isDemo && process.env.NODE_ENV !== "production") {
            data.demo_code = DEV_OTP;
        }
        return data;
    },

    // Checks a code against the newest one for this target and purpose (and this user, for codes asked for while
    // logged in). Every check counts as an attempt, counted before comparing, so guesses sent at the same time
    // can't get past OTP_MAX_ATTEMPTS. Returns { otpId } or { errorKey }
    async check({ target_hash, purpose, code, user_id = null }) {
        const result = await db.query(
            `SELECT id, otp_hash, used_at, expires_at > NOW() AS is_valid
             FROM otp_codes
             WHERE target_hash = $1 AND purpose = $2 AND user_id IS NOT DISTINCT FROM $3
             ORDER BY id DESC LIMIT 1`,
            [target_hash, purpose, user_id],
        );
        const record = result.rows[0];

        if (!record || record.used_at) {
            return { errorKey: "rest_invalid_otp" };
        }
        if (!record.is_valid) {
            return { errorKey: "rest_expired_otp" };
        }

        const counted = await db.query(
            "UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1 AND attempts < $2",
            [record.id, OTP_MAX_ATTEMPTS],
        );
        if (counted.rowCount === 0) {
            return { errorKey: "rest_otp_attempts_exceeded" };
        }

        if (!common.otpMatches(code, record.otp_hash)) {
            return { errorKey: "rest_invalid_otp" };
        }
        return { otpId: record.id };
    },

    // Uses the code up. false = it was already used (two requests with the same code at the same moment).
    // client: the transaction's client, so the code is used only if the rest of the save succeeds
    async markUsed(otpId, client = db) {
        const result = await client.query("UPDATE otp_codes SET used_at = NOW() WHERE id = $1 AND used_at IS NULL", [otpId]);
        return result.rowCount === 1;
    },

    // A code that could not be sent is removed, so it doesn't count against the user's limits
    async remove(otpId) {
        await db.query("DELETE FROM otp_codes WHERE id = $1", [otpId]);
    },
};

export default otp;
