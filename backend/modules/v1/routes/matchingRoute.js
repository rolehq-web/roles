import express from "express";
import matchingController from "../controllers/matchingController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/matchingValidation.js";
import constant from "../../../config/constant.js";

const { deckSchema, swipeSchema, requestsSchema } = schemas;
const { RATE_LIMITS, ROLES } = constant;

const matchingRoutes = express.Router();

const anyRole = middleware.allowedRoles(ROLES.CANDIDATE, ROLES.EMPLOYER);
const recruiters = middleware.allowedRoles(ROLES.EMPLOYER);
const swipeLimit = middleware.rateLimiter(RATE_LIMITS.SWIPE.max, RATE_LIMITS.SWIPE.minutes);

// ---------- Discover ----------
// The deck, best fit first: jobs for job seekers, job seekers for recruiters (?job_id = which of their jobs)
matchingRoutes.get("/deck", anyRole, middleware.validateJoi(deckSchema), matchingController.getDeck);

// Swipe: pass (left) or request (right). A request to someone who already asked you is a match at once
matchingRoutes.post("/swipe", swipeLimit, anyRole, middleware.validateJoi(swipeSchema), matchingController.swipe);

// ---------- Requests ----------
// ?box=received (waiting for your answer) | sent
matchingRoutes.get("/requests", anyRole, middleware.validateJoi(requestsSchema), matchingController.listRequests);
matchingRoutes.post("/requests/:id/accept", anyRole, matchingController.acceptRequest);
matchingRoutes.post("/requests/:id/decline", anyRole, matchingController.declineRequest);

// ---------- Matches ----------
// Names, contact details and (for recruiters) the job seeker's default resume open up here
matchingRoutes.get("/matches", anyRole, matchingController.listMatches);
matchingRoutes.get("/matches/:id/resume", recruiters, matchingController.matchResume);

// ---------- Passed cards (Matches → Rejected) ----------
matchingRoutes.get("/passes", anyRole, matchingController.listPasses);
matchingRoutes.delete("/passes/:id", anyRole, matchingController.undoPass);

export default matchingRoutes;
