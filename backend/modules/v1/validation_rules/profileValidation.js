import Joi from "joi";
import constant from "../../../config/constant.js";
import { fullName } from "./commonValidation.js";

const { PROFILE_LIMITS } = constant;

// "2023-04" or "2023"
const month = Joi.string().trim().pattern(/^\d{4}(-(0[1-9]|1[0-2]))?$/).allow(null, "")
  .messages({ "string.pattern.base": "{#label} must look like 2023-04 or 2023" });
const shortText = Joi.string().trim().max(PROFILE_LIMITS.TEXT).allow(null, "");
const year = Joi.number().integer().min(1950).max(2100).allow(null);
// a file the job seeker uploaded with POST /profile/files (the module checks it is theirs)
const fileId = Joi.number().integer().min(1).allow(null);

// The job seeker saves (and publishes) their profile card: the checked / edited card plus the two things
// a resume can't say. Saving the first time takes them into the app
const saveProfileSchema = Joi.object({
  full_name: fullName.required(),
  headline: Joi.string().trim().max(PROFILE_LIMITS.HEADLINE).allow(null, ""),
  city: Joi.string().trim().max(PROFILE_LIMITS.CITY).allow(null, ""),
  experience: Joi.array().max(PROFILE_LIMITS.EXPERIENCE).items(Joi.object({
    title: shortText,
    company: shortText,
    start: month,
    end: month,
    is_current: Joi.boolean().default(false),
    employment_type: Joi.string().valid(...constant.PROFILE_WORK_TYPES).allow(null, ""),
    location: Joi.string().trim().max(PROFILE_LIMITS.CITY).allow(null, ""),
    description: Joi.string().trim().max(PROFILE_LIMITS.ENTRY_TEXT).allow(null, ""),
    proof_file_id: fileId,
  })).default([]),
  education: Joi.array().max(PROFILE_LIMITS.EDUCATION).items(Joi.object({
    degree: shortText,
    field: shortText,
    institution: shortText,
    start_year: year,
    year,
    grade: Joi.string().trim().max(PROFILE_LIMITS.GRADE).allow(null, ""),
    proof_file_id: fileId,
  })).default([]),
  skills: Joi.array().max(PROFILE_LIMITS.SKILLS).items(Joi.string().trim().max(PROFILE_LIMITS.SKILL)).default([]),
  about: Joi.string().trim().max(PROFILE_LIMITS.ABOUT).allow(null, ""),
  certifications: Joi.array().max(PROFILE_LIMITS.CERTIFICATIONS).items(Joi.object({
    name: shortText,
    issuer: shortText,
    year,
    link: Joi.string().trim().max(PROFILE_LIMITS.LINK).allow(null, ""), // only http(s) links are kept (cleanProfile)
    proof_file_id: fileId,
  })).default([]),
  projects: Joi.array().max(PROFILE_LIMITS.PROJECTS).items(Joi.object({
    title: shortText,
    description: Joi.string().trim().max(PROFILE_LIMITS.PROJECT_TEXT).allow(null, ""),
    link: Joi.string().trim().max(PROFILE_LIMITS.LINK).allow(null, ""), // only http(s) links are kept (cleanProfile)
    file_id: fileId,
  })).default([]),
  disability: Joi.string().trim().max(PROFILE_LIMITS.DISABILITY).allow(null, ""),
  // optional: left out = keep the saved value, null / "" = not given
  gender: Joi.string().valid(...constant.PROFILE_GENDERS).allow(null, ""),
  strengths: Joi.string().trim().min(2).max(PROFILE_LIMITS.STRENGTHS).required(),
  growth_areas: Joi.string().trim().min(2).max(PROFILE_LIMITS.STRENGTHS).required(),
});

// Upload a file for the card (form-data "file" + purpose)
const profileFileSchema = Joi.object({
  purpose: Joi.string().valid(...constant.PROFILE_FILES.PURPOSES).required(),
});

export default {
  saveProfileSchema,
  profileFileSchema,
};
