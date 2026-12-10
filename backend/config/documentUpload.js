import multer from "multer";
import constant from "./constant.js";

// Verification documents for one step (route path has :step, e.g. /documents/employment).
// Files are held in memory, never written as they arrive: onboardingModule checks each file's real type and
// saves it encrypted. Each step has its own limits (constant.UPLOAD_STEPS): files above the size or count are
// refused by multer (handled in server.js). Form field name: "files"
const uploaders = {};
for (const [step, rule] of Object.entries(constant.UPLOAD_STEPS)) {
    uploaders[step] = multer({
        storage: multer.memoryStorage(),
        limits: { fileSize: rule.maxMB * 1024 * 1024, files: rule.maxFiles, fields: 10, fieldSize: 1024 },
    }).array("files", rule.maxFiles);
}

// An unknown step gets no files; the module answers "step not available"
const documentUpload = (req, res, next) => {
    const upload = uploaders[req.params.step];
    if (!upload) {
        return next();
    }
    return upload(req, res, next);
};

export default documentUpload;

// One file in a chat (form-data "file"), up to constant.CHAT.FILE_MB. chatModule checks its real type
export const chatFileUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: constant.CHAT.FILE_MB * 1024 * 1024, files: 1, fields: 5, fieldSize: 1024 },
}).single("file");

// Identity step: one Aadhaar card image (form-data "aadhaar_front"), up to constant.IDENTITY.MAX_MB, kept in memory
// only (passed on to Digio, never saved). onboardingModule checks its real type
export const identityUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: constant.IDENTITY.MAX_MB * 1024 * 1024, files: 1, fields: 5, fieldSize: 1024 },
}).single("aadhaar_front");
