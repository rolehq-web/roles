import crypto from "crypto";
import bcrypt from "bcryptjs";
import db from "../../../config/db.js";
import common from "../../../config/common.js";
import constant from "../../../config/constant.js";
import middleware from "../../../middleware/middleware.js";
import otp from "../../../config/otp.js";
import mail from "../../../config/mail.js";
import { loadResumePoint } from "./onboardingModule.js";

const { OTP_PURPOSE, OTP_EXPIRY_MINUTES, SIGNUP_VERIFIED_MINUTES, CONSENT_TYPES, DB_ERROR } = constant;

// ---------- Sign-up "verified" tokens ----------
// /auth/verify-otp checks one sign-up code and answers a token "<code id>.<expiry in seconds>.<signature>".
// The signature (OTP_SECRET) covers the code id, the expiry, the purpose and the hash of the email / number,
// so a token works only for the email or number it was made for. Nothing is stored for it: /auth/signup checks
// the signature and uses the code up (otp_codes.used_at) in its transaction, so one code makes one account
const verifiedSignature = (otpId, expires, purpose, target_hash) => crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`signup_verified:${otpId}:${expires}:${purpose}:${target_hash}`)
    .digest("base64url");

const verifiedToken = (otpId, purpose, target_hash) => {
    const expires = Math.floor(Date.now() / 1000) + SIGNUP_VERIFIED_MINUTES * 60;
    return `${otpId}.${expires}.${verifiedSignature(otpId, expires, purpose, target_hash)}`;
};

// The code id the token was made for, or null when it is wrong, expired or for another email / number
const readVerifiedToken = (token, purpose, target_hash) => {
    const [idText, expiresText, signature = ""] = String(token || "").split(".");
    const otpId = Number(idText);
    const expires = Number(expiresText);
    if (!Number.isSafeInteger(otpId) || otpId <= 0 || !Number.isSafeInteger(expires) || expires < Date.now() / 1000) {
        return null;
    }
    const given = Buffer.from(signature);
    const expected = Buffer.from(verifiedSignature(otpId, expires, purpose, target_hash));
    return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? otpId : null;
};

// Compared against when the email has no account, so a wrong email takes as long as a wrong password
// and the response time doesn't tell an attacker which emails are registered
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("no-such-account", constant.BCRYPT_ROUNDS);

// The user fields the app receives (never password_hash or the login-protection columns)
export const userResponse = (user) => ({
    id: user.id,
    role: user.role,
    full_name: user.full_name,
    email: user.email,
    email_verified: Boolean(user.email_verified_at),
    country_code: user.country_code,
    mobile_number: user.mobile_number,
    onboarding_step: user.onboarding_step,
    candidate_type: user.candidate_type ?? null,
    company_type: user.company_type ?? null,
    created_at: user.created_at,
});

// A wrong password counts towards the login lock: after LOGIN_MAX_FAILS in a row the account waits
// LOGIN_LOCK_MINUTES (the count restarts when the lock starts, so each lock lasts LOGIN_LOCK_MINUTES)
const recordWrongPassword = (userId) => db.query(
    `UPDATE users
     SET login_locked_until = CASE WHEN failed_login_count + 1 >= $2
                                   THEN NOW() + make_interval(mins => $3::int) ELSE login_locked_until END,
         failed_login_count = CASE WHEN failed_login_count + 1 >= $2 THEN 0 ELSE failed_login_count + 1 END
     WHERE id = $1`,
    [userId, constant.LOGIN_MAX_FAILS, constant.LOGIN_LOCK_MINUTES],
);

// For logged-in APIs that ask for the password again (change email / phone, delete account).
// Wrong guesses count towards the same lock as login. Returns null, or the language key of the reason
export const checkPassword = async (userId, password) => {
    const result = await db.query(
        "SELECT password_hash, login_locked_until > NOW() AS is_locked FROM users WHERE id = $1 AND is_deleted = 0",
        [userId],
    );
    const user = result.rows[0];
    if (!user) {
        return "rest_user_not_found";
    }
    if (user.is_locked) {
        return "rest_login_locked";
    }
    if (!(await bcrypt.compare(password, user.password_hash))) {
        await recordWrongPassword(userId);
        return "rest_old_password_incorrect";
    }
    await db.query("UPDATE users SET failed_login_count = 0 WHERE id = $1", [userId]);
    return null;
};

// Logs the user out on every device (password reset, account deleted). client: the transaction's client
export const logoutEverywhere = (userId, client = db) => client.query(
    "UPDATE user_devices SET token_hash = NULL, is_active = 0 WHERE user_id = $1 AND is_deleted = 0",
    [userId],
);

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
    // Sign-up SMS code (limits per number in config/otp.js). The number itself is not saved, only its hash
    async sendOtp(request, res) {
        try {
            const { country_code, mobile_number } = request;

            // No code for a number that already has an account
            if (!(await common.checkunique("users", { country_code, mobile_number }))) {
                return middleware.sendError(res, "rest_user_mobile_already_exists");
            }

            const created = await otp.create({
                target_hash: common.hashPhone(country_code, mobile_number),
                purpose: OTP_PURPOSE.SIGNUP,
                ip: request.ip,
            });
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

            return middleware.sendSuccess(res, "rest_keywords_otp_sent", otp.sentData(created));
        } catch (error) {
            return middleware.sendServerError(res, "authModule.sendOtp", error);
        }
    },

    // Sign-up email code: proves the email belongs to the person signing up (same limits as the SMS code).
    // The email is not saved here, only its hash
    async sendEmailOtp(request, res) {
        try {
            const { email } = request;

            if (!(await common.checkunique("users", { email }))) {
                return middleware.sendError(res, "rest_email_already_exists");
            }

            const created = await otp.create({ target_hash: common.hashTarget(email), purpose: OTP_PURPOSE.SIGNUP_EMAIL, ip: request.ip });
            if (created.errorKey) {
                return middleware.sendError(res, created.errorKey, created.data);
            }

            try {
                await mail.sendEmail({ to: email, template: "otp", data: { code: created.code, purpose: "signup" } });
            } catch (error) {
                await otp.remove(created.otpId);
                console.error("Sign-up email code not sent:", error.message);
                return middleware.sendError(res, "rest_mail_failed");
            }

            return middleware.sendSuccess(res, "rest_signup_email_code_sent", otp.sentData(created));
        } catch (error) {
            return middleware.sendServerError(res, "authModule.sendEmailOtp", error);
        }
    },

    // "Verify" next to a sign-up code. With email: the email code; with mobile_number: the SMS code. A right code
    // answers { verified_token, type, expires_in_seconds }: /auth/signup needs the email's and the number's token.
    // The code is not used up here (sign-up does that), and every check counts as one of its OTP_MAX_ATTEMPTS
    async verifyOtp(request, res) {
        try {
            const { email, country_code, mobile_number } = request;
            const isEmail = !!email;
            const purpose = isEmail ? OTP_PURPOSE.SIGNUP_EMAIL : OTP_PURPOSE.SIGNUP;
            const target_hash = isEmail ? common.hashTarget(email) : common.hashPhone(country_code, mobile_number);

            // Taken since the code was sent: say so now, not after the whole form is filled in
            if (isEmail && !(await common.checkunique("users", { email }))) {
                return middleware.sendError(res, "rest_email_already_exists");
            }
            if (!isEmail && !(await common.checkunique("users", { country_code, mobile_number }))) {
                return middleware.sendError(res, "rest_user_mobile_already_exists");
            }

            const checked = await otp.check({ target_hash, purpose, code: request.otp });
            if (checked.errorKey) {
                return middleware.sendError(res, checked.errorKey, { field: isEmail ? "email" : "mobile" });
            }

            return middleware.sendSuccess(res, isEmail ? "rest_email_code_verified" : "rest_mobile_code_verified", {
                type: isEmail ? "email" : "mobile",
                verified_token: verifiedToken(checked.otpId, purpose, target_hash),
                expires_in_seconds: SIGNUP_VERIFIED_MINUTES * 60,
            });
        } catch (error) {
            return middleware.sendServerError(res, "authModule.verifyOtp", error);
        }
    },

    // Creates the account once the email and the mobile number were both verified (/auth/verify-otp tokens). Their
    // codes are used up, and the user, their consents and their login on this device are saved, in one
    // transaction: all of it is saved, or none of it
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

            // Both must be verified: the tokens prove /auth/verify-otp accepted a code for this email and this number
            const emailOtpId = readVerifiedToken(request.email_token, OTP_PURPOSE.SIGNUP_EMAIL, common.hashTarget(email));
            if (!emailOtpId) {
                return middleware.sendError(res, "rest_email_not_verified", { field: "email" });
            }
            // The SMS code only while constant.PHONE_OTP is on; off, the number is saved unverified
            const mobileOtpId = constant.PHONE_OTP
                ? readVerifiedToken(request.mobile_token, OTP_PURPOSE.SIGNUP, common.hashPhone(country_code, mobile_number))
                : null;
            if (constant.PHONE_OTP && !mobileOtpId) {
                return middleware.sendError(res, "rest_mobile_not_verified", { field: "mobile" });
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

                // Two requests with the same tokens can't both create an account
                if (!(await otp.markUsed(emailOtpId, client))) {
                    await client.query("ROLLBACK");
                    return middleware.sendError(res, "rest_email_not_verified", { field: "email" });
                }
                if (mobileOtpId && !(await otp.markUsed(mobileOtpId, client))) {
                    await client.query("ROLLBACK");
                    return middleware.sendError(res, "rest_mobile_not_verified", { field: "mobile" });
                }

                // The mobile number and the email are saved only now, after the codes proved they belong to this user
                // (the number without a code while constant.PHONE_OTP is off: mobile_verified_at stays empty)
                const created = await client.query(
                    `INSERT INTO users (role, full_name, email, country_code, mobile_number, password_hash,
                         mobile_verified_at, email_verified_at, onboarding_step, last_login_at)
                     VALUES ($1, $2, $3, $4, $5, $6, ${constant.PHONE_OTP ? "NOW()" : "NULL"}, NOW(), $7, NOW())
                     RETURNING id, role, full_name, email, email_verified_at, country_code, mobile_number, onboarding_step,
                               candidate_type, company_type, created_at`,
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
                `SELECT id, role, full_name, email, email_verified_at, country_code, mobile_number, password_hash,
                        onboarding_step, candidate_type, company_type, is_active, login_locked_until > NOW() AS is_locked,
                        created_at, verification_status, verification_failed_reason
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
                await recordWrongPassword(user.id);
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

    // "Forgot password?": emails a reset code. The answer is the same whether or not an account uses the email
    // (a code is made either way and the email is sent in the background), so it can't be used to find accounts
    async forgotPassword(request, res) {
        try {
            const { email } = request;

            const created = await otp.create({ target_hash: common.hashTarget(email), purpose: OTP_PURPOSE.FORGOT_PASSWORD, ip: request.ip });
            if (created.errorKey) {
                return middleware.sendError(res, created.errorKey, created.data);
            }

            const result = await db.query(
                "SELECT full_name FROM users WHERE email = $1 AND is_deleted = 0 AND is_active = 1",
                [email],
            );
            const user = result.rows[0];
            if (user) {
                mail.sendEmail({ to: email, template: "otp", data: { code: created.code, purpose: "forgot_password", name: user.full_name } })
                    .catch(async (error) => {
                        console.error("Password reset email not sent:", error.message);
                        await otp.remove(created.otpId).catch(() => {});
                    });
            }

            return middleware.sendSuccess(res, "rest_reset_code_sent", otp.sentData(created));
        } catch (error) {
            return middleware.sendServerError(res, "authModule.forgotPassword", error);
        }
    },

    // "Reset password": the emailed code sets a new password. The login lock is lifted, the email counts as
    // confirmed (the code reached it), and every device is logged out so an old session can't stay in
    async resetPassword(request, res) {
        try {
            const { email, password } = request;

            const result = await db.query(
                "SELECT id, full_name FROM users WHERE email = $1 AND is_deleted = 0 AND is_active = 1",
                [email],
            );
            const user = result.rows[0];
            if (!user) {
                return middleware.sendError(res, "rest_invalid_otp");
            }

            const otpCheck = await otp.check({ target_hash: common.hashTarget(email), purpose: OTP_PURPOSE.FORGOT_PASSWORD, code: request.otp });
            if (otpCheck.errorKey) {
                return middleware.sendError(res, otpCheck.errorKey);
            }

            const password_hash = await bcrypt.hash(password, constant.BCRYPT_ROUNDS);

            const client = await db.connect();
            try {
                await client.query("BEGIN");
                if (!(await otp.markUsed(otpCheck.otpId, client))) {
                    await client.query("ROLLBACK");
                    return middleware.sendError(res, "rest_invalid_otp");
                }
                await client.query(
                    `UPDATE users SET password_hash = $2, failed_login_count = 0, login_locked_until = NULL,
                         email_verified_at = COALESCE(email_verified_at, NOW())
                     WHERE id = $1`,
                    [user.id, password_hash],
                );
                await logoutEverywhere(user.id, client);
                await client.query("COMMIT");
            } catch (error) {
                await client.query("ROLLBACK");
                throw error;
            } finally {
                client.release();
            }

            // Security notice: if someone else reset the password, the owner finds out
            mail.sendEmailLater({ to: email, template: "password_changed", data: { name: user.full_name } });
            return middleware.sendSuccess(res, "rest_password_reset");
        } catch (error) {
            return middleware.sendServerError(res, "authModule.resetPassword", error);
        }
    },
};

export default authModule;
