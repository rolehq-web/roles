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

// ---------- Guests (no login: "/api/v1/jobs/guest" is in constant.BYPASS_ROUTES) ----------
jobRoutes.get("/guest", guestLimit, middleware.validateJoi(listJobsSchema), jobController.listJobs);

// Filter options + companies (total, cities, companies with their open jobs). Before "/guest/:id"
jobRoutes.get("/guest/facets", guestLimit, jobController.listFacets);

jobRoutes.get("/guest/:id", guestLimit, jobController.getJob);

// ---------- Job seekers ----------
// Not logged in → 401 (open Sign up). Not verified → rest_verification_required (open the verification screen)
jobRoutes.post("/:id/apply", candidates, jobController.applyJob);

// ---------- Recruiters ----------
// Their open jobs with the requests waiting for an answer. Before "/:id" routes
jobRoutes.get("/mine", recruiters, jobController.listMyJobs);

jobRoutes.post("/", recruiters, middleware.validateJoi(createJobSchema), jobController.createJob);

export default jobRoutes;
