import express from "express";
import authController from "../controllers/authController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/authValidation.js";
import constant from "../../../config/constant.js";

const { sendOtpSchema, sendEmailOtpSchema, signupSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } = schemas;
const { RATE_LIMITS } = constant;

const authRoutes = express.Router();

// Public (listed in constant.BYPASS_ROUTES). Rate limited per IP first, before any database work
authRoutes.post(
  "/send-otp",
  middleware.rateLimiter(RATE_LIMITS.SEND_OTP.max, RATE_LIMITS.SEND_OTP.minutes),
  middleware.validateJoi(sendOtpSchema),
  authController.sendOtp,
);

authRoutes.post(
  "/send-email-otp",
  middleware.rateLimiter(RATE_LIMITS.SEND_OTP.max, RATE_LIMITS.SEND_OTP.minutes),
  middleware.validateJoi(sendEmailOtpSchema),
  authController.sendEmailOtp,
);

authRoutes.post(
  "/signup",
  middleware.rateLimiter(RATE_LIMITS.SIGNUP.max, RATE_LIMITS.SIGNUP.minutes),
  middleware.validateJoi(signupSchema),
  authController.signUp,
);

authRoutes.post(
  "/login",
  middleware.rateLimiter(RATE_LIMITS.LOGIN.max, RATE_LIMITS.LOGIN.minutes),
  middleware.validateJoi(loginSchema),
  authController.login,
);

// "Forgot password?" → code by email → new password. One per-IP limit for both
const resetLimit = middleware.rateLimiter(RATE_LIMITS.PASSWORD_RESET.max, RATE_LIMITS.PASSWORD_RESET.minutes);

authRoutes.post("/forgot-password", resetLimit, middleware.validateJoi(forgotPasswordSchema), authController.forgotPassword);

authRoutes.post("/reset-password", resetLimit, middleware.validateJoi(resetPasswordSchema), authController.resetPassword);

export default authRoutes;