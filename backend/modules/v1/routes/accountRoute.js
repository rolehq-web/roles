import express from "express";
import accountController from "../controllers/accountController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/accountValidation.js";
import constant from "../../../config/constant.js";

const { ghostModeSchema, emailSendCodeSchema, emailVerifySchema, phoneSendCodeSchema, phoneVerifySchema, deleteAccountSchema } = schemas;
const { RATE_LIMITS, ROLES } = constant;

const accountRoutes = express.Router();

const anyRole = middleware.allowedRoles(ROLES.CANDIDATE, ROLES.EMPLOYER);
// Codes and password checks: per-IP limit (the codes also have per-address limits, the password the login lock)
const accountLimit = middleware.rateLimiter(RATE_LIMITS.ACCOUNT.max, RATE_LIMITS.ACCOUNT.minutes);

// ---------- Settings (Account page): ghost mode, verification, card and resumes ----------
accountRoutes.get("/settings", anyRole, accountController.getSettings);
accountRoutes.put("/ghost-mode", anyRole, middleware.writeRateLimiter, middleware.validateJoi(ghostModeSchema), accountController.setGhostMode);
// Recruiters: Credits and warning level; job seekers: warning level (Account → Warnings, the Credits pill)
accountRoutes.get("/standing", anyRole, accountController.getStanding);
// Recruiters: their company (Account → Edit profile), from their jobs and verification steps
accountRoutes.get("/company", middleware.allowedRoles(ROLES.EMPLOYER), accountController.getCompany);

// ---------- Change email: code to the new address, then code + current password ----------
accountRoutes.post("/email/send-code", accountLimit, anyRole, middleware.validateJoi(emailSendCodeSchema), accountController.sendEmailCode);
accountRoutes.post("/email/verify", accountLimit, anyRole, middleware.validateJoi(emailVerifySchema), accountController.verifyEmail);

// ---------- Change phone: SMS code to the new number, then code + current password ----------
accountRoutes.post("/phone/send-code", accountLimit, anyRole, middleware.validateJoi(phoneSendCodeSchema), accountController.sendPhoneCode);
accountRoutes.post("/phone/verify", accountLimit, anyRole, middleware.validateJoi(phoneVerifySchema), accountController.verifyPhone);

// ---------- Delete account (current password) ----------
accountRoutes.delete("/", accountLimit, anyRole, middleware.validateJoi(deleteAccountSchema), accountController.deleteAccount);

export default accountRoutes;
