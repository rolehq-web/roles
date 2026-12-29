// Builds a job seeker's profile card in the background (config/profileExtractor.js reads the documents).
// Started by Submit (onboardingModule.submitVerification) and by POST /profile/auto-build; the app polls
// GET /profile/me until candidate_profiles.build_status is done or failed.
//
// - The same documents are never read twice: docs_hash = SHA-256 of their sha256 values. Built (or found to hold
//   no resume) from them already → nothing to do. Only an unexpected error (docs_hash NULL) is tried again.
// - Only one build per user at a time: the row is claimed with one UPDATE (a build still "building" after
//   PROFILE_BUILD.STALE_MINUTES, e.g. the server restarted, may be claimed again).
// - A published card is never overwritten.
import crypto from "crypto";
import db from "./db.js";
import constant from "./constant.js";
import { buildFromDocuments } from "./profileExtractor.js";

const { PROFILE_BUILD, PROFILE_SOURCES, PROFILE_STATUS, BUILD_STATUS } = constant;

// The job seeker's documents that may hold a resume, most useful first (PROFILE_BUILD.DOC_STEPS order)
const loadResumeDocuments = async (userId) => {
    const result = await db.query(
        `SELECT d.id, d.stored_name, d.file_type, d.sha256, s.step_key
         FROM verification_documents d
         JOIN verification_steps s ON s.id = d.step_id AND s.is_deleted = 0
         WHERE d.user_id = $1 AND d.is_deleted = 0 AND s.step_key = ANY($2::text[])`,
        [userId, PROFILE_BUILD.DOC_STEPS],
    );
    const rank = (row) => PROFILE_BUILD.DOC_STEPS.indexOf(row.step_key);
    return result.rows.sort((a, b) => rank(a) - rank(b) || a.id - b.id).slice(0, PROFILE_BUILD.MAX_FILES);
};

// Which documents a card was built from (order doesn't matter)
const hashOfDocuments = (docs) => crypto.createHash("sha256")
    .update(docs.map((d) => d.sha256).sort().join(","))
    .digest("hex");

const finish = async (userId, fields) => {
    const sets = Object.keys(fields).map((key, i) => `${key} = $${i + 2}`).join(", ");
    await db.query(
        `UPDATE candidate_profiles SET ${sets} WHERE user_id = $1 AND is_deleted = 0 AND status = $${Object.keys(fields).length + 2}`,
        [userId, ...Object.values(fields), PROFILE_STATUS.DRAFT],
    );
};

const runBuild = async (userId, docs, docsHash, accountName) => {
    try {
        const result = docs.length > 0
            ? await buildFromDocuments(docs, accountName)
            : { errorKey: "rest_profile_no_readable_documents" };
        if (result.errorKey) {
            await finish(userId, { build_status: BUILD_STATUS.FAILED, build_error: result.errorKey, docs_hash: docsHash });
            return;
        }
        const p = result.profile;
        // Every entry here is exactly what the resume says (from_documents). `extracted` keeps the resume's version,
        // so a later save can tell which entries the job seeker changed or added by hand
        const fromDocuments = (list) => JSON.stringify(list.map((entry) => ({ ...entry, from_documents: true })));
        await finish(userId, {
            full_name: p.full_name,
            headline: p.headline,
            city: p.city,
            about: p.about,
            experience: fromDocuments(p.experience),
            education: fromDocuments(p.education),
            skills: JSON.stringify(p.skills),
            certifications: fromDocuments(p.certifications),
            projects: JSON.stringify(p.projects),
            extracted: JSON.stringify(p),
            source: PROFILE_SOURCES.AUTO,
            build_status: BUILD_STATUS.DONE,
            build_error: null,
            docs_hash: docsHash,
        });
    } catch (error) {
        console.error(`profileBuilder: build of user ${userId} failed:`, error.message);
        await finish(userId, { build_status: BUILD_STATUS.FAILED, build_error: "rest_profile_build_failed", docs_hash: null })
            .catch(() => {});
    }
};

// Starts a build unless one is running or the card is already built from these documents.
// Returns right away (the build runs in the background): { started: true|false }
export const startProfileBuild = async (userId) => {
    const account = await db.query("SELECT full_name FROM users WHERE id = $1 AND is_deleted = 0", [userId]);
    const docs = await loadResumeDocuments(userId);
    const docsHash = hashOfDocuments(docs);

    // Claim the build in one statement: a second request at the same moment gets no row back. IS NOT TRUE, because
    // build_status and docs_hash may be NULL: never built (the identity step made the row for the date of birth), or
    // an unexpected error that may be tried again
    const claim = await db.query(
        `INSERT INTO candidate_profiles (user_id, source, build_status, build_started_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (user_id) WHERE is_deleted = 0 DO UPDATE
             SET build_status = EXCLUDED.build_status, build_started_at = NOW(), build_error = NULL
             WHERE candidate_profiles.status = $4
               AND (candidate_profiles.build_status = $3
                    AND candidate_profiles.build_started_at > NOW() - make_interval(mins => $5)) IS NOT TRUE
               AND (candidate_profiles.build_status IN ($6, $8) AND candidate_profiles.docs_hash = $7) IS NOT TRUE
         RETURNING id`,
        [userId, PROFILE_SOURCES.AUTO, BUILD_STATUS.BUILDING, PROFILE_STATUS.DRAFT, PROFILE_BUILD.STALE_MINUTES,
            BUILD_STATUS.DONE, docsHash, BUILD_STATUS.FAILED],
    );
    if (claim.rows.length === 0) {
        return { started: false };
    }
    // Not awaited: the request (Submit / auto-build) answers at once
    void runBuild(userId, docs, docsHash, account.rows[0]?.full_name ?? "");
    return { started: true };
};

export default { startProfileBuild };
