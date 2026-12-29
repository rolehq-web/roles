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
import { resumeSummary } from "./resumeModule.js";
import cloudinary from "../../../config/cloudinary.js";

const { OTP_PURPOSE, OTP_EXPIRY_MINUTES, DB_ERROR, DOCUMENT_DIR, ROLES } = constant;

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
// purpose = null: no code is checked (Change phone while constant.PHONE_OTP is off), only the password
const confirmChange = async ({ userId, target_hash, purpose, code, password, fields }) => {
    const passwordError = await checkPassword(userId, password);
    if (passwordError) {
        return { errorKey: passwordError };
    }
    const otpCheck = purpose ? await otp.check({ target_hash, purpose, code, user_id: userId }) : {};
    if (otpCheck.errorKey) {
        return { errorKey: otpCheck.errorKey };
    }

    const columns = Object.keys(fields);
    const sets = columns.map((column, index) => `${column} = $${index + 2}`);
    const client = await db.connect();
    try {
        await client.query("BEGIN");
        if (purpose && !(await otp.markUsed(otpCheck.otpId, client))) {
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
    // ---------- Settings (Account page) ----------

    // What the Account page shows: ghost mode, the check of the documents, and for job seekers their card and resumes
    async getSettings(request, res) {
        const userId = request.loginUser.id;
        try {
            const result = await db.query(
                `SELECT role, ghost_mode, candidate_type, company_type, verification_status, verification_due_at
                 FROM users WHERE id = $1 AND is_deleted = 0`,
                [userId],
            );
            const user = result.rows[0];
            const isCandidate = user.role === ROLES.CANDIDATE;

            let profile = null;
            let resumes = null;
            if (isCandidate) {
                const [card, summary] = await Promise.all([
                    db.query(
                        "SELECT status, headline, city FROM candidate_profiles WHERE user_id = $1 AND is_deleted = 0",
                        [userId],
                    ),
                    resumeSummary(userId),
                ]);
                const row = card.rows[0];
                profile = {
                    status: row?.status ?? null, // null = no card yet, draft, published
                    headline: row?.headline ?? null,
                    city: row?.city ?? null,
                };
                resumes = { count: summary.count, default_name: summary.default_name };
            }

            return middleware.sendSuccess(res, "rest_keywords_success", {
                ghost_mode: user.ghost_mode === 1,
                candidate_type: user.candidate_type,
                company_type: user.company_type,
                verification: { status: user.verification_status, due_at: user.verification_due_at },
                profile,
                resumes,
            });
        } catch (error) {
            return middleware.sendServerError(res, "accountModule.getSettings", error);
        }
    },

    // Recruiters: their company as job seekers see it (Account → Edit profile). Nothing is stored for it: the name,
    // industry and team size come from their newest job (open ones first), the registration and domain from their
    // verification steps. A step's status: submitted (being checked), verified, rejected
    async getCompany(request, res) {
        const userId = request.loginUser.id;
        try {
            const [userRow, jobRow, stepRows] = await Promise.all([
                db.query("SELECT company_type, verification_status FROM users WHERE id = $1 AND is_deleted = 0", [userId]),
                db.query(
                    `SELECT company_name, company_industry, team_size FROM jobs
                     WHERE employer_id = $1 AND is_deleted = 0
                     ORDER BY is_active DESC, created_at DESC LIMIT 1`,
                    [userId],
                ),
                db.query(
                    `SELECT step_key, status, business_type, domain FROM verification_steps
                     WHERE user_id = $1 AND is_deleted = 0 AND step_key IN ('company_registration', 'domain', 'work_email')`,
                    [userId],
                ),
            ]);
            const user = userRow.rows[0];
            const job = jobRow.rows[0];
            const steps = Object.fromEntries(stepRows.rows.map((row) => [row.step_key, row]));

            return middleware.sendSuccess(res, "rest_keywords_success", {
                company: {
                    name: job?.company_name ?? null,
                    industry: job?.company_industry || null,
                    team_size: job?.team_size ?? null,
                    company_type: user.company_type,
                    registration: steps.company_registration
                        ? { status: steps.company_registration.status, business_type: steps.company_registration.business_type }
                        : null,
                    domain: steps.domain ? { status: steps.domain.status, domain: steps.domain.domain } : null,
                    work_email: steps.work_email ? { status: steps.work_email.status } : null,
                    verification_status: user.verification_status,
                },
            });
        } catch (error) {
            return middleware.sendServerError(res, "accountModule.getCompany", error);
        }
    },

    // Ghost mode on / off. Job seekers: hidden from every deck. Recruiters: not hiring right now
    async setGhostMode(request, res) {
        const userId = request.loginUser.id;
        const on = request.body.on;
        try {
            await db.query("UPDATE users SET ghost_mode = $2 WHERE id = $1 AND is_deleted = 0", [userId, on ? 1 : 0]);
            return middleware.sendSuccess(res, on ? "rest_ghost_mode_on" : "rest_ghost_mode_off", { ghost_mode: on });
        } catch (error) {
            return middleware.sendServerError(res, "accountModule.setGhostMode", error);
        }
    },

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
            return middleware.sendSuccess(res, "rest_email_change_otp_sent", otp.sentData(created));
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
            return middleware.sendSuccess(res, "rest_keywords_otp_sent", otp.sentData(created));
        } catch (error) {
            return middleware.sendServerError(res, "accountModule.sendPhoneCode", error);
        }
    },

    // "Change phone", part 2: the SMS code and the current password change the account's number. While
    // constant.PHONE_OTP is off there is no part 1: the new number (not the current one, not another account's) and
    // the password are enough, and the number is saved unverified
    async verifyPhone(request, res) {
        const userId = request.loginUser.id;
        const { country_code, mobile_number, otp: code, password } = request.body;
        try {
            if (!constant.PHONE_OTP) {
                const user = await loadUser(userId);
                if (country_code === user.country_code && mobile_number === user.mobile_number) {
                    return middleware.sendError(res, "rest_mobile_same");
                }
                if (!(await common.checkunique("users", { country_code, mobile_number }))) {
                    return middleware.sendError(res, "rest_user_mobile_already_exists");
                }
            }
            const result = await confirmChange({
                userId,
                target_hash: common.hashPhone(country_code, mobile_number),
                purpose: constant.PHONE_OTP ? OTP_PURPOSE.PHONE_CHANGE : null,
                code,
                password,
                fields: { country_code, mobile_number, mobile_verified_at: constant.PHONE_OTP ? new Date() : null },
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
            let cloudChatFiles = []; // files this user sent in chats, kept on Cloudinary
            const client = await db.connect();
            try {
                await client.query("BEGIN");
                await client.query("UPDATE users SET is_deleted = 1, is_active = 0 WHERE id = $1 AND is_deleted = 0", [userId]);
                await logoutEverywhere(userId, client);
                await client.query("UPDATE verification_documents SET is_deleted = 1 WHERE user_id = $1 AND is_deleted = 0", [userId]);
                await client.query("UPDATE verification_steps SET is_deleted = 1 WHERE user_id = $1 AND is_deleted = 0", [userId]);
                await client.query(
                    "UPDATE candidate_profiles SET is_deleted = 1, extracted = NULL, date_of_birth = NULL WHERE user_id = $1 AND is_deleted = 0",
                    [userId],
                );
                await client.query(
                    "UPDATE candidate_resumes SET is_deleted = 1, is_default = 0 WHERE user_id = $1 AND is_deleted = 0",
                    [userId],
                );
                await client.query("DELETE FROM job_applications WHERE candidate_id = $1", [userId]);
                await client.query("DELETE FROM saved_jobs WHERE candidate_id = $1", [userId]);
                await client.query("UPDATE profile_files SET is_deleted = 1 WHERE user_id = $1 AND is_deleted = 0", [userId]);
                // Matching and chat: the other side keeps a closed, read-only chat without this user's messages
                await client.query(
                    "UPDATE match_requests SET status = 'expired' WHERE (candidate_id = $1 OR employer_id = $1) AND status = 'pending'",
                    [userId],
                );
                await client.query(
                    "UPDATE matches SET status = 'closed' WHERE (candidate_id = $1 OR employer_id = $1) AND is_deleted = 0",
                    [userId],
                );
                const chatFiles = await client.query(
                    `UPDATE chat_messages SET is_deleted = 1 WHERE sender_id = $1 AND is_deleted = 0
                     RETURNING cloudinary_public_id`,
                    [userId],
                );
                cloudChatFiles = chatFiles.rows.map((row) => row.cloudinary_public_id).filter(Boolean);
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

            // Resumes uploaded to Cloudinary (resumes/<user id>) and the files this user sent in chats
            await cloudinary.removeUserFiles(userId);
            if (cloudinary.isReady()) {
                for (const publicId of cloudChatFiles) await cloudinary.removeFile(publicId);
            }

            mail.sendEmailLater({ to: user.email, template: "account_deleted", data: { name: user.full_name } });
            return middleware.sendSuccess(res, "rest_account_deleted");
        } catch (error) {
            return middleware.sendServerError(res, "accountModule.deleteAccount", error);
        }
    },
};

export default accountModule;
