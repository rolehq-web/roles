import express from "express";
import resumeController from "../controllers/resumeController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/resumeValidation.js";
import constant from "../../../config/constant.js";

const { uploadSignatureSchema, saveResumeSchema } = schemas;
const { RATE_LIMITS, ROLES } = constant;

const resumeRoutes = express.Router();

const candidates = middleware.allowedRoles(ROLES.CANDIDATE);
const uploadLimit = middleware.rateLimiter(RATE_LIMITS.UPLOAD.max, RATE_LIMITS.UPLOAD.minutes);

// ---------- Job seekers: saved resumes (Account → Resumes) ----------
// The list (the resume from verification is copied in the first time)
resumeRoutes.get("/", candidates, resumeController.listResumes);

// Upload, step 1: a signature for the browser to upload one file straight to Cloudinary (resumes/<user id>)
resumeRoutes.post("/upload-signature", uploadLimit, candidates, middleware.validateJoi(uploadSignatureSchema), resumeController.uploadSignature);

// Upload, step 2: Cloudinary's answer → checked and saved. It becomes the default
resumeRoutes.post("/", uploadLimit, candidates, middleware.validateJoi(saveResumeSchema), resumeController.saveUploadedResume);

resumeRoutes.put("/:id/default", candidates, middleware.writeRateLimiter, resumeController.makeDefault);

resumeRoutes.delete("/:id", candidates, middleware.writeRateLimiter, resumeController.deleteResume);

// Open: a Cloudinary link that works for a few minutes (url null while the file is still on this server)
resumeRoutes.get("/:id/link", candidates, resumeController.resumeLink);

// The file itself, to open it (decrypted on the server; only the job seeker's own)
resumeRoutes.get("/:id/file", candidates, resumeController.downloadResume);

export default resumeRoutes;
