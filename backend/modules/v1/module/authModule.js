import bcrypt from "bcryptjs";
import db from "../../../config/db.js";
import common from "../../../config/common.js";
import constant from "../../../config/constant.js";
import middleware from "../../../middleware/middleware.js";
import otp from "../../../config/otp.js";
import { loadResumePoint } from "./onboardingModule.js";

const { OTP_PURPOSE, OTP_EXPIRY_MINUTES, OTP_RESEND_SECONDS, CONSENT_TYPES, DB_ERROR } = constant;

// Compared against when the email has no account, so a wrong email takes as long as a wrong password
// and the response time doesn't tell an attacker which emails are registered
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("no-such-account", constant.BCRYPT_ROUNDS);

// The user fields the app receives (never password_hash or the login-protection columns)
const userResponse = (user) => ({
    id: user.id,
    role: user.role,
    full_name: user.full_name,
    email: user.email,
    country_code: user.country_code,
    mobile_number: user.mobile_number,
    onboarding_step: user.onboarding_step,
    candidate_type: user.candidate_type ?? null,
    company_type: user.company_type ?? null,
    created_at: user.created_at,
});

// Two sign-ups with the same email / mobile at the same moment can both pass checkunique;
// the database's unique index then stops the second one, and this turns it into the friendly message
const sendSaveError = (res, where, error) => {
    if (error.code === DB_ERROR.UNIQUE_VIOLATION) {
        const msgKey = error.constraint === "uq_users_email" ? "rest_email_already_exists" : "rest_user_mobile_already_exists";
        return middleware.sendError(res, msgKey);
    }
    return middleware.sendServerError(res, where, error);
};

const authModule = {
    // Sends an SMS code (limits per number in config/otp.js). The number itself is not saved, only its hash
    async sendOtp(request, res) {
        try {
            const { country_code, mobile_number, purpose } = request;

            // Sign-up: no code for a number that already has an account
            if (purpose === OTP_PURPOSE.SIGNUP && !(await common.checkunique("users", { country_code, mobile_number }))) {
                return middleware.sendError(res, "rest_user_mobile_already_exists");
            }

            const created = await otp.create({ target_hash: common.hashPhone(country_code, mobile_number), purpose, ip: request.ip });
            if (created.errorKey) {
                return middleware.sendError(res, created.errorKey, created.data);
            }

            try {
                await common.sendSms(
                    `${country_code}${mobile_number}`,
                    `${created.code} is your rôle. verification code. It expires in ${OTP_EXPIRY_MINUTES} minutes. Do not share it with anyone.`,
                );
            } catch (error) {
                // Not sent: remove the code, so it doesn't count against the user's limits
                await otp.remove(created.otpId);
                console.error("SMS sending failed:", error.message);
                return middleware.sendError(res, "rest_sms_failed");
            }

            return middleware.sendSuccess(res, "rest_keywords_otp_sent", {
                expires_in_seconds: OTP_EXPIRY_MINUTES * 60,
                resend_after_seconds: OTP_RESEND_SECONDS,
            });
        } catch (error) {
            return middleware.sendServerError(res, "authModule.sendOtp", error);
        }
    },

    // Creates the account after the SMS code is checked. The code is used up, and the user, their consents
    // and their login on this device are saved, in one transaction: all of it is saved, or none of it
    async signUp(request, res) {
        try {
            const { role, full_name, email, password, country_code, mobile_number, ip, user_agent } = request;

            const isEmailFree = await common.checkunique("users", { email });
            const isMobileFree = await common.checkunique("users", { country_code, mobile_number });
            // Both already registered: most likely the same person coming back. Login takes them to their last step
            if (!isEmailFree && !isMobileFree) {
                return middleware.sendError(res, "rest_account_exists_login");
            }
            if (!isEmailFree) {
                return middleware.sendError(res, "rest_email_already_exists");
            }
            if (!isMobileFree) {
                return middleware.sendError(res, "rest_user_mobile_already_exists");
            }

            const otpCheck = await otp.check({
                target_hash: common.hashPhone(country_code, mobile_number),
                purpose: OTP_PURPOSE.SIGNUP,
                code: request.otp,
            });
            if (otpCheck.errorKey) {
                return middleware.sendError(res, otpCheck.errorKey);
            }

            // Hashed before the transaction starts, so the slow bcrypt step doesn't hold a database connection
            const password_hash = await bcrypt.hash(password, constant.BCRYPT_ROUNDS);

            // What the user ticked on the sign-up screen (the reference check is for job seekers only)
            const consents = [CONSENT_TYPES.AGE, CONSENT_TYPES.TERMS];
            if (role === constant.ROLES.CANDIDATE) {
                consents.push(CONSENT_TYPES.REFERENCE_CHECK);
            }

            const client = await db.connect();
            let user;
            let login;
            try {
                await client.query("BEGIN");

                // Two requests with the same code can't both create an account
                if (!(await otp.markUsed(otpCheck.otpId, client))) {
                    await client.query("ROLLBACK");
                    return middleware.sendError(res, "rest_invalid_otp");
                }

                // The mobile number is saved only now, after the SMS code proved it belongs to this user
                const created = await client.query(
                    `INSERT INTO users (role, full_name, email, country_code, mobile_number, password_hash,
                         mobile_verified_at, onboarding_step, last_login_at)
                     VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7, NOW())
                     RETURNING id, role, full_name, email, country_code, mobile_number, onboarding_step, candidate_type, company_type, created_at`,
                    [role, full_name, email, country_code, mobile_number, password_hash, constant.SIGNUP_NEXT_STEP[role]],
                );
                user = created.rows[0];

                for (const consent_type of consents) {
                    await client.query(
                        `INSERT INTO user_consents (user_id, consent_type, version, ip_address, user_agent)
                         VALUES ($1, $2, $3, $4, $5)`,
                        [user.id, consent_type, constant.CONSENT_VERSION, ip || null, user_agent ? user_agent.slice(0, 512) : null],
                    );
                }

                // request holds the device fields, ip and user_agent
                login = await common.saveDeviceLogin(user.id, request, client);

                await client.query("COMMIT");
            } catch (error) {
                await client.query("ROLLBACK");
                throw error;
            } finally {
                client.release();
            }

            return middleware.sendSuccess(res, "rest_signup_successful", {
                token: login.token,
                device_uid: login.device_uid, // the app / browser keeps it and sends it with the next login
                ...(await loadResumePoint(user)), // is_steps, next_step, current_step: the screen to open
                user: userResponse(user),
            });
        } catch (error) {
            return sendSaveError(res, "authModule.signUp", error);
        }
    },

    // Email + password. Returns the same as sign-up; next_step is the screen where the user left off,
    // so someone who closed the app mid-verification continues from there.
    // A wrong email and a wrong password get the same message. After LOGIN_MAX_FAILS wrong passwords in a row
    // the account can't log in for LOGIN_LOCK_MINUTES (stops password guessing)
    async login(request, res) {
        try {
            const { email, password } = request;

            const result = await db.query(
                `SELECT id, role, full_name, email, country_code, mobile_number, password_hash, onboarding_step,
                        candidate_type, company_type, is_active, login_locked_until > NOW() AS is_locked, created_at,
                        verification_status, verification_failed_reason
                 FROM users
                 WHERE email = $1 AND is_deleted = 0`,
                [email],
            );
            const user = result.rows[0];

            if (!user) {
                await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
                return middleware.sendError(res, "rest_invalid_login_credentials");
            }
            if (user.is_locked) {
                return middleware.sendError(res, "rest_login_locked", { retry_after_minutes: constant.LOGIN_LOCK_MINUTES });
            }

            const isPasswordRight = await bcrypt.compare(password, user.password_hash);
            if (!isPasswordRight) {
                // The count restarts when the lock starts, so each lock lasts LOGIN_LOCK_MINUTES
                await db.query(
                    `UPDATE users
                     SET login_locked_until = CASE WHEN failed_login_count + 1 >= $2
                                                   THEN NOW() + make_interval(mins => $3::int) ELSE login_locked_until END,
                         failed_login_count = CASE WHEN failed_login_count + 1 >= $2 THEN 0 ELSE failed_login_count + 1 END
                     WHERE id = $1`,
                    [user.id, constant.LOGIN_MAX_FAILS, constant.LOGIN_LOCK_MINUTES],
                );
                return middleware.sendError(res, "rest_invalid_login_credentials");
            }

            if (user.is_active !== 1) {
                return middleware.sendError(res, "rest_account_inactive");
            }
            // The documents failed the check after Submit: no more access (told only after the right password)
            if (user.verification_status === constant.VERIFICATION_STATUS.FAILED) {
                return middleware.sendError(res, "rest_verification_failed", {
                    verification_failed: true,
                    reason: user.verification_failed_reason,
                });
            }

            await db.query(
                "UPDATE users SET failed_login_count = 0, login_locked_until = NULL, last_login_at = NOW() WHERE id = $1",
                [user.id],
            );
            const login = await common.saveDeviceLogin(user.id, request);

            return middleware.sendSuccess(res, "rest_login_successful", {
                token: login.token,
                device_uid: login.device_uid,
                ...(await loadResumePoint(user)), // where the user left off: is_steps, next_step, current_step
                user: userResponse(user),
            });
        } catch (error) {
            return middleware.sendServerError(res, "authModule.login", error);
        }
    },
};

export default authModule;
