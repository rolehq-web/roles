import Joi from "joi";
import constant from "../../../config/constant.js";
import { pagination, dateRange } from "./commonValidation.js";

// Highest salary that can be entered (₹ per year)
const MAX_SALARY = 1000000000;

// Guest job listing (query string): page, limit, search (title / company / location), job_type, work_mode
const listJobsSchema = Joi.object({
  ...pagination,
  search: dateRange.search,
  job_type: Joi.string().valid(...constant.JOB_TYPES),
  work_mode: Joi.string().valid(...constant.WORK_MODES),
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
  description: Joi.string().trim().min(10).max(4096).required(),
});

export default {
  listJobsSchema,
  createJobSchema,
};
