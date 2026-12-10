import express from "express";
import jobController from "../controllers/jobController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/jobValidation.js";
import constant from "../../../config/constant.js";

const { listJobsSchema, createJobSchema } = schemas;
const { RATE_LIMITS, ROLES } = constant;

const jobRoutes = express.Router();

const candidates = middleware.allowedRoles(ROLES.CANDIDATE);
const recruiters = middleware.allowedRoles(ROLES.EMPLOYER);
const guestLimit = middleware.rateLimiter(RATE_LIMITS.JOB_LIST.max, RATE_LIMITS.JOB_LIST.minutes);
// Per account (after tokenMiddleware), whatever the IP
const applyLimit = middleware.accountRateLimiter(RATE_LIMITS.APPLY.max, RATE_LIMITS.APPLY.minutes);
const saveLimit = middleware.accountRateLimiter(RATE_LIMITS.SAVE_JOB.max, RATE_LIMITS.SAVE_JOB.minutes);
const jobWriteLimit = middleware.accountRateLimiter(RATE_LIMITS.JOB_WRITE.max, RATE_LIMITS.JOB_WRITE.minutes);

// ---------- Guests (no login: "/api/v1/jobs/guest" is in constant.BYPASS_ROUTES) ----------
jobRoutes.get("/guest", guestLimit, middleware.validateJoi(listJobsSchema), jobController.listJobs);

// Filter options + companies (total, cities, companies with their open jobs). Before "/guest/:id"
jobRoutes.get("/guest/facets", guestLimit, jobController.listFacets);

jobRoutes.get("/guest/:id", guestLimit, jobController.getJob);

// ---------- Job seekers ----------
// Not logged in → 401 (open Sign up). Not verified → rest_verification_required (open the verification screen)
jobRoutes.post("/:id/apply", candidates, applyLimit, jobController.applyJob);
// Their applications (Jobs → Applied) and saved jobs (Jobs → Saved), the same on every device. Before "/:id" routes
jobRoutes.get("/applications", candidates, jobController.listApplications);
jobRoutes.get("/saved", candidates, jobController.listSaved);
jobRoutes.put("/:id/save", candidates, saveLimit, jobController.saveJob);
jobRoutes.delete("/:id/save", candidates, saveLimit, jobController.unsaveJob);

// ---------- Recruiters ----------
// Their open jobs with the requests waiting for an answer. Before "/:id" routes
jobRoutes.get("/mine", recruiters, jobController.listMyJobs);

jobRoutes.post("/", recruiters, jobWriteLimit, middleware.validateJoi(createJobSchema), jobController.createJob);
// Edit (the same body as posting) or delete one of their jobs
jobRoutes.put("/:id", recruiters, jobWriteLimit, middleware.validateJoi(createJobSchema), jobController.updateJob);
jobRoutes.delete("/:id", recruiters, jobWriteLimit, jobController.deleteJob);

export default jobRoutes;
