import express from "express";
import profileController from "../controllers/profileController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/profileValidation.js";
import constant from "../../../config/constant.js";

const { saveProfileSchema } = schemas;
const { RATE_LIMITS, ROLES } = constant;

const profileRoutes = express.Router();

const candidates = middleware.allowedRoles(ROLES.CANDIDATE);
const buildLimit = middleware.rateLimiter(RATE_LIMITS.PROFILE_BUILD.max, RATE_LIMITS.PROFILE_BUILD.minutes);

// ---------- Job seekers: the profile card ----------
// The card and the state of its background build (the app polls this while build.status is "building")
profileRoutes.get("/me", candidates, profileController.getProfile);

// "Build it from my documents": starts the background build (Submit already starts it). Reads files + OCR: per-IP limit
profileRoutes.post("/auto-build", buildLimit, candidates, profileController.autoBuild);

// "Save and start discovering": save + publish; the first save takes the job seeker into the app
profileRoutes.put("/", candidates, middleware.validateJoi(saveProfileSchema), profileController.saveProfile);

export default profileRoutes;
