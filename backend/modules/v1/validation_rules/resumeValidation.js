import Joi from "joi";
import constant from "../../../config/constant.js";

const { RESUMES } = constant;

// Upload, step 1: which kind of file the browser will send to Cloudinary
const uploadSignatureSchema = Joi.object({
  file_type: Joi.string().valid(...RESUMES.TYPES).required(),
});

// Upload, step 2: what Cloudinary answered (public_id, version, signature), the file's name as chosen,
// a name to tell it apart (the file name when empty) and optional tags, "Product Design, Figma"
const saveResumeSchema = Joi.object({
  public_id: Joi.string().trim().max(256).required(),
  version: Joi.number().integer().min(1).required(),
  signature: Joi.string().trim().hex().max(128).required(),
  file_name: Joi.string().trim().max(256).allow(""),
  name: Joi.string().trim().max(RESUMES.NAME).allow(""),
  tags: Joi.string().trim().max(RESUMES.TAGS * (RESUMES.TAG + 2)).allow(""),
});

export default {
  uploadSignatureSchema,
  saveResumeSchema,
};
