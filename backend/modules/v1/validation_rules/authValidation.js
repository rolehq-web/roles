import Joi from "joi";
import constant from "../../../config/constant.js";
import { email, countryCode, indianMobileNumber, newPassword, fullName, mustAccept, otp, deviceFields } from "./commonValidation.js";

const role = Joi.string().valid(...Object.values(constant.ROLES));

// "Send code" on the sign-up screen (also the resend)
const sendOtpSchema = Joi.object({
  country_code: countryCode,
  mobile_number: indianMobileNumber.required(),
  purpose: Joi.string().valid(...Object.values(constant.OTP_PURPOSE)).required(),
});

// "Create account": everything on the sign-up screen, with the SMS code from send-otp
const signupSchema = Joi.object({
  role: role.required(),
  full_name: fullName.required(),
  email: email.required(), // job seeker: personal email; recruiter: company email (or a regular one for founders)
  password: newPassword.required(),
  country_code: countryCode,
  mobile_number: indianMobileNumber.required(),
  otp: otp.required(),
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

export default {
  sendOtpSchema,
  signupSchema,
  loginSchema,
};
