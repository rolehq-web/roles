import crypto from "crypto";
import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import db from "./db.js";
import constant from "./constant.js";

// Gmail (or any SMTP server) from .env. For Gmail use an App Password, not the account password
const mailer = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
});

const common = {
    // Unique checker (email, mobile number, username…): true when no row in `table` has these values.
    //   await common.checkunique("users", { email })                          → email free?
    //   await common.checkunique("users", { country_code, mobile_number })    → mobile number free?
    //   await common.checkunique("users", { email }, userId)                  → free, ignoring the user's own row (edit profile)
    // Several columns in `conditions` must all match. Deleted rows (is_deleted = 1) don't count.
    // Table and column names come from code, never from the request
    async checkunique(table, conditions, excludeId = null) {
        const columns = Object.keys(conditions);
        const values = Object.values(conditions);
        const where = columns.map((column, index) => `${column} = $${index + 1}`);

        let sql = `SELECT id FROM ${table} WHERE ${where.join(" AND ")} AND is_deleted = 0`;
        if (excludeId) {
            values.push(excludeId);
            sql += ` AND id <> $${values.length}`;
        }

        const result = await db.query(`${sql} LIMIT 1`, values);
        return result.rows.length === 0;
    },

    // 6-digit OTP. Outside production it is always constant.DEV_OTP (123456) for easy testing
    generateOtp() {
        if (process.env.NODE_ENV !== "production") {
            return constant.DEV_OTP;
        }
        return String(crypto.randomInt(100000, 1000000));
    },

    // OTPs are saved as a keyed hash (OTP_SECRET in .env), never as plain digits,
    // so someone who reads the database can't use the codes
    hashOtp(otp) {
        return crypto.createHmac("sha256", process.env.OTP_SECRET).update(String(otp)).digest("hex");
    },

    // A mobile number / email is not stored until it is verified: otp_codes keeps only this keyed hash of it
    hashTarget(text) {
        return crypto.createHmac("sha256", process.env.OTP_SECRET).update(String(text).toLowerCase()).digest("hex");
    },

    hashPhone(country_code, mobile_number) {
        return common.hashTarget(`${country_code}${mobile_number}`);
    },

    // Encrypts a file's bytes with AES-256-GCM (FILE_ENCRYPTION_KEY in .env, 64 hex characters).
    // Result = 12-byte IV + 16-byte auth tag + encrypted bytes. A changed file fails to decrypt
    encryptFile(buffer) {
        const key = Buffer.from(process.env.FILE_ENCRYPTION_KEY, "hex");
        const iv = crypto.randomBytes(12);
        const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
        const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
        return Buffer.concat([iv, cipher.getAuthTag(), encrypted]);
    },

    // The original bytes of a file saved with encryptFile (for a download API later)
    decryptFile(buffer) {
        const key = Buffer.from(process.env.FILE_ENCRYPTION_KEY, "hex");
        const decipher = crypto.createDecipheriv("aes-256-gcm", key, buffer.subarray(0, 12));
        decipher.setAuthTag(buffer.subarray(12, 28));
        return Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()]);
    },

    // Compares in constant time, so the response time doesn't hint at how many characters matched
    otpMatches(otp, savedHash) {
        const given = Buffer.from(common.hashOtp(otp));
        const saved = Buffer.from(savedHash);
        return given.length === saved.length && crypto.timingSafeEqual(given, saved);
    },

    // Only the SHA-256 of a login token is saved, so someone who reads the database can't use the tokens
    hashToken(token) {
        return crypto.createHash("sha256").update(token).digest("hex");
    },

    // Logs the user in on one device and returns { token, device_uid }.
    // Each device has its own user_devices row (so several devices can be logged in at once) holding the hash of
    // its current token; tokenMiddleware checks it on every request and logout clears it.
    // Logging in again on the same device (same device_uid) replaces that device's token.
    // device: the deviceFields from the request plus ip and user_agent.
    // client: pass the transaction's client to save it inside a transaction
    async saveDeviceLogin(userId, device, client = db) {
        const device_uid = device.device_uid || crypto.randomUUID();
        // jwtid: a random id, so two logins in the same second still get different tokens
        const token = jwt.sign({ id: userId }, process.env.JWT_WEB_TOKEN, {
            algorithm: "HS256",
            expiresIn: `${constant.TOKEN_EXPIRY_DAYS}d`,
            jwtid: crypto.randomUUID(),
        });

        const values = [
            userId,
            device_uid,
            device.device_type || constant.DEVICE_TYPES[0],
            device.device_name || null,
            device.device_model || null,
            device.os_version || null,
            device.app_version || null,
            device.push_token || null,
            common.hashToken(token),
            device.ip || null,
            device.user_agent ? device.user_agent.slice(0, 512) : null,
        ];

        const updated = await client.query(
            `UPDATE user_devices
             SET device_type = $3, device_name = $4, device_model = $5, os_version = $6, app_version = $7,
                 push_token = $8, token_hash = $9, ip_address = $10, user_agent = $11,
                 last_login_at = NOW(), is_active = 1
             WHERE user_id = $1 AND device_uid = $2 AND is_deleted = 0`,
            values,
        );
        if (updated.rowCount === 0) {
            await client.query(
                `INSERT INTO user_devices (user_id, device_uid, device_type, device_name, device_model, os_version,
                     app_version, push_token, token_hash, ip_address, user_agent, last_login_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())`,
                values,
            );
        }
        return { token, device_uid };
    },

    // Sends one SMS. Outside production nothing is sent (the code is always constant.DEV_OTP).
    // TODO before going live: connect an SMS provider here (e.g. MSG91 or Twilio; Indian numbers need a
    // DLT-registered sender and template). Until then sending fails in production, so no one is told
    // "code sent" when it wasn't
    async sendSms(phone, message) {
        if (process.env.NODE_ENV !== "production") {
            console.log(`[SMS not sent in development] to ${phone}`);
            return;
        }
        throw new Error("SMS provider is not set up");
    },

    // await common.sendMail({ to: email, subject: "Your OTP", html: createOtpMailTemplate({ otp }) })
    async sendMail({ to, subject, html }) {
        return mailer.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html });
    },

    // Full link for a file saved in uploads/ (a link that is already full is returned as it is)
    imageUrl(file) {
        if (!file) return null;
        if (file.startsWith("http")) return file;
        return constant.IMAGE_BASE_URL + file;
    },

    // Deletes a file from uploads/ (e.g. the old profile photo). A missing file is not an error
    async deleteUpload(filename) {
        try {
            await fs.promises.unlink(path.join(constant.UPLOAD_DIR, path.basename(filename)));
        } catch (error) {
            if (error.code !== "ENOENT") console.error("Error deleting upload:", error);
        }
    },
};

export default common;
