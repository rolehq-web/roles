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
const candidates = middleware.allowedRoles(ROLES.CANDIDATE);
const swipeLimit = middleware.rateLimiter(RATE_LIMITS.SWIPE.max, RATE_LIMITS.SWIPE.minutes);

// ---------- Discover ----------
// The deck, best fit first: jobs for job seekers, job seekers for recruiters (?job_id = which of their jobs)
matchingRoutes.get("/deck", anyRole, middleware.validateJoi(deckSchema), matchingController.getDeck);

// Swipe: pass (left) or request (right). A request to someone who already asked you is a match at once
matchingRoutes.post("/swipe", swipeLimit, anyRole, middleware.validateJoi(swipeSchema), matchingController.swipe);

// Job seekers' Credits this week (free plan: constant.CREDITS.WEEKLY requests, from Monday 00:00 India time)
matchingRoutes.get("/credits", candidates, matchingController.getCredits);

// ---------- Requests ----------
// ?box=received (waiting for your answer) | sent
matchingRoutes.get("/requests", anyRole, middleware.validateJoi(requestsSchema), matchingController.listRequests);
matchingRoutes.post("/requests/:id/accept", anyRole, middleware.writeRateLimiter, matchingController.acceptRequest);
matchingRoutes.post("/requests/:id/decline", anyRole, middleware.writeRateLimiter, matchingController.declineRequest);
// Recruiters answer an application (in the received box with source "application"): accept → a match
matchingRoutes.post("/applications/:id/accept", recruiters, middleware.writeRateLimiter, matchingController.acceptApplication);
matchingRoutes.post("/applications/:id/decline", recruiters, middleware.writeRateLimiter, matchingController.declineApplication);

// ---------- Matches ----------
// Names, contact details and (for recruiters) the job seeker's default resume open up here
matchingRoutes.get("/matches", anyRole, matchingController.listMatches);
matchingRoutes.get("/matches/:id/resume", recruiters, matchingController.matchResume);

// ---------- Passed cards (Matches → Rejected) ----------
matchingRoutes.get("/passes", anyRole, matchingController.listPasses);
matchingRoutes.delete("/passes/:id", anyRole, middleware.writeRateLimiter, matchingController.undoPass);

export default matchingRoutes;
