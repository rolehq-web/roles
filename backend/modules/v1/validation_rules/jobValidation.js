import Joi from "joi";
import constant from "../../../config/constant.js";
import { pagination, dateRange } from "./commonValidation.js";

// Highest salary that can be entered (₹ per year)
const MAX_SALARY = 1000000000;
const CARD = constant.JOB_CARD_LIMITS;

// Guest job listing (query string). All filters are optional and combine with AND:
// search (title / company / location contains), location (contains), company (exact name), job_type,
// exclude_job_type, work_mode, sector (constant.JOB_SECTORS), salary_min / salary_max (₹ per year: jobs whose range reaches into it),
// ids (comma-separated job ids: the visitor's saved / applied jobs), sort (new / salary)
const years = Joi.number().integer().min(0).max(constant.MAX_EXPERIENCE_YEARS);

const listJobsSchema = Joi.object({
  ...pagination,
  search: dateRange.search,
  location: Joi.string().trim().max(128).allow(""),
  company: Joi.string().trim().max(128).allow(""),
  job_type: Joi.string().valid(...constant.JOB_TYPES),
  exclude_job_type: Joi.string().valid(...constant.JOB_TYPES),
  work_mode: Joi.string().valid(...constant.WORK_MODES),
  sector: Joi.string().valid(...Object.keys(constant.JOB_SECTORS)),
  salary_min: Joi.number().integer().min(0).max(MAX_SALARY),
  salary_max: Joi.number().integer().min(0).max(MAX_SALARY),
  // Years of experience the job seeker has: jobs whose range reaches into this one
  experience_min: years,
  experience_max: years,
  ids: Joi.string().trim().pattern(new RegExp(`^\\d{1,18}(,\\d{1,18}){0,${constant.MAX_JOB_IDS - 1}}$`))
    .messages({ "string.pattern.base": `{#label} must be up to ${constant.MAX_JOB_IDS} comma-separated job ids` }),
  sort: Joi.string().valid(...constant.JOB_SORTS).default("new"),
});

// Recruiter posts a job. Salary is ₹ per year; both are optional, and max can't be below min
const createJobSchema = Joi.object({
  title: Joi.string().trim().min(2).max(128).required(),
  company_name: Joi.string().trim().min(2).max(128).required(),
  location: Joi.string().trim().min(2).max(128).required(),
  job_type: Joi.string().valid(...constant.JOB_TYPES).required(),
  work_mode: Joi.string().valid(...constant.WORK_MODES).required(),
  salary_min: Joi.number().integer().min(0).max(MAX_SALARY).allow(null),
  salary_max: Joi.number().integer().min(0).max(MAX_SALARY).allow(null).when("salary_min", {
    is: Joi.number(),
    then: Joi.number().integer().min(Joi.ref("salary_min")).max(MAX_SALARY).allow(null),
  }),
  experience_min: years.allow(null),
  experience_max: years.allow(null).when("experience_min", {
    is: Joi.number(),
    then: years.min(Joi.ref("experience_min")).allow(null),
  }),
  description: Joi.string().trim().min(10).max(4096).required(),
  // The Discover card (optional): "Brand and digital agency", 24 (people), skill tags, the good / hard parts
  company_industry: Joi.string().trim().max(CARD.INDUSTRY).allow(null, ""),
  team_size: Joi.number().integer().min(1).max(CARD.TEAM_SIZE).allow(null),
  skills: Joi.array().max(CARD.SKILLS).items(Joi.string().trim().min(1).max(CARD.SKILL)).default([]),
  strengths: Joi.string().trim().max(CARD.STRENGTHS).allow(null, ""),
  growth_areas: Joi.string().trim().max(CARD.STRENGTHS).allow(null, ""),
});

export default {
  listJobsSchema,
  createJobSchema,
};
