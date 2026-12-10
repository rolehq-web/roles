import express from "express";
import profileController from "../controllers/profileController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/profileValidation.js";
import constant from "../../../config/constant.js";
import { chatFileUpload as singleFileUpload } from "../../../config/documentUpload.js";

const { saveProfileSchema, profileFileSchema } = schemas;
const { RATE_LIMITS, ROLES } = constant;

const profileRoutes = express.Router();

const candidates = middleware.allowedRoles(ROLES.CANDIDATE);
const buildLimit = middleware.rateLimiter(RATE_LIMITS.PROFILE_BUILD.max, RATE_LIMITS.PROFILE_BUILD.minutes);

// ---------- Job seekers: the profile card ----------
// The card and the state of its background build (the app polls this while build.status is "building")
profileRoutes.get("/me", candidates, profileController.getProfile);

// "Build it from my documents": starts the background build (Submit already starts it). Reads files + OCR: per-IP limit
profileRoutes.post("/auto-build", buildLimit, candidates, profileController.autoBuild);

// Files on the card: proof for an entry ("Add proof") or a case study / project. Form-data "file" + purpose
const uploadLimit = middleware.rateLimiter(RATE_LIMITS.UPLOAD.max, RATE_LIMITS.UPLOAD.minutes);
profileRoutes.post("/files", uploadLimit, candidates, singleFileUpload, middleware.validateJoi(profileFileSchema), profileController.uploadFile);
// Open one: the owner, or a recruiter matched with them
profileRoutes.get("/files/:id", middleware.allowedRoles(ROLES.CANDIDATE, ROLES.EMPLOYER), profileController.openFile);

// "Save and start discovering": save + publish; the first save takes the job seeker into the app
profileRoutes.put("/", candidates, middleware.writeRateLimiter, middleware.validateJoi(saveProfileSchema), profileController.saveProfile);

export default profileRoutes;
