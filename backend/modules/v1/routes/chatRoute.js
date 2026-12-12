import express from "express";
import chatController from "../controllers/chatController.js";
import middleware from "../../../middleware/middleware.js";
import schemas from "../validation_rules/chatValidation.js";
import { chatFileUpload } from "../../../config/documentUpload.js";
import constant from "../../../config/constant.js";

const { messagesSchema, sendMessageSchema, markReadSchema } = schemas;
const { RATE_LIMITS, ROLES } = constant;

const chatRoutes = express.Router();

const anyRole = middleware.allowedRoles(ROLES.CANDIDATE, ROLES.EMPLOYER);
const chatLimit = middleware.rateLimiter(RATE_LIMITS.CHAT.max, RATE_LIMITS.CHAT.minutes);
const uploadLimit = middleware.rateLimiter(RATE_LIMITS.UPLOAD.max, RATE_LIMITS.UPLOAD.minutes);

// One thread per match (:id = the match id). Only its two sides can read or write it
chatRoutes.get("/", chatLimit, anyRole, chatController.listChats);
// Real time: a short ticket to open the WebSocket (config/realtime.js)
chatRoutes.post("/realtime-ticket", chatLimit, anyRole, chatController.realtimeTicket);
chatRoutes.get("/:id/messages", chatLimit, anyRole, middleware.validateJoi(messagesSchema), chatController.listMessages);
chatRoutes.post("/:id/messages", chatLimit, anyRole, middleware.validateJoi(sendMessageSchema), chatController.sendMessage);
chatRoutes.post("/:id/files", uploadLimit, anyRole, chatFileUpload, chatController.sendFile);
chatRoutes.get("/:id/messages/:messageId/file", chatLimit, anyRole, chatController.openFile);
chatRoutes.post("/:id/read", chatLimit, anyRole, middleware.validateJoi(markReadSchema), chatController.markRead);

export default chatRoutes;
