import crypto from "crypto";
import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import db from "./db.js";
import constant from "./constant.js";
import cloudinary from "./cloudinary.js";

// A stored name kept on Cloudinary ("cld:verification/6/<uuid>.bin") → its public_id, else null (a file in DOCUMENT_DIR)
// Sets up the SDK too (scripts call these helpers before anything else touched Cloudinary)
const cloudinaryIdOf = (storedName) => {
    if (!storedName?.startsWith(constant.CLOUDINARY.STORED_PREFIX)) {
        return null;
    }
    if (!cloudinary.isReady()) {
        throw new Error("Cloudinary is not set up (CLOUDINARY_* in .env)");
    }
    return storedName.slice(constant.CLOUDINARY.STORED_PREFIX.length);
};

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

    // 6-digit OTP. Outside production it is constant.DEV_OTP (123456) for easy testing, unless the code is really
    // delivered (an email code with MAIL_ENABLED=true): then it is random like in production
    generateOtp(reallySent = false) {
        if (process.env.NODE_ENV !== "production" && !reallySent) {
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

    // The original bytes of a file saved with encryptFile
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

    // ---------- Private documents (verification documents, resumes): encrypted under DOCUMENT_DIR ----------

    // The real type of an uploaded file, from its first bytes (not its name), or null when the name and the bytes
    // don't agree: a renamed file (e.g. script.exe → cv.pdf) is refused
    fileTypeOf(file) {
        let ext = path.extname(file.originalname).slice(1).toLowerCase();
        if (ext === "jpeg") {
            ext = "jpg";
        }
        const signature = constant.FILE_SIGNATURES[ext];
        if (!signature) {
            return null;
        }
        const start = file.buffer.subarray(0, signature.length / 2).toString("hex");
        return start === signature ? ext : null;
    },

    // The uploaded name, shown back to the user only: no folders, no control characters, at most 256 characters
    cleanFileName(name) {
        return path.basename(name).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 256) || "file";
    },

    // Saves one file encrypted under DOCUMENT_DIR/<user id>/<random>.bin and returns that name
    async saveEncryptedFile(userId, buffer) {
        const storedName = `${userId}/${crypto.randomUUID()}.bin`;
        const fullPath = path.join(constant.DOCUMENT_DIR, storedName);
        await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
        await fs.promises.writeFile(fullPath, common.encryptFile(buffer), { flag: "wx" });
        return storedName;
    },

    // A verification document: encrypted here, then kept on Cloudinary (private) so every server (local, Render) can
    // read it and it survives a redeploy. Without Cloudinary it stays in DOCUMENT_DIR. Returns the stored name
    async saveDocument(userId, buffer) {
        if (!cloudinary.isReady()) {
            return common.saveEncryptedFile(userId, buffer);
        }
        const folder = `${constant.CLOUDINARY.VERIFICATION_FOLDER}/${userId}`;
        const uploaded = await cloudinary.uploadPrivateBytes(folder, common.encryptFile(buffer), null);
        return constant.CLOUDINARY.STORED_PREFIX + uploaded.public_id;
    },

    // Is this stored name a file on Cloudinary?
    isCloudinaryFile(storedName) {
        return Boolean(storedName?.startsWith(constant.CLOUDINARY.STORED_PREFIX));
    },

    // Copies a saved (encrypted) file to a new name of the same user in DOCUMENT_DIR, e.g. a verification resume into
    // Resumes (moved on to Cloudinary right after, see moveLocalResumesToCloudinary)
    async copyEncryptedFile(userId, storedName) {
        const copyName = `${userId}/${crypto.randomUUID()}.bin`;
        const cloudId = cloudinaryIdOf(storedName);
        if (cloudId) {
            const fullPath = path.join(constant.DOCUMENT_DIR, copyName);
            await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
            await fs.promises.writeFile(fullPath, await cloudinary.readFile(cloudId), { flag: "wx" });
            return copyName;
        }
        await fs.promises.copyFile(
            path.join(constant.DOCUMENT_DIR, storedName),
            path.join(constant.DOCUMENT_DIR, copyName),
            fs.constants.COPYFILE_EXCL,
        );
        return copyName;
    },

    // The original bytes of a saved file (on this server or on Cloudinary)
    async readEncryptedFile(storedName) {
        const cloudId = cloudinaryIdOf(storedName);
        const encrypted = cloudId
            ? await cloudinary.readFile(cloudId)
            : await fs.promises.readFile(path.join(constant.DOCUMENT_DIR, storedName));
        return common.decryptFile(encrypted);
    },

    // Removes saved files (replaced documents, or the files of a request that failed). A missing file is fine
    async removeFiles(storedNames) {
        for (const name of storedNames) {
            try {
                const cloudId = cloudinaryIdOf(name);
                if (cloudId) {
                    await cloudinary.removeFile(cloudId); // logs its own errors
                    continue;
                }
                await fs.promises.unlink(path.join(constant.DOCUMENT_DIR, name));
            } catch (error) {
                if (error.code !== "ENOENT") console.error("Error deleting document:", error.message);
            }
        }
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
