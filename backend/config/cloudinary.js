// Cloudinary: where resumes uploaded on the Resumes page are kept (CLOUDINARY_* in .env).
// The browser uploads the file straight to Cloudinary with a signature made here (the secret never leaves the server),
// then sends Cloudinary's answer to the backend, which checks it and saves the link.
// Files are "authenticated": their link doesn't open without a signature, so a resume is never public.
// Raw files (not images), so PDFs are delivered like any other document.
import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";
import constant from "./constant.js";

const { CLOUDINARY } = constant;
const OPTIONS = { resource_type: "raw", type: CLOUDINARY.DELIVERY_TYPE };

let configured = false;

// true when the three CLOUDINARY_* values are set (the SDK is set up the first time)
const isReady = () => {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
        return false;
    }
    if (!configured) {
        cloudinary.config({
            cloud_name: CLOUDINARY_CLOUD_NAME,
            api_key: CLOUDINARY_API_KEY,
            api_secret: CLOUDINARY_API_SECRET,
            secure: true,
        });
        configured = true;
    }
    return true;
};

// The folder of one job seeker's resumes: resumes/<user id>
const resumeFolder = (userId) => `${CLOUDINARY.RESUME_FOLDER}/${userId}`;

// What the browser sends to Cloudinary with the file. The server picks the folder and the file's name (public_id),
// so a job seeker can only upload into their own folder
const signedResumeUpload = (userId, fileType) => {
    const params = {
        folder: resumeFolder(userId),
        public_id: `${crypto.randomUUID()}.${fileType}`,
        timestamp: Math.round(Date.now() / 1000),
        type: CLOUDINARY.DELIVERY_TYPE,
    };
    return {
        upload_url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/raw/upload`,
        api_key: process.env.CLOUDINARY_API_KEY,
        signature: cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET),
        ...params,
    };
};

// Did this answer really come from Cloudinary? (its signature = SHA-1 of public_id + version + our secret)
const isGenuineUpload = (publicId, version, signature) =>
    cloudinary.utils.verify_api_response_signature(publicId, version, signature);

// Does the file belong in this job seeker's folder? ("resumes/6/<uuid>.pdf")
const isInResumeFolder = (userId, publicId) => publicId.startsWith(`${resumeFolder(userId)}/`);

// The saved link of a file (it doesn't open by itself: authenticated)
const fileUrl = (publicId, version) => cloudinary.url(publicId, { ...OPTIONS, version, secure: true, urlAnalytics: false });

// A link to the file that works for CLOUDINARY.LINK_SECONDS only (Open on the Resumes page, and reading it here).
// attachment false: the browser shows a PDF instead of saving it
const tempLink = (publicId) => cloudinary.utils.private_download_url(publicId, "", {
    ...OPTIONS,
    attachment: false,
    expires_at: Math.round(Date.now() / 1000) + CLOUDINARY.LINK_SECONDS,
});

// The file's bytes
const readFile = async (publicId) => {
    const response = await fetch(tempLink(publicId));
    if (!response.ok) {
        throw new Error(`Cloudinary download failed (HTTP ${response.status})`);
    }
    return Buffer.from(await response.arrayBuffer());
};

// Uploads a file from this server into a folder (private, authenticated). Returns { public_id, version }.
// fileType null = no extension (encrypted documents: Cloudinary refuses .bin)
const uploadPrivateBytes = (folder, bytes, fileType) => new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
        { ...OPTIONS, folder, public_id: fileType ? `${crypto.randomUUID()}.${fileType}` : crypto.randomUUID() },
        (error, result) => (error ? reject(error) : resolve({ public_id: result.public_id, version: result.version })),
    );
    stream.end(bytes);
});

// A resume copied from verification → resumes/<user id>
const uploadResumeBytes = (userId, bytes, fileType) => uploadPrivateBytes(resumeFolder(userId), bytes, fileType);

// Removes one file (a deleted resume, or an upload that was refused). A missing file is fine
const removeFile = async (publicId) => {
    try {
        await cloudinary.uploader.destroy(publicId, { ...OPTIONS, invalidate: true });
    } catch (error) {
        console.error("cloudinary: file not removed:", error.message || error);
    }
};

// Removes every resume of a job seeker (account deleted)
const removeUserFiles = async (userId) => {
    if (!isReady()) {
        return;
    }
    try {
        await cloudinary.api.delete_resources_by_prefix(`${resumeFolder(userId)}/`, OPTIONS);
        // files on the card (proof, case studies): profiles/<user id>
        await cloudinary.api.delete_resources_by_prefix(`${constant.PROFILE_FILES.CLOUDINARY_FOLDER}/${userId}/`, OPTIONS);
        // verification documents: verification/<user id>
        await cloudinary.api.delete_resources_by_prefix(`${CLOUDINARY.VERIFICATION_FOLDER}/${userId}/`, OPTIONS);
    } catch (error) {
        console.error("cloudinary: files of a deleted account not removed:", error.message || error);
    }
};

export default {
    isReady, signedResumeUpload, isGenuineUpload, isInResumeFolder, fileUrl, tempLink, readFile, uploadResumeBytes,
    uploadPrivateBytes, removeFile, removeUserFiles,
};
