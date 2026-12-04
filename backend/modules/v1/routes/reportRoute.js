import express from "express";
import reportController from "../controllers/reportController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/reportValidation.js";
import constant from "../../../config/constant.js";

const { RATE_LIMITS, ROLES } = constant;
const reportRoutes = express.Router();
const anyRole = middleware.allowedRoles(ROLES.CANDIDATE, ROLES.EMPLOYER);
const limit = middleware.rateLimiter(RATE_LIMITS.ACCOUNT.max, RATE_LIMITS.ACCOUNT.minutes);

// "Report this account" (from a card, a profile or the Help center)
reportRoutes.post("/", limit, anyRole, middleware.validateJoi(schemas.reportSchema), reportController.createReport);

export default reportRoutes;
