import fs from "fs";
import path from "path";
import multer from "multer";
import constant from "./constant.js";

const { UPLOAD_DIR, ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } = constant;

// Create uploads/ if it doesn't exist yet
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Saves the file in uploads/ with a unique name, e.g. 1764150000000-123456789.jpg
const storage = multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
});

// JPG / PNG up to 2 MB. Anything else → "Invalid file" (handled in server.js).
// In a route: upload.single("profile_image") → the saved file name is req.file.filename
const upload = multer({
    storage,
    limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
    fileFilter: (req, file, cb) => {
        if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
            return cb(null, true);
        }
        const error = new Error("File type not allowed");
        error.code = "INVALID_FILE_TYPE";
        cb(error);
    },
});

export default upload;
