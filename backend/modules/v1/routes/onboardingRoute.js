import express from "express";
import onboardingController from "../controllers/onboardingController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/onboardingValidation.js";
import documentUpload from "../../../config/documentUpload.js";
import constant from "../../../config/constant.js";

const {
  documentSchema, candidateTypeSchema, companyTypeSchema, identityCompleteSchema, clientAttestationSchema,
  attestationLinkSchema, attestationAnswerSchema, domainSchema, workEmailSchema, workEmailVerifySchema,
} = schemas;
const { RATE_LIMITS, ROLES, IDENTITY, CLIENT_ATTESTATION } = constant;

const onboardingRoutes = express.Router();

const anyRole = middleware.allowedRoles(ROLES.CANDIDATE, ROLES.EMPLOYER);
const candidates = middleware.allowedRoles(ROLES.CANDIDATE);
const recruiters = middleware.allowedRoles(ROLES.EMPLOYER);
const uploadLimit = middleware.rateLimiter(RATE_LIMITS.UPLOAD.max, RATE_LIMITS.UPLOAD.minutes);
const codeLimit = middleware.rateLimiter(RATE_LIMITS.SEND_OTP.max, RATE_LIMITS.SEND_OTP.minutes);
const identityLimit = middleware.rateLimiter(RATE_LIMITS.IDENTITY.max, RATE_LIMITS.IDENTITY.minutes);
const identityAccountLimit = middleware.accountRateLimiter(IDENTITY.PER_ACCOUNT.max, IDENTITY.PER_ACCOUNT.minutes);
const identityCompleteLimit = middleware.accountRateLimiter(IDENTITY.COMPLETE_PER_ACCOUNT.max, IDENTITY.COMPLETE_PER_ACCOUNT.minutes);
// Each client attestation emails the client: a few a day per account
const attestationAccountLimit = middleware.accountRateLimiter(CLIENT_ATTESTATION.PER_ACCOUNT.max, CLIENT_ATTESTATION.PER_ACCOUNT.minutes);
const attestationLimit = middleware.rateLimiter(RATE_LIMITS.ATTESTATION.max, RATE_LIMITS.ATTESTATION.minutes);

// ---------- Job seekers and recruiters ----------
onboardingRoutes.get("/status", anyRole, onboardingController.getStatus);

// :step = institution, employment, resume_docs, case_studies, resume (job seekers) or company_registration
// (recruiters), see constant.UPLOAD_STEPS. Files in "files". The module checks the step belongs to the user's flow
onboardingRoutes.post(
  "/documents/:step",
  uploadLimit,
  anyRole,
  documentUpload,
  middleware.validateJoi(documentSchema),
  onboardingController.uploadDocuments,
);

// Aadhaar through DigiLocker (Surepass). start → the link the user opens; complete → called when they are back.
// Starting is limited per IP and per account (paid calls)
onboardingRoutes.post("/identity/start", identityLimit, anyRole, identityAccountLimit, onboardingController.startIdentity);
onboardingRoutes.post(
  "/identity/complete",
  anyRole,
  identityCompleteLimit,
  middleware.validateJoi(identityCompleteSchema),
  onboardingController.completeIdentity,
);

onboardingRoutes.post("/submit", anyRole, middleware.writeRateLimiter, onboardingController.submitVerification);

// ---------- Job seekers ----------
onboardingRoutes.post("/candidate-type", candidates, middleware.writeRateLimiter, middleware.validateJoi(candidateTypeSchema), onboardingController.selectType);

onboardingRoutes.post(
  "/client-attestation",
  codeLimit,
  candidates,
  attestationAccountLimit,
  middleware.validateJoi(clientAttestationSchema),
  onboardingController.saveClientAttestation,
);

// ---------- The freelancer's client (no login: in constant.BYPASS_ROUTES), from the emailed link ----------
// ?token= → who named them and whether they answered; POST { token, answer: yes | no }
onboardingRoutes.get("/client-attestation/answer", attestationLimit, middleware.validateJoi(attestationLinkSchema), onboardingController.getClientAttestation);
onboardingRoutes.post("/client-attestation/answer", attestationLimit, middleware.validateJoi(attestationAnswerSchema), onboardingController.answerClientAttestation);

// ---------- Recruiters ----------
onboardingRoutes.post("/company-type", recruiters, middleware.writeRateLimiter, middleware.validateJoi(companyTypeSchema), onboardingController.selectType);

onboardingRoutes.post("/domain", codeLimit, recruiters, middleware.validateJoi(domainSchema), onboardingController.verifyDomain);

onboardingRoutes.post("/work-email/send-code", codeLimit, recruiters, middleware.validateJoi(workEmailSchema), onboardingController.sendWorkEmailCode);

onboardingRoutes.post("/work-email/verify", recruiters, middleware.writeRateLimiter, middleware.validateJoi(workEmailVerifySchema), onboardingController.verifyWorkEmail);

onboardingRoutes.post("/enter-app", recruiters, middleware.writeRateLimiter, onboardingController.enterApp);

export default onboardingRoutes;
