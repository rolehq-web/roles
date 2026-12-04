import Joi from "joi";

const id = Joi.number().integer().min(1);

// Recruiters: which of their jobs the deck is for (their newest open job when missing)
const deckSchema = Joi.object({
  job_id: id,
});

// A swipe: pass (left) or request (right). Recruiters also say which job seeker
const swipeSchema = Joi.object({
  job_id: id.required(),
  candidate_id: id,
  action: Joi.string().valid("pass", "request").required(),
});

const requestsSchema = Joi.object({
  box: Joi.string().valid("received", "sent").default("received"),
});

export default {
  deckSchema,
  swipeSchema,
  requestsSchema,
};
