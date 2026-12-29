import Joi from "joi";
import constant from "../../../config/constant.js";
import { email, fullName, otp } from "./commonValidation.js";

// Upload for one step (multipart, files in "files").
// doc_type: institution only (ID card / bonafide letter / graduation certificate).
// business_type: company_registration of a registered company (OPC / Pvt Ltd / LLP). Both checked in the module
const documentSchema = Joi.object({
  doc_type: Joi.string().valid(...constant.INSTITUTION_DOC_TYPES),
  business_type: Joi.string().valid(...Object.keys(constant.BUSINESS_TYPES)),
});

// Job seeker "Pick your type"
const candidateTypeSchema = Joi.object({
  candidate_type: Joi.string().valid(...constant.CANDIDATE_TYPES).required(),
});

// Recruiter "Verify your company: Choose type"
const companyTypeSchema = Joi.object({
  company_type: Joi.string().valid(...constant.COMPANY_TYPES).required(),
});

// "Identity verification", back from DigiLocker: the session /identity/start answered (signed, checked in the module)
const identityCompleteSchema = Joi.object({
  session: Joi.string().trim().max(256).pattern(/^\d+\.\d+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/).required(),
});

// Freelancer "Client attestation": the client's name and email
const clientAttestationSchema = Joi.object({
  client_name: fullName.required(),
  client_email: email.required(),
});

// The client's answer page (public): the token from the emailed link, and yes / no
const attestationToken = Joi.string().trim().max(256).pattern(/^\d+\.\d+\.[A-Za-z0-9_-]+$/);
const attestationLinkSchema = Joi.object({
  token: attestationToken.required(),
});
const attestationAnswerSchema = Joi.object({
  token: attestationToken.required(),
  answer: Joi.string().valid("yes", "no").required(),
});

// Founder "Domain live", e.g. yourcompany.com (no https://, no path)
const domainSchema = Joi.object({
  domain: Joi.string().trim().lowercase().max(253)
    .pattern(/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/)
    .required()
    .messages({ "string.pattern.base": "{#label} must look like yourcompany.com" }),
});

// Founder "Work email": send the code, then confirm it
const workEmailSchema = Joi.object({
  work_email: email.required(),
});

const workEmailVerifySchema = Joi.object({
  work_email: email.required(),
  otp: otp.required(),
});

export default {
  documentSchema,
  candidateTypeSchema,
  companyTypeSchema,
  identityCompleteSchema,
  clientAttestationSchema,
  attestationLinkSchema,
  attestationAnswerSchema,
  domainSchema,
  workEmailSchema,
  workEmailVerifySchema,
};
