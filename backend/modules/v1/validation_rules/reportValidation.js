import Joi from "joi";

// What is reported (a job → its recruiter, or a job seeker; none from the Help center), why, and an optional note
const reportSchema = Joi.object({
  job_id: Joi.number().integer().min(1),
  candidate_id: Joi.number().integer().min(1),
  reason: Joi.string().valid("fee", "fake", "abuse", "other").required(),
  note: Joi.string().trim().max(1000).allow(""),
}).oxor("job_id", "candidate_id");

export default { reportSchema };
