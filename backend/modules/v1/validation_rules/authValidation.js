import Joi from "joi";
import constant from "../../../config/constant.js";
import { email, countryCode, phoneNumber, newPassword, fullName, mustAccept, otp, deviceFields } from "./commonValidation.js";

const role = Joi.string().valid(...Object.values(constant.ROLES));

// "Send code" next to Phone on the sign-up screen (also the resend). Only sign-up codes go out from here:
// a new number from the app uses /account/phone/send-code
const sendOtpSchema = Joi.object({
  country_code: countryCode,
  mobile_number: phoneNumber.required(),
  purpose: Joi.string().valid(constant.OTP_PURPOSE.SIGNUP).default(constant.OTP_PURPOSE.SIGNUP),
});

// "Send code" next to Email on the sign-up screen (also the resend)
const sendEmailOtpSchema = Joi.object({
  email: email.required(),
});

// "Verify" next to a sign-up code: the email code (with email) or the SMS code (with country_code + mobile_number).
// One of the two per call
const verifyOtpSchema = Joi.object({
  email: email,
  country_code: countryCode,
  mobile_number: phoneNumber,
  otp: otp.required(),
}).xor("email", "mobile_number");

// The token /auth/verify-otp answers with ("<code id>.<expiry>.<signature>")
const verifiedToken = Joi.string().trim().max(128);

// "Create account": everything on the sign-up screen, with the two tokens from /auth/verify-otp
const signupSchema = Joi.object({
  role: role.required(),
  full_name: fullName.required(),
  email: email.required(), // job seeker: personal email; recruiter: company email (or a regular one for founders)
  email_token: verifiedToken.required(), // /auth/verify-otp with this email
  password: newPassword.required(),
  country_code: countryCode,
  mobile_number: phoneNumber.required(),
  // /auth/verify-otp with this number; not asked while constant.PHONE_OTP is off (the number is saved unverified)
  mobile_token: constant.PHONE_OTP ? verifiedToken.required() : Joi.any().strip(),
  is_adult: mustAccept, // "I am 18 or older."
  accept_terms: mustAccept, // "I agree to the Terms and the Privacy Policy."
  // "rôle. may contact my former employers or managers…": job seekers only
  accept_reference_check: Joi.when("role", {
    is: constant.ROLES.CANDIDATE,
    then: mustAccept,
    otherwise: Joi.any().strip(),
  }),
  ...deviceFields, // the device this sign-up logs in on
});

// "Log in": email + password (the mockup's login screen), plus the device it logs in on
const loginSchema = Joi.object({
  email: email.required(),
  password: Joi.string().max(constant.PASSWORD_MAX_LENGTH).required(),
  ...deviceFields,
});

// "Forgot password?": the code goes to this email if an account uses it
const forgotPasswordSchema = Joi.object({
  email: email.required(),
});

// "Reset password": the emailed code and the new password
const resetPasswordSchema = Joi.object({
  email: email.required(),
  otp: otp.required(),
  password: newPassword.required(),
});

export default {
  sendOtpSchema,
  sendEmailOtpSchema,
  verifyOtpSchema,
  signupSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
