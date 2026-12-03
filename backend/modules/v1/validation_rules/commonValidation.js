import Joi from "joi";
import constant from "../../../config/constant.js";

// Reusable Joi rules. Build each API's schema from these in its own file, e.g. authValidation.js:
//
//   import { email, countryCode, mobileNumber, newPassword, confirmPassword } from "./commonValidation.js";
//   const signupSchema = Joi.object({
//     email: email.required(),
//     country_code: countryCode,
//     mobile_number: mobileNumber.required(),
//     password: newPassword.required(),
//     confirm_password: confirmPassword("password"),
//   });
//
// and use it in the route: middleware.validateJoi(signupSchema)

// ---------- Contact ----------
// Trimmed and lowercased, so "A@B.com " and "a@b.com" are the same account. 254 = the longest valid email
export const email = Joi.string().trim().lowercase().max(254).email();
// Only the countries in constant.ALLOWED_COUNTRY_CODES (defaults to +91 when not sent)
export const countryCode = Joi.string().trim().valid(...constant.ALLOWED_COUNTRY_CODES).default(constant.DEFAULT_COUNTRY_CODE)
  .messages({ "any.only": "{#label} is not supported" });
// Digits only, 7–15 long (E.164 allows at most 15)
export const mobileNumber = Joi.string().trim().pattern(/^\d{7,15}$/)
  .messages({ "string.pattern.base": "{#label} must be 7 to 15 digits" });
// Indian mobile number: 10 digits starting with 6–9
export const indianMobileNumber = Joi.string().trim().pattern(/^[6-9]\d{9}$/)
  .messages({ "string.pattern.base": "{#label} must be a valid 10-digit mobile number" });
// Another country's number: 6–14 digits, and at most 15 digits together with the country code (E.164)
const foreignMobileNumber = Joi.string().trim().pattern(/^\d{6,14}$/)
  .custom((value, helpers) => {
    const codeDigits = String(helpers.state.ancestors[0]?.country_code || "").replace(/\D/g, "").length;
    return codeDigits + value.length > 15 ? helpers.error("string.pattern.base") : value;
  })
  .messages({ "string.pattern.base": "{#label} is not a valid mobile number for this country code" });
// The mobile number of the country_code next to it (use both: { country_code: countryCode, mobile_number: phoneNumber.required() })
export const phoneNumber = Joi.when("country_code", {
  is: constant.INDIA_COUNTRY_CODE,
  then: indianMobileNumber,
  otherwise: foreignMobileNumber,
});

// ---------- Account ----------
// At least one letter and one number. bcrypt only reads the first 72 bytes, so longer passwords are refused
// (emoji and non-English letters take 2–4 bytes each)
export const newPassword = Joi.string().min(constant.PASSWORD_MIN_LENGTH).max(constant.PASSWORD_MAX_LENGTH)
  .pattern(/[A-Za-z]/, "letter").pattern(/\d/, "number")
  .custom((value, helpers) => (Buffer.byteLength(value) > 72 ? helpers.error("password.tooLong") : value))
  .messages({
    "string.pattern.name": "{#label} must contain at least one {#name}",
    "password.tooLong": "{#label} is too long",
  });
// Must equal another field: confirmPassword("password") or confirmPassword("new_password")
export const confirmPassword = (field) => Joi.string().valid(Joi.ref(field)).required()
  .messages({ "any.only": `confirm_password must match ${field}` });
export const username = Joi.string().trim().min(constant.USERNAME_MIN_LENGTH).max(constant.USERNAME_MAX_LENGTH);
// A person's name: letters (any language), spaces, dot, apostrophe, hyphen
export const fullName = username.pattern(/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u)
  .messages({ "string.pattern.base": "{#label} can contain only letters, spaces, dots, apostrophes and hyphens" });
// A checkbox that must be ticked (true / 1 / "true")
export const mustAccept = Joi.boolean().truthy(1, "1").valid(true).required()
  .messages({ "any.only": "{#label} must be accepted", "any.required": "{#label} must be accepted" });
export const address = Joi.string().trim().max(constant.ADDRESS_MAX_LENGTH);
export const language = Joi.string().valid(...constant.LANGUAGES).default(constant.DEFAULT_LANGUAGE);
// 6-digit OTP (common.generateOtp), kept as text
export const otp = Joi.string().trim().pattern(/^\d{6}$/)
  .messages({ "string.pattern.base": "{#label} must be 6 digits" });

// Device info sent with sign-up / login, saved in user_devices (the server adds the IP and user agent itself).
// device_uid: a random id the app / browser keeps and sends every time, so logging in again on the same device
// updates its row instead of adding a new one. Not sent → the server makes one and returns it
export const deviceFields = {
  device_uid: Joi.string().trim().max(128).pattern(/^[A-Za-z0-9._:-]+$/),
  device_type: Joi.string().valid(...constant.DEVICE_TYPES).default(constant.DEVICE_TYPES[0]),
  device_name: Joi.string().trim().max(128).allow(null, ""),
  device_model: Joi.string().trim().max(128).allow(null, ""),
  os_version: Joi.string().trim().max(32).allow(null, ""),
  app_version: Joi.string().trim().max(32).allow(null, ""),
  push_token: Joi.string().trim().max(512).allow(null, ""),
};

// ---------- Lists (query string of GET requests) ----------
export const pagination = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(constant.MAX_PAGE_SIZE).default(constant.DEFAULT_PAGE_SIZE),
};

// Search text and a yyyy-mm-dd range. raw() keeps the text, so the date isn't shifted by the server's time zone
export const dateRange = {
  search: Joi.string().trim().max(constant.SEARCH_MAX_LENGTH).allow(""),
  from_date: Joi.date().iso().raw(),
  to_date: Joi.date().iso().raw().when("from_date", {
    is: Joi.exist(),
    then: Joi.date().iso().min(Joi.ref("from_date")).raw(),
  }),
};

// A positive id, e.g. in the body: { job_id: id.required() }
export const id = Joi.number().integer().min(1);
