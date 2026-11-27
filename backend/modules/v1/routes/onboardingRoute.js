import express from "express";
import onboardingController from "../controllers/onboardingController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/onboardingValidation.js";
import documentUpload from "../../../config/documentUpload.js";
import constant from "../../../config/constant.js";

const {
  documentSchema, candidateTypeSchema, companyTypeSchema, identitySchema, clientAttestationSchema,
  domainSchema, workEmailSchema, workEmailVerifySchema,
} = schemas;
const { RATE_LIMITS, ROLES } = constant;

const onboardingRoutes = express.Router();

const anyRole = middleware.allowedRoles(ROLES.CANDIDATE, ROLES.EMPLOYER);
const candidates = middleware.allowedRoles(ROLES.CANDIDATE);
const recruiters = middleware.allowedRoles(ROLES.EMPLOYER);
const uploadLimit = middleware.rateLimiter(RATE_LIMITS.UPLOAD.max, RATE_LIMITS.UPLOAD.minutes);
const codeLimit = middleware.rateLimiter(RATE_LIMITS.SEND_OTP.max, RATE_LIMITS.SEND_OTP.minutes);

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

onboardingRoutes.post("/identity", anyRole, middleware.validateJoi(identitySchema), onboardingController.verifyIdentity);

onboardingRoutes.post("/submit", anyRole, onboardingController.submitVerification);

// ---------- Job seekers ----------
onboardingRoutes.post("/candidate-type", candidates, middleware.validateJoi(candidateTypeSchema), onboardingController.selectType);

onboardingRoutes.post("/client-attestation", candidates, middleware.validateJoi(clientAttestationSchema), onboardingController.saveClientAttestation);

// ---------- Recruiters ----------
onboardingRoutes.post("/company-type", recruiters, middleware.validateJoi(companyTypeSchema), onboardingController.selectType);

onboardingRoutes.post("/domain", codeLimit, recruiters, middleware.validateJoi(domainSchema), onboardingController.verifyDomain);

onboardingRoutes.post("/work-email/send-code", codeLimit, recruiters, middleware.validateJoi(workEmailSchema), onboardingController.sendWorkEmailCode);

onboardingRoutes.post("/work-email/verify", recruiters, middleware.validateJoi(workEmailVerifySchema), onboardingController.verifyWorkEmail);

onboardingRoutes.post("/enter-app", recruiters, onboardingController.enterApp);

export default onboardingRoutes;
