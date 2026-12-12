import Joi from "joi";
import constant from "../../../config/constant.js";
import { email, countryCode, phoneNumber, otp } from "./commonValidation.js";

// The current password, asked again before the account's email / phone changes or the account is deleted
const password = Joi.string().max(constant.PASSWORD_MAX_LENGTH).required();

// "Change email", part 1: a code goes to the new address
const emailSendCodeSchema = Joi.object({
  email: email.required(),
});

// "Change email", part 2: the code from the new address + the current password
const emailVerifySchema = Joi.object({
  email: email.required(),
  otp: otp.required(),
  password,
});

// "Change phone", part 1: an SMS code goes to the new number
const phoneSendCodeSchema = Joi.object({
  country_code: countryCode,
  mobile_number: phoneNumber.required(),
});

// "Change phone", part 2: the SMS code + the current password (only the password while constant.PHONE_OTP is off)
const phoneVerifySchema = Joi.object({
  country_code: countryCode,
  mobile_number: phoneNumber.required(),
  otp: constant.PHONE_OTP ? otp.required() : Joi.any().strip(),
  password,
});

// "Delete account": the current password
const deleteAccountSchema = Joi.object({
  password,
});

// Ghost mode on / off
const ghostModeSchema = Joi.object({
  on: Joi.boolean().required(),
});

export default {
  ghostModeSchema,
  emailSendCodeSchema,
  emailVerifySchema,
  phoneSendCodeSchema,
  phoneVerifySchema,
  deleteAccountSchema,
};
