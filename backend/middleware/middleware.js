import localizify from "localizify";
import CryptoJS from "crypto-js";
import jwt from "jsonwebtoken";
import net from "net";
import { rateLimit } from "express-rate-limit";
import Codes from "../config/status_codes.js";
import constant from "../config/constant.js";
import db from "../config/db.js";
import common from "../config/common.js";
import en from "../languages/en.js";
import hi from "../languages/hn.js";
import gu from "../languages/guj.js";

const { default: local, t } = localizify;
local.add("en", en).add("hi", hi).add("gu", gu);

// AES key and IV from .env (same as enc_dec.html)
const key = CryptoJS.enc.Utf8.parse(process.env.KEY || "");
const iv = CryptoJS.enc.Utf8.parse(process.env.IV || "");

// ---------- Responses ----------

// Every API answers { code, message, data? }. msgKey is a key from languages/en.js,
// translated to the language of the request
const sendApiResponse = (res, httpStatus, code, msgKey, data = null) => {
    local.setLocale(res.locals.language || constant.DEFAULT_LANGUAGE);
    const body = { code, message: t(msgKey) };
    if (data !== null && data !== undefined) {
        body.data = data;
    }
    return res.status(httpStatus).json(body);
};

// A language key in the request's language, for a message inside data (e.g. why a background job failed)
const translate = (res, msgKey) => {
    local.setLocale(res.locals.language || constant.DEFAULT_LANGUAGE);
    return t(msgKey);
};

// code 1
const sendSuccess = (res, msgKey, data = null) => {
    return sendApiResponse(res, Codes.SUCCESS, Codes.RESPONSE_SUCCESS, msgKey, data);
};

// code 0 (still HTTP 200: the request worked, the answer is "no")
const sendError = (res, msgKey, data = null) => {
    return sendApiResponse(res, Codes.SUCCESS, Codes.RESPONSE_ERROR, msgKey, data);
};

// Unexpected error in a try / catch: logged with where it happened, HTTP 500 to the client
const sendServerError = (res, where, error) => {
    console.error(`Error in ${where}:`, error);
    return sendApiResponse(res, Codes.INTERNAL_ERROR, Codes.RESPONSE_ERROR, "rest_keywords_error");
};

// ---------- Middleware used by server.js for every request ----------

// Reads the Accept-Language header: en (default), hi or gu
const extractHeaderLanguage = (req, res, next) => {
    const lang = (req.headers["accept-language"] || "").slice(0, 2).toLowerCase();
    res.locals.language = constant.LANGUAGES.includes(lang) ? lang : constant.DEFAULT_LANGUAGE;
    next();
};

// The frontend's proxy calls the API from its own server, so req.ip is the frontend's address for every visitor and
// all of them would share one per-IP limit. It sends the visitor's address in x-client-ip; that header is believed
// only with the right api-key (which only the frontend's server has). Runs before every per-IP limit (server.js)
const clientIp = (req, res, next) => {
    const visitor = String(req.headers["x-client-ip"] || "").trim();
    if (visitor && req.headers["api-key"] === process.env.API_KEY && net.isIP(visitor)) {
        Object.defineProperty(req, "ip", { value: visitor, configurable: true, enumerable: true });
    }
    next();
};

// Every request must send the api-key header from .env
const checkApi = (req, res, next) => {
    if (req.headers["api-key"] !== process.env.API_KEY) {
        return sendApiResponse(res, Codes.UNAUTHORIZED, Codes.INVALID_APIKEY, "rest_keywords_unauthorized");
    }
    next();
};

// A text/plain body is an AES-encrypted JSON string: it is decrypted into req.body.
// JSON and form-data bodies pass through as they are
const decryption = (req, res, next) => {
    if (typeof req.body !== "string" || req.body.trim() === "") {
        return next();
    }
    try {
        const decrypted = CryptoJS.AES.decrypt(req.body.trim(), key, { iv }).toString(CryptoJS.enc.Utf8);
        req.body = JSON.parse(decrypted);
    } catch (error) {
        return sendError(res, "rest_invalid_request_payload");
    }
    next();
};

// Every route except constant.BYPASS_ROUTES needs a login token
// (header `token: <jwt>` or `Authorization: Bearer <jwt>`, made by common.saveDeviceLogin).
// Checks the token, then that it is still the saved token of an active device (user_devices.token_hash) and that
// the user is active and not deleted: a logged-out device or a blocked user is refused at once.
// Sets req.loginUser = { id, role, device_id } (role read from the database)
const tokenMiddleware = async (req, res, next) => {
    const isPublicRoute = constant.BYPASS_ROUTES.some((route) => req.path.startsWith(route));
    if (isPublicRoute) {
        return next();
    }

    const token = (req.headers["token"] || req.headers["authorization"] || "").replace("Bearer ", "").trim();
    if (!token) {
        return sendApiResponse(res, Codes.UNAUTHORIZED, Codes.INVALID_TOKEN, "rest_token_missing");
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_WEB_TOKEN, { algorithms: ["HS256"] });
    } catch (error) {
        const msgKey = error.name === "TokenExpiredError" ? "Token_expired_Please_login_again" : "Invalid_token";
        return sendApiResponse(res, Codes.UNAUTHORIZED, Codes.INVALID_TOKEN, msgKey);
    }

    try {
        const result = await db.query(
            `SELECT u.id, u.role, u.is_active, u.verification_status, d.id AS device_id
             FROM user_devices d
             JOIN users u ON u.id = d.user_id AND u.is_deleted = 0
             WHERE d.token_hash = $1 AND d.user_id = $2 AND d.is_active = 1 AND d.is_deleted = 0`,
            [common.hashToken(token), decoded.id],
        );
        const user = result.rows[0];
        if (!user) {
            return sendApiResponse(res, Codes.UNAUTHORIZED, Codes.INVALID_TOKEN, "You_Are_Not_Logged_In");
        }
        if (user.is_active !== 1) {
            return sendApiResponse(res, Codes.UNAUTHORIZED, Codes.INVALID_TOKEN, "rest_account_inactive");
        }
        // The documents failed the check after Submit: only the routes that tell the app why stay open
        if (user.verification_status === constant.VERIFICATION_STATUS.FAILED
            && !constant.FAILED_VERIFICATION_ALLOWED_ROUTES.includes(req.path)) {
            return sendApiResponse(res, Codes.FORBIDDEN, Codes.RESPONSE_ERROR, "rest_verification_failed", { verification_failed: true });
        }
        req.loginUser = { id: user.id, role: user.role, device_id: user.device_id };
    } catch (error) {
        return sendServerError(res, "tokenMiddleware", error);
    }
    next();
};

// ---------- Middleware used inside routes ----------

// Checks the request with a Joi schema. GET → the query string, others → the body.
// Errors → code 2 with { field: "message" } in data. On success req.body holds the checked values
// (trimmed, with defaults, unknown fields removed), for GET too
const validateJoi = (schema) => (req, res, next) => {
    const input = req.method === "GET" ? req.query : req.body;
    const { error, value } = schema.validate(input || {}, { abortEarly: false, stripUnknown: true });

    if (error) {
        const errors = {};
        for (const detail of error.details) {
            errors[detail.path[0] || "field"] = detail.message.replace(/"/g, "");
        }
        return sendApiResponse(res, Codes.SUCCESS, Codes.MISSING_FIELD, "rest_keywords_required_fields_missing", errors);
    }

    req.body = value;
    next();
};

// Only these roles may call the route (HTTP 403 otherwise):
// router.post("/job/add", middleware.allowedRoles(constant.ROLES.ADMIN), ...)
const allowedRoles = (...roles) => (req, res, next) => {
    if (!roles.includes(req.loginUser?.role)) {
        return sendApiResponse(res, Codes.FORBIDDEN, Codes.RESPONSE_ERROR, "rest_keywords_forbidden");
    }
    next();
};

// At most maxRequests per IP address in windowMinutes (HTTP 429 after that), e.g. for login / OTP routes:
// router.post("/login", middleware.rateLimiter(10, 15), ...)
const rateLimiter = (maxRequests, windowMinutes) => rateLimit({
    limit: maxRequests,
    windowMs: windowMinutes * 60 * 1000,
    handler: (req, res) => sendApiResponse(res, Codes.TOO_MANY_REQUESTS, Codes.RESPONSE_ERROR, "rest_too_many_requests"),
});

// At most maxRequests per logged-in account in windowMinutes (HTTP 429 after that). Goes after tokenMiddleware,
// for things that cost money per call whatever the IP (e.g. a DigiLocker session of the identity step)
const accountRateLimiter = (maxRequests, windowMinutes) => rateLimit({
    limit: maxRequests,
    windowMs: windowMinutes * 60 * 1000,
    keyGenerator: (req) => `user:${req.loginUser.id}`,
    handler: (req, res) => sendApiResponse(res, Codes.TOO_MANY_REQUESTS, Codes.RESPONSE_ERROR, "rest_too_many_requests"),
});

// One shared counter for the small writes of a logged-in account (constant.RATE_LIMITS.WRITE): answer a request,
// undo a pass, save the card, resume default / delete, ghost mode, onboarding picks and submit
const writeRateLimiter = accountRateLimiter(constant.RATE_LIMITS.WRITE.max, constant.RATE_LIMITS.WRITE.minutes);

// The overall limit on every API of a logged-in account (server.js, after tokenMiddleware), so people behind one
// office IP don't share it. Public routes skip it (they have the per-IP limit in server.js and their own)
const apiRateLimiter = rateLimit({
    limit: constant.RATE_LIMITS.API.max,
    windowMs: constant.RATE_LIMITS.API.minutes * 60 * 1000,
    skip: (req) => !req.loginUser,
    keyGenerator: (req) => `user:${req.loginUser.id}`,
    handler: (req, res) => sendApiResponse(res, Codes.TOO_MANY_REQUESTS, Codes.RESPONSE_ERROR, "rest_too_many_requests"),
});

export default {
    sendApiResponse,
    translate,
    sendSuccess,
    sendError,
    sendServerError,
    extractHeaderLanguage,
    clientIp,
    checkApi,
    decryption,
    tokenMiddleware,
    validateJoi,
    allowedRoles,
    rateLimiter,
    accountRateLimiter,
    apiRateLimiter,
    writeRateLimiter,
};
