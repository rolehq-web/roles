import fs from "fs";
import path from "path";
import db from "../../../config/db.js";
import common from "../../../config/common.js";
import constant from "../../../config/constant.js";
import otp from "../../../config/otp.js";
import mail from "../../../config/mail.js";
import middleware from "../../../middleware/middleware.js";
import { userResponse, checkPassword, logoutEverywhere } from "./authModule.js";
import { clearJobListCache } from "./jobModule.js";

const { OTP_PURPOSE, OTP_EXPIRY_MINUTES, OTP_RESEND_SECONDS, DB_ERROR, DOCUMENT_DIR } = constant;

const USER_COLUMNS = `id, role, full_name, email, email_verified_at, country_code, mobile_number, onboarding_step,
    candidate_type, company_type, created_at`;

const loadUser = async (userId) => {
    const result = await db.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1 AND is_deleted = 0`, [userId]);
    return result.rows[0];
};

// The new email / number was taken by another account at the same moment: the unique index stops it
const sendSaveError = (res, where, error) => {
    if (error.code === DB_ERROR.UNIQUE_VIOLATION && ["uq_users_email", "uq_users_mobile"].includes(error.constraint)) {
        return middleware.sendError(res, error.constraint === "uq_users_email" ? "rest_email_already_exists" : "rest_user_mobile_already_exists");
    }
    return middleware.sendServerError(res, where, error);
};

// Checks the code and the password, then saves `fields` on the user (in one transaction with using up the code).
// Returns the updated user, or { errorKey }
const confirmChange = async ({ userId, target_hash, purpose, code, password, fields }) => {
    const passwordError = await checkPassword(userId, password);
    if (passwordError) {
        return { errorKey: passwordError };
    }
    const otpCheck = await otp.check({ target_hash, purpose, code, user_id: userId });
    if (otpCheck.errorKey) {
        return { errorKey: otpCheck.errorKey };
    }

    const columns = Object.keys(fields);
    const sets = columns.map((column, index) => `${column} = $${index + 2}`);
    const client = await db.connect();
    try {
        await client.query("BEGIN");
        if (!(await otp.markUsed(otpCheck.otpId, client))) {
            await client.query("ROLLBACK");
            return { errorKey: "rest_invalid_otp" };
        }
        const updated = await client.query(
            `UPDATE users SET ${sets.join(", ")} WHERE id = $1 AND is_deleted = 0 RETURNING ${USER_COLUMNS}`,
            [userId, ...Object.values(fields)],
        );
        await client.query("COMMIT");
        return updated.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const accountModule = {
    // "Change email", part 1: emails a code to the new address (it must not belong to another account)
    async sendEmailCode(request, res) {
        const userId = request.loginUser.id;
        const { email } = request.body;
        try {
            const user = await loadUser(userId);
            if (email === user.email) {
                return middleware.sendError(res, "rest_email_same");
            }
            if (!(await common.checkunique("users", { email }))) {
                return middleware.sendError(res, "rest_email_already_exists");
            }

            const created = await otp.create({ target_hash: common.hashTarget(email), purpose: OTP_PURPOSE.EMAIL_CHANGE, user_id: userId, ip: request.ip });
            if (created.errorKey) {
                return middleware.sendError(res, created.errorKey, created.data);
            }
            try {
                await mail.sendEmail({ to: email, template: "otp", data: { code: created.code, purpose: "email_change", name: user.full_name } });
            } catch (error) {
                await otp.remove(created.otpId);
                console.error("Email change code not sent:", error.message);
                return middleware.sendError(res, "rest_mail_failed");
            }
            return middleware.sendSuccess(res, "rest_email_change_otp_sent", {
                expires_in_seconds: OTP_EXPIRY_MINUTES * 60,
                resend_after_seconds: OTP_RESEND_SECONDS,
            });
        } catch (error) {
            return middleware.sendServerError(res, "accountModule.sendEmailCode", error);
        }
    },

    // "Change email", part 2: the code from the new address and the current password change the login email
    async verifyEmail(request, res) {
        const userId = request.loginUser.id;
        const { email, otp: code, password } = request.body;
        try {
            const before = await loadUser(userId);
            const result = await confirmChange({
                userId,
                target_hash: common.hashTarget(email),
                purpose: OTP_PURPOSE.EMAIL_CHANGE,
                code,
                password,
                fields: { email, email_verified_at: new Date() },
            });
            if (result.errorKey) {
                return middleware.sendError(res, result.errorKey);
            }
            // Security notice to the old address: if someone else changed it, the owner finds out
            mail.sendEmailLater({ to: before.email, template: "email_changed", data: { name: before.full_name, newEmail: email } });
            return middleware.sendSuccess(res, "rest_email_updated_successfully", { user: userResponse(result) });
        } catch (error) {
            return sendSaveError(res, "accountModule.verifyEmail", error);
        }
    },

    // "Change phone", part 1: an SMS code to the new number (it must not belong to another account)
    async sendPhoneCode(request, res) {
        const userId = request.loginUser.id;
        const { country_code, mobile_number } = request.body;
        try {
            const user = await loadUser(userId);
            if (country_code === user.country_code && mobile_number === user.mobile_number) {
                return middleware.sendError(res, "rest_mobile_same");
            }
            if (!(await common.checkunique("users", { country_code, mobile_number }))) {
                return middleware.sendError(res, "rest_user_mobile_already_exists");
            }

            const created = await otp.create({
                target_hash: common.hashPhone(country_code, mobile_number),
                purpose: OTP_PURPOSE.PHONE_CHANGE,
                user_id: userId,
                ip: request.ip,
            });
            if (created.errorKey) {
                return middleware.sendError(res, created.errorKey, created.data);
            }
            try {
                await common.sendSms(
                    `${country_code}${mobile_number}`,
                    `${created.code} is your rôle. code to change your phone number. It expires in ${OTP_EXPIRY_MINUTES} minutes. Do not share it with anyone.`,
                );
            } catch (error) {
                await otp.remove(created.otpId);
                console.error("Phone change SMS not sent:", error.message);
                return middleware.sendError(res, "rest_sms_failed");
            }
            return middleware.sendSuccess(res, "rest_keywords_otp_sent", {
                expires_in_seconds: OTP_EXPIRY_MINUTES * 60,
                resend_after_seconds: OTP_RESEND_SECONDS,
            });
        } catch (error) {
            return middleware.sendServerError(res, "accountModule.sendPhoneCode", error);
        }
    },

    // "Change phone", part 2: the SMS code and the current password change the account's number
    async verifyPhone(request, res) {
        const userId = request.loginUser.id;
        const { country_code, mobile_number, otp: code, password } = request.body;
        try {
            const result = await confirmChange({
                userId,
                target_hash: common.hashPhone(country_code, mobile_number),
                purpose: OTP_PURPOSE.PHONE_CHANGE,
                code,
                password,
                fields: { country_code, mobile_number, mobile_verified_at: new Date() },
            });
            if (result.errorKey) {
                return middleware.sendError(res, result.errorKey);
            }
            return middleware.sendSuccess(res, "rest_mobile_updated_successfully", { user: userResponse(result) });
        } catch (error) {
            return sendSaveError(res, "accountModule.verifyPhone", error);
        }
    },

    // "Delete account" (password asked again). In one transaction: the account is soft-deleted (its email and
    // number are free to sign up again), every device is logged out, the verification steps, documents and profile
    // card are removed, a job seeker's applications are deleted and a recruiter's jobs are closed.
    // Then the encrypted document files are erased from disk
    async deleteAccount(request, res) {
        const userId = request.loginUser.id;
        try {
            const passwordError = await checkPassword(userId, request.body.password);
            if (passwordError) {
                return middleware.sendError(res, passwordError);
            }
            const user = await loadUser(userId);

            let closedJobs = 0;
            const client = await db.connect();
            try {
                await client.query("BEGIN");
                await client.query("UPDATE users SET is_deleted = 1, is_active = 0 WHERE id = $1 AND is_deleted = 0", [userId]);
                await logoutEverywhere(userId, client);
                await client.query("UPDATE verification_documents SET is_deleted = 1 WHERE user_id = $1 AND is_deleted = 0", [userId]);
                await client.query("UPDATE verification_steps SET is_deleted = 1 WHERE user_id = $1 AND is_deleted = 0", [userId]);
                await client.query(
                    "UPDATE candidate_profiles SET is_deleted = 1, extracted = NULL WHERE user_id = $1 AND is_deleted = 0",
                    [userId],
                );
                await client.query("DELETE FROM job_applications WHERE candidate_id = $1", [userId]);
                const jobs = await client.query(
                    "UPDATE jobs SET is_active = 0 WHERE employer_id = $1 AND is_active = 1 AND is_deleted = 0",
                    [userId],
                );
                closedJobs = jobs.rowCount;
                await client.query("COMMIT");
            } catch (error) {
                await client.query("ROLLBACK");
                throw error;
            } finally {
                client.release();
            }

            if (closedJobs > 0) {
                clearJobListCache();
            }
            // The user's folder of encrypted documents (named by their id, never by request input)
            await fs.promises.rm(path.join(DOCUMENT_DIR, String(userId)), { recursive: true, force: true })
                .catch((error) => console.error("accountModule.deleteAccount: documents not erased:", error.message));

            mail.sendEmailLater({ to: user.email, template: "account_deleted", data: { name: user.full_name } });
            return middleware.sendSuccess(res, "rest_account_deleted");
        } catch (error) {
            return middleware.sendServerError(res, "accountModule.deleteAccount", error);
        }
    },
};

export default accountModule;
