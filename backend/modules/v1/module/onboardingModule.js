import crypto from "crypto";
import dns from "dns";
import net from "net";
import db from "../../../config/db.js";
import common from "../../../config/common.js";
import constant from "../../../config/constant.js";
import otp from "../../../config/otp.js";
import mail from "../../../config/mail.js";
import surepass from "../../../config/surepass.js";
import middleware from "../../../middleware/middleware.js";
import { startProfileBuild } from "../../../config/profileBuilder.js";

const {
    ROLES, ONBOARDING_STEP, EDITABLE_STEPS, VERIFYING_STEPS, TYPE_CHANGE_STEPS, TYPE_STEPS, UPLOAD_STEPS, STEP_STATUS, BUSINESS_TYPES,
    FOUNDER_STAGE_LIMITS, FREE_MAIL_DOMAINS, OTP_PURPOSE, DB_ERROR, IDENTITY, CLIENT_ATTESTATION,
} = constant;

// Steps where the user may press Submit
const SUBMIT_STEPS = [ONBOARDING_STEP.CANDIDATE_VERIFICATION, ONBOARDING_STEP.COMPANY_VERIFICATION, ONBOARDING_STEP.LIMITED_ACCESS];

// ---------- Helpers: the user's flow ----------

// A step counts as done when the user did their part (submitted) or it is already verified
const isDone = (step) => Boolean(step) && step.status !== STEP_STATUS.REJECTED;

// The user's steps, in order. Job seekers: institution, then the picked type's steps.
// Recruiters: the picked type's steps. Before a type is picked only the first steps are known
const flowOf = (user) => {
    const isCandidate = user.role === ROLES.CANDIDATE;
    const type = isCandidate ? user.candidate_type : user.company_type;
    const first = isCandidate ? ["institution"] : [];
    return type ? [...first, ...TYPE_STEPS[type]] : first;
};

// A founder's stage = how many of the 4 stages are done in a row (each one unlocks more in the app)
const founderStage = (steps) => {
    let stage = 0;
    while (stage < TYPE_STEPS.founder.length && isDone(steps[TYPE_STEPS.founder[stage]])) {
        stage += 1;
    }
    return stage;
};

// The user's row. lock = true (inside a transaction): other requests of this user wait until this one finishes,
// so two requests at the same moment can't skip a step or submit twice
const loadUser = async (client, userId, lock = false) => {
    const result = await client.query(
        `SELECT id, role, full_name, email, onboarding_step, candidate_type, company_type, verification_completed_at,
                verification_status, verification_due_at, verification_decided_at, verification_failed_reason
         FROM users WHERE id = $1 AND is_deleted = 0 ${lock ? "FOR UPDATE" : ""}`,
        [userId],
    );
    return result.rows[0];
};

// The user's steps, by step_key: { institution: { id, status, … }, identity: … }
const loadSteps = async (client, userId) => {
    const result = await client.query(
        `SELECT id, step_key, status, doc_type, business_type, client_name, client_email, domain, work_email
         FROM verification_steps WHERE user_id = $1 AND is_deleted = 0`,
        [userId],
    );
    const steps = {};
    for (const row of result.rows) {
        steps[row.step_key] = row;
    }
    return steps;
};

// After Submit, a job seeker who has not published their card yet (build_profile) and whose documents are still
// being checked may replace the files of a resume step (PROFILE_BUILD.DOC_STEPS: what the card is built from), e.g.
// after seeing on "Build your profile" that the wrong file went in. Identity, institution and every other step stay
// locked, and nothing can change once the check is decided (verified / failed) or the card is published
const canReplaceAfterSubmit = (user, stepKey) => user.role === ROLES.CANDIDATE
    && user.onboarding_step === ONBOARDING_STEP.BUILD_PROFILE
    && user.verification_status === constant.VERIFICATION_STATUS.PENDING
    && constant.PROFILE_BUILD.DOC_STEPS.includes(stepKey)
    && flowOf(user).includes(stepKey);

// May the user do this step now? Returns null, or the language key of the reason why not.
// Steps go in order (flowOf): a step opens when the one before it is done. After Submit nothing can be changed
// (except a resume step's files, canReplaceAfterSubmit)
const checkStepAllowed = (user, steps, stepKey) => {
    if (!EDITABLE_STEPS.includes(user.onboarding_step) && !canReplaceAfterSubmit(user, stepKey)) {
        return "rest_verification_locked";
    }
    const flow = flowOf(user);
    const index = flow.indexOf(stepKey);
    if (index === -1) {
        return "rest_step_not_available";
    }
    if (index > 0 && !isDone(steps[flow[index - 1]])) {
        return "rest_step_locked";
    }
    return null;
};

// Which screen the app opens (after login, or when the user comes back after closing the app mid-verification).
// Worked out from what is saved, so it is always right: every step is saved the moment its API succeeds.
// is_steps: 1 = still on the verification screens, 0 = in the app.
// next_step: the screen (users.onboarding_step). current_step: the first step of the flow not done yet
// (e.g. "employment"), null on a pick-the-type screen, when every step is done (Submit) or after Submit
const resumePoint = (user, steps) => {
    const currentStep = EDITABLE_STEPS.includes(user.onboarding_step)
        ? flowOf(user).find((key) => !isDone(steps[key])) ?? null
        : null;
    return {
        is_steps: VERIFYING_STEPS.includes(user.onboarding_step) ? 1 : 0,
        next_step: user.onboarding_step,
        current_step: currentStep,
    };
};

// For signup / login: user = their row (role, onboarding_step, candidate_type, company_type)
export const loadResumePoint = async (user) => resumePoint(user, await loadSteps(db, user.id));

// For the job APIs: the limits of the stage a founder reached (constant.FOUNDER_STAGE_LIMITS), null before stage 1
export const loadFounderLimits = async (client, userId) => {
    const stage = founderStage(await loadSteps(client, userId));
    return stage > 0 ? FOUNDER_STAGE_LIMITS[stage - 1] : null;
};

// Everything the app needs to draw the verification screens and to continue where the user left off
const buildStatus = async (userId) => {
    // The three reads don't depend on each other: run them at the same time (each takes its own pool connection)
    const [user, steps, docs] = await Promise.all([
        loadUser(db, userId),
        loadSteps(db, userId),
        db.query(
            `SELECT id, step_id, original_name, file_type, size_bytes, created_at
             FROM verification_documents WHERE user_id = $1 AND is_deleted = 0 ORDER BY id`,
            [userId],
        ),
    ]);

    const stepView = (key) => {
        const step = steps[key];
        return {
            key,
            status: step ? step.status : "not_started",
            done: isDone(step),
            locked: checkStepAllowed(user, steps, key) === "rest_step_locked",
            // After Submit: this step's files may still be replaced (a resume step, before the card is published)
            replaceable: canReplaceAfterSubmit(user, key),
            doc_type: step?.doc_type ?? null,
            business_type: step?.business_type ?? null,
            client_name: step?.client_name ?? null,
            client_email: step?.client_email ?? null,
            domain: step?.domain ?? null,
            work_email: step?.work_email ?? null,
            files: step
                ? docs.rows.filter((d) => d.step_id === step.id).map((d) => ({
                    id: d.id,
                    name: d.original_name,
                    file_type: d.file_type,
                    size_bytes: d.size_bytes,
                    uploaded_at: d.created_at,
                }))
                : [],
        };
    };

    const flow = flowOf(user);
    const typePicked = Boolean(user.candidate_type || user.company_type);
    let founder = null;
    if (user.company_type === "founder") {
        const stage = founderStage(steps);
        founder = {
            stage,
            limits: stage > 0 ? FOUNDER_STAGE_LIMITS[stage - 1] : null,
            can_enter_app: stage > 0 && [ONBOARDING_STEP.COMPANY_VERIFICATION, ONBOARDING_STEP.LIMITED_ACCESS].includes(user.onboarding_step),
        };
    }

    return {
        ...resumePoint(user, steps),
        role: user.role,
        onboarding_step: user.onboarding_step,
        candidate_type: user.candidate_type,
        company_type: user.company_type,
        steps: flow.map(stepView),
        can_submit: SUBMIT_STEPS.includes(user.onboarding_step) && typePicked && flow.every((key) => isDone(steps[key])),
        founder,
        verification_completed_at: user.verification_completed_at,
        // The check after Submit: null before Submit; pending (until due_at, the app shows a banner), verified, failed
        verification: {
            status: user.verification_status,
            due_at: user.verification_due_at,
            decided_at: user.verification_decided_at,
            failed_reason: user.verification_status === constant.VERIFICATION_STATUS.FAILED ? user.verification_failed_reason : null,
        },
    };
};

// Runs work(client, user, steps) in a transaction with the user's row locked.
// work returns a language key to refuse (everything is rolled back), or nothing to save
const inUserTransaction = async (userId, work) => {
    const client = await db.connect();
    try {
        await client.query("BEGIN");
        const user = await loadUser(client, userId, true);
        const steps = await loadSteps(client, userId);
        const errorKey = await work(client, user, steps);
        await client.query(errorKey ? "ROLLBACK" : "COMMIT");
        return errorKey || null;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

// Saves a step's row (or updates it when the user does the step again). Returns its id
const saveStep = async (client, userId, stepKey, fields) => {
    const result = await client.query(
        `INSERT INTO verification_steps (user_id, step_key, status, doc_type, business_type, client_name, client_email,
             domain, work_email, provider)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (user_id, step_key) WHERE is_deleted = 0
         DO UPDATE SET status = EXCLUDED.status, doc_type = EXCLUDED.doc_type, business_type = EXCLUDED.business_type,
                       client_name = EXCLUDED.client_name, client_email = EXCLUDED.client_email,
                       domain = EXCLUDED.domain, work_email = EXCLUDED.work_email, provider = EXCLUDED.provider
         RETURNING id`,
        [userId, stepKey, fields.status || STEP_STATUS.SUBMITTED, fields.doc_type || null, fields.business_type || null,
            fields.client_name || null, fields.client_email || null, fields.domain || null, fields.work_email || null,
            fields.provider || null],
    );
    return result.rows[0].id;
};

// ---------- Identity: the DigiLocker session a user started (nothing is stored for it) ----------
// session = "<user id>.<expiry in seconds>.<Surepass client_id>.<signature>". Signed for this user, so nobody can
// verify themselves with the DigiLocker session of another account
const identitySignature = (userId, expires, clientId) => crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`identity:${userId}:${expires}:${clientId}`)
    .digest("base64url");

const identitySession = (userId, clientId) => {
    const expires = Math.floor(Date.now() / 1000) + IDENTITY.SESSION_MINUTES * 60;
    return `${userId}.${expires}.${clientId}.${identitySignature(userId, expires, clientId)}`;
};

// The Surepass client_id of this user's session, or null when it is wrong, expired or of another user
const readIdentitySession = (session, userId) => {
    const [owner, expires, clientId, signature] = String(session).split(".");
    if (owner !== String(userId) || !(Number(expires) > Date.now() / 1000)) {
        return null;
    }
    const expected = Buffer.from(identitySignature(owner, expires, clientId));
    const given = Buffer.from(String(signature || ""));
    return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? clientId : null;
};

// Where DigiLocker sends the user back: the app's own page. Surepass takes https addresses only and its firewall refuses
// localhost (403), so for local testing SUREPASS_RETURN_URL names another https page; then open
// http://localhost:3000/onboarding/identity by hand to finish
const identityReturnUrl = () => process.env.SUREPASS_RETURN_URL
    || constant.ADMIN_PANEL_URL.replace(/\/+$/, "") + IDENTITY.RETURN_PATH;

// Marks the identity step verified and puts a job seeker's date of birth on their profile card (recruiters have none).
// The card's row usually doesn't exist yet: this makes the empty draft Submit would make anyway, and the build or the
// job seeker fills it later. Returns null, or the language key of why it isn't allowed
const verifyIdentityStep = (userId, provider, birthDate = null) => inUserTransaction(userId, async (client, user, steps) => {
    const notAllowed = checkStepAllowed(user, steps, "identity");
    if (notAllowed) {
        return notAllowed;
    }
    await saveStep(client, userId, "identity", { status: STEP_STATUS.VERIFIED, provider });
    if (birthDate && user.role === ROLES.CANDIDATE) {
        await client.query(
            `INSERT INTO candidate_profiles (user_id, date_of_birth) VALUES ($1, $2)
             ON CONFLICT (user_id) WHERE is_deleted = 0 DO UPDATE SET date_of_birth = EXCLUDED.date_of_birth`,
            [userId, birthDate],
        );
    }
});

// ---------- Client attestation: the client answers from a signed link (nothing is stored for the link) ----------
// token = "<user id>.<expiry in seconds>.<signature>". The signature covers the client's email, so a link stops
// working when the freelancer names another client
const attestationSignature = (userId, expires, clientEmail) => crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`client_attestation:${userId}:${expires}:${clientEmail}`)
    .digest("base64url");

const attestationToken = (userId, clientEmail) => {
    const expires = Math.floor(Date.now() / 1000) + CLIENT_ATTESTATION.LINK_DAYS * 24 * 60 * 60;
    return `${userId}.${expires}.${attestationSignature(userId, expires, clientEmail)}`;
};

// The step a link is for, or null when the link is wrong, expired, or for a client the freelancer replaced
const loadAttestationStep = async (token) => {
    const [idText, expiresText, signature] = String(token).split(".");
    const userId = Number(idText);
    const expires = Number(expiresText);
    if (!Number.isSafeInteger(userId) || userId <= 0 || !Number.isSafeInteger(expires) || !signature) {
        return null;
    }
    if (expires < Date.now() / 1000) {
        return null;
    }
    const result = await db.query(
        `SELECT s.id, s.status, s.client_name, s.client_email, u.full_name
         FROM verification_steps s JOIN users u ON u.id = s.user_id AND u.is_deleted = 0
         WHERE s.user_id = $1 AND s.step_key = 'client_attestation' AND s.is_deleted = 0`,
        [userId],
    );
    const step = result.rows[0];
    if (!step) {
        return null;
    }
    const given = Buffer.from(signature);
    const expected = Buffer.from(attestationSignature(userId, expires, step.client_email));
    return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? step : null;
};

// What the client's page shows (never the freelancer's contact details)
const attestationView = (step) => ({
    freelancer: step.full_name,
    client_name: step.client_name,
    status: step.status,
    answered: step.status !== STEP_STATUS.SUBMITTED,
});

// Removes steps (soft delete) with their documents. Returns the stored file names to delete after the commit
const dropSteps = async (client, stepIds) => {
    if (stepIds.length === 0) {
        return [];
    }
    await client.query("UPDATE verification_steps SET is_deleted = 1 WHERE id = ANY($1::bigint[])", [stepIds]);
    const docs = await client.query(
        "UPDATE verification_documents SET is_deleted = 1 WHERE step_id = ANY($1::bigint[]) AND is_deleted = 0 RETURNING stored_name",
        [stepIds],
    );
    return docs.rows.map((row) => row.stored_name);
};

// Files: common.fileTypeOf / cleanFileName / saveEncryptedFile / removeFiles (shared with the Resumes APIs)

// ---------- Helpers: company domain and work email ----------

// Private, local and reserved addresses: a company domain pointing only at these is not a live public site
const NON_PUBLIC = new net.BlockList();
for (const [address, prefix] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
    ["172.16.0.0", 12], ["192.168.0.0", 16], ["224.0.0.0", 3]]) {
    NON_PUBLIC.addSubnet(address, prefix, "ipv4");
}
for (const [address, prefix] of [["::", 127], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]]) {
    NON_PUBLIC.addSubnet(address, prefix, "ipv6");
}

// "Domain live": the domain's DNS records point at a public address. Only DNS is asked (the system's resolver,
// given up after DOMAIN_CHECK_TIMEOUT_MS): the server never opens a connection to a domain the user typed,
// which could be used to reach internal servers
const isDomainLive = async (domain) => {
    const timeout = new Promise((resolve) => setTimeout(() => resolve([]), constant.DOMAIN_CHECK_TIMEOUT_MS).unref());
    const lookup = dns.promises.lookup(domain, { all: true }).catch(() => []);
    const addresses = await Promise.race([lookup, timeout]);
    return addresses.some(({ address, family }) => !NON_PUBLIC.check(address, family === 6 ? "ipv6" : "ipv4"));
};

// The work email must be on the verified company domain (or a subdomain of it) and not used by another account.
// Returns null or the language key of the reason why not
const checkWorkEmail = async (userId, steps, work_email) => {
    const domain = steps.domain.domain;
    const emailDomain = work_email.split("@")[1];
    if (emailDomain !== domain && !emailDomain.endsWith(`.${domain}`)) {
        return "rest_work_email_domain";
    }
    const used = await db.query(
        "SELECT 1 FROM verification_steps WHERE work_email = $1 AND user_id <> $2 AND is_deleted = 0",
        [work_email, userId],
    );
    return used.rows.length > 0 ? "rest_work_email_used" : null;
};

// ---------- APIs ----------

const onboardingModule = {
    // Where the user is and what they have done: the app calls this after login to open the right screen
    async getStatus(request, res) {
        try {
            return middleware.sendSuccess(res, "rest_keywords_success", await buildStatus(request.loginUser.id));
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.getStatus", error);
        }
    },

    // Uploads the files of one step: job seekers institution, employment, resume_docs, case_studies, resume;
    // recruiters company_registration. Doing a step again replaces its files. Each file must be a real file of an
    // allowed type, within the size, and not already used (twice in this request, or for another step)
    async uploadDocuments(request, res) {
        const userId = request.loginUser.id;
        const stepKey = request.params.step;
        const files = request.files || [];
        const writtenFiles = []; // saved by this request: removed again if anything fails
        let replacedFiles = [];
        let rebuildCard = false; // a resume replaced after Submit: build the draft card again from the new file

        try {
            const rule = UPLOAD_STEPS[stepKey];
            if (!rule) {
                return middleware.sendError(res, "rest_step_not_available");
            }
            if (files.length === 0) {
                return middleware.sendError(res, "rest_file_required");
            }
            const { doc_type, business_type } = request.body;
            if (stepKey === "institution" && !doc_type) {
                return middleware.sendError(res, "rest_doc_type_required");
            }

            // Check every file before saving any
            const checked = [];
            for (const file of files) {
                const name = common.cleanFileName(file.originalname);
                const file_type = common.fileTypeOf(file);
                if (!file_type || !rule.types.includes(file_type)) {
                    return middleware.sendError(res, "rest_file_type_not_allowed", { file: name, allowed_types: rule.types });
                }
                const sha256 = crypto.createHash("sha256").update(file.buffer).digest("hex");
                if (checked.some((c) => c.sha256 === sha256)) {
                    return middleware.sendError(res, "rest_file_duplicate", { file: name });
                }
                checked.push({ file, name, file_type, sha256 });
            }

            const errorKey = await inUserTransaction(userId, async (client, user, steps) => {
                const notAllowed = checkStepAllowed(user, steps, stepKey);
                if (notAllowed) {
                    return notAllowed;
                }

                // Company registration: a registered company picks its type of business, which sets how many
                // documents it uploads (OPC 1, Pvt Ltd / LLP 2). A founder uploads 1
                let savedBusinessType = null;
                if (stepKey === "company_registration") {
                    const isFounder = user.company_type === "founder";
                    if (!isFounder && !business_type) {
                        return "rest_business_type_required";
                    }
                    const required = isFounder ? 1 : BUSINESS_TYPES[business_type];
                    if (checked.length !== required) {
                        return "rest_company_documents_count";
                    }
                    savedBusinessType = isFounder ? null : business_type;
                }

                // "Not used for another step": the same file may not be the proof for two steps
                const usedElsewhere = await client.query(
                    `SELECT 1 FROM verification_documents d
                     JOIN verification_steps s ON s.id = d.step_id
                     WHERE d.user_id = $1 AND d.is_deleted = 0 AND s.step_key <> $2 AND d.sha256 = ANY($3::text[])`,
                    [userId, stepKey, checked.map((c) => c.sha256)],
                );
                if (usedElsewhere.rows.length > 0) {
                    return "rest_file_used_for_other_step";
                }

                const stepId = await saveStep(client, userId, stepKey, {
                    doc_type: stepKey === "institution" ? doc_type : null,
                    business_type: savedBusinessType,
                });

                // Doing the step again: its old files are replaced (removed from disk after the commit)
                const old = await client.query(
                    "UPDATE verification_documents SET is_deleted = 1 WHERE step_id = $1 AND is_deleted = 0 RETURNING stored_name",
                    [stepId],
                );
                replacedFiles = old.rows.map((row) => row.stored_name);

                for (const c of checked) {
                    const stored_name = await common.saveDocument(userId, c.file.buffer);
                    writtenFiles.push(stored_name);
                    await client.query(
                        `INSERT INTO verification_documents (user_id, step_id, original_name, stored_name, file_type, size_bytes, sha256)
                         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                        [userId, stepId, c.name, stored_name, c.file_type, c.file.size, c.sha256],
                    );
                }

                // A job seeker's first institution upload: the next screen is "Pick your type"
                if (stepKey === "institution" && user.onboarding_step === ONBOARDING_STEP.INSTITUTION) {
                    await client.query("UPDATE users SET onboarding_step = $2 WHERE id = $1", [userId, ONBOARDING_STEP.CANDIDATE_TYPE]);
                }
                rebuildCard = user.onboarding_step === ONBOARDING_STEP.BUILD_PROFILE;
            });

            if (errorKey) {
                await common.removeFiles(writtenFiles);
                return middleware.sendError(res, errorKey);
            }
            await common.removeFiles(replacedFiles);
            if (rebuildCard) {
                // Not awaited, like Submit: the draft is rebuilt in the background (a published card is never touched)
                startProfileBuild(userId).catch((error) => console.error("onboardingModule.uploadDocuments: rebuild failed:", error.message));
            }
            return middleware.sendSuccess(res, "rest_documents_uploaded", await buildStatus(userId));
        } catch (error) {
            await common.removeFiles(writtenFiles);
            // The same file sent in two requests at the same moment: the unique index stops the second one
            if (error.code === DB_ERROR.UNIQUE_VIOLATION && error.constraint === "uq_verification_documents_file") {
                return middleware.sendError(res, "rest_file_used_for_other_step");
            }
            return middleware.sendServerError(res, "onboardingModule.uploadDocuments", error);
        }
    },

    // "Pick your type": job seekers full-time / freelancer / intern (candidate_type), recruiters registered company /
    // founder (company_type). Can be changed until Submit (a founder who entered the app can't). Changing it removes
    // the steps of the old type with their files; institution and identity stay
    async selectType(request, res) {
        const userId = request.loginUser.id;
        const isCandidate = request.loginUser.role === ROLES.CANDIDATE;
        const type = isCandidate ? request.body.candidate_type : request.body.company_type;
        const typeColumn = isCandidate ? "candidate_type" : "company_type";
        let removedFiles = [];

        try {
            const errorKey = await inUserTransaction(userId, async (client, user, steps) => {
                // A job seeker picks the type only after the institution document
                if (isCandidate && !isDone(steps.institution)) {
                    return "rest_step_not_available";
                }
                if (!TYPE_CHANGE_STEPS.includes(user.onboarding_step)) {
                    return "rest_verification_locked";
                }

                if (user[typeColumn] && user[typeColumn] !== type) {
                    const dropIds = Object.values(steps)
                        .filter((step) => !["institution", "identity"].includes(step.step_key))
                        .map((step) => step.id);
                    removedFiles = await dropSteps(client, dropIds);
                }

                const nextStep = isCandidate ? ONBOARDING_STEP.CANDIDATE_VERIFICATION : ONBOARDING_STEP.COMPANY_VERIFICATION;
                await client.query(`UPDATE users SET ${typeColumn} = $2, onboarding_step = $3 WHERE id = $1`, [userId, type, nextStep]);
            });

            if (errorKey) {
                return middleware.sendError(res, errorKey);
            }
            await common.removeFiles(removedFiles);
            return middleware.sendSuccess(res, "rest_onboarding_saved", await buildStatus(userId));
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.selectType", error);
        }
    },

    // "Identity verification", job seekers and recruiters: starts a DigiLocker session at Surepass (config/surepass.js).
    // Answers { url, session, expires_in_seconds }: the app keeps session, sends the user to url (DigiLocker), and
    // calls completeIdentity with session when they come back to IDENTITY.RETURN_PATH. Nothing is stored for it.
    // Already verified → { url: null, status }. Without SUREPASS_API_TOKEN the step passes at once in development
    // (provider "dev_stub", also { url: null, status }) and is refused in production
    async startIdentity(request, res) {
        const userId = request.loginUser.id;
        try {
            const [user, steps] = await Promise.all([loadUser(db, userId), loadSteps(db, userId)]);
            const notAllowed = checkStepAllowed(user, steps, "identity");
            if (notAllowed) {
                return middleware.sendError(res, notAllowed);
            }
            if (steps.identity?.status === STEP_STATUS.VERIFIED) {
                return middleware.sendSuccess(res, "rest_identity_verified", { url: null, status: await buildStatus(userId) });
            }

            if (!surepass.isReady()) {
                if (process.env.NODE_ENV === "production") {
                    return middleware.sendError(res, "rest_identity_unavailable");
                }
                const errorKey = await verifyIdentityStep(userId, "dev_stub");
                if (errorKey) {
                    return middleware.sendError(res, errorKey);
                }
                return middleware.sendSuccess(res, "rest_identity_verified", { url: null, status: await buildStatus(userId) });
            }

            const started = await surepass.startDigilocker(identityReturnUrl());
            if (started.errorKey) {
                return middleware.sendError(res, started.errorKey);
            }
            return middleware.sendSuccess(res, "rest_identity_started", {
                url: started.url,
                session: identitySession(userId, started.clientId),
                expires_in_seconds: IDENTITY.LINK_MINUTES * 60,
            });
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.startIdentity", error);
        }
    },

    // The user is back from DigiLocker: asks Surepass whether they really shared their Aadhaar (the return address alone
    // proves nothing) and verifies the step (provider "digilocker"). Answers the same data as /status.
    // Only a job seeker's date of birth is kept from the Aadhaar (candidate_profiles.date_of_birth). The account's own
    // name is not compared. There is no face match
    async completeIdentity(request, res) {
        const userId = request.loginUser.id;
        try {
            const clientId = readIdentitySession(request.body.session, userId);
            if (!clientId) {
                return middleware.sendError(res, "rest_identity_session_expired");
            }

            const [user, steps] = await Promise.all([loadUser(db, userId), loadSteps(db, userId)]);
            // Called again (a reload of the return page): Surepass gives the Aadhaar of a session only once
            if (steps.identity?.status === STEP_STATUS.VERIFIED) {
                return middleware.sendSuccess(res, "rest_identity_verified", await buildStatus(userId));
            }
            const notAllowed = checkStepAllowed(user, steps, "identity");
            if (notAllowed) {
                return middleware.sendError(res, notAllowed);
            }

            // Outside the transaction: Surepass may take seconds, the user's row is not kept locked meanwhile
            const result = await surepass.checkDigilocker(clientId);
            if (result.errorKey) {
                // Two calls at the same moment: the other one may have collected the Aadhaar and verified the step
                const now = await loadSteps(db, userId);
                if (now.identity?.status === STEP_STATUS.VERIFIED) {
                    return middleware.sendSuccess(res, "rest_identity_verified", await buildStatus(userId));
                }
                return middleware.sendError(res, result.errorKey);
            }

            const errorKey = await verifyIdentityStep(userId, IDENTITY.PROVIDER, result.birthDate);
            if (errorKey) {
                return middleware.sendError(res, errorKey);
            }
            return middleware.sendSuccess(res, "rest_identity_verified", await buildStatus(userId));
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.completeIdentity", error);
        }
    },

    // Freelancer "Client attestation": saved as submitted (the user can go on), and the client is emailed a link to
    // answer yes / no (answerClientAttestation). Saving it again (another client) emails the new client; the old link
    // stops working. Limited per account (CLIENT_ATTESTATION.PER_ACCOUNT) in the route, as each save sends an email
    async saveClientAttestation(request, res) {
        const userId = request.loginUser.id;
        const { client_name, client_email } = request.body;
        try {
            let freelancer = "";
            const errorKey = await inUserTransaction(userId, async (client, user, steps) => {
                const notAllowed = checkStepAllowed(user, steps, "client_attestation");
                if (notAllowed) {
                    return notAllowed;
                }
                // The user can't vouch for themselves
                if (client_email === user.email) {
                    return "rest_client_email_own";
                }
                await saveStep(client, userId, "client_attestation", { client_name, client_email });
                freelancer = user.full_name;
            });

            if (errorKey) {
                return middleware.sendError(res, errorKey);
            }
            mail.sendEmailLater({
                to: client_email,
                template: "client_attestation",
                data: { clientName: client_name, freelancer, token: attestationToken(userId, client_email) },
            });
            return middleware.sendSuccess(res, "rest_onboarding_saved", await buildStatus(userId));
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.saveClientAttestation", error);
        }
    },

    // The client's page (public, opened from the email): who named them, and whether they answered already
    async getClientAttestation(request, res) {
        try {
            const step = await loadAttestationStep(request.body.token);
            if (!step) {
                return middleware.sendError(res, "rest_attestation_link_invalid");
            }
            return middleware.sendSuccess(res, "rest_keywords_success", attestationView(step));
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.getClientAttestation", error);
        }
    },

    // The client answers (public): yes → the step is verified, no → rejected (the freelancer names another client
    // before Submit; after Submit the team sees it in the document check). One answer per link
    async answerClientAttestation(request, res) {
        const { token, answer } = request.body;
        try {
            const step = await loadAttestationStep(token);
            if (!step) {
                return middleware.sendError(res, "rest_attestation_link_invalid");
            }
            const status = answer === "yes" ? STEP_STATUS.VERIFIED : STEP_STATUS.REJECTED;
            // Only a waiting step, and only for the client this link was sent to
            const result = await db.query(
                `UPDATE verification_steps SET status = $2
                 WHERE id = $1 AND status = $3 AND client_email = $4 AND is_deleted = 0 RETURNING status`,
                [step.id, status, STEP_STATUS.SUBMITTED, step.client_email],
            );
            if (!result.rows[0]) {
                return middleware.sendError(res, "rest_attestation_answered", attestationView(step));
            }
            return middleware.sendSuccess(
                res,
                answer === "yes" ? "rest_attestation_confirmed" : "rest_attestation_declined",
                attestationView({ ...step, status }),
            );
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.answerClientAttestation", error);
        }
    },

    // Founder stage 3 "Domain live": the company domain must have DNS records pointing at a public address and must
    // not be a free mail service. Changing the domain removes a work email confirmed on the old one
    async verifyDomain(request, res) {
        const userId = request.loginUser.id;
        const domain = request.body.domain.replace(/^www\./, "");
        try {
            if (FREE_MAIL_DOMAINS.includes(domain)) {
                return middleware.sendError(res, "rest_domain_free_mail");
            }
            // Checked before the slow DNS lookup, and again inside the transaction
            const before = checkStepAllowed(await loadUser(db, userId), await loadSteps(db, userId), "domain");
            if (before) {
                return middleware.sendError(res, before);
            }
            if (!(await isDomainLive(domain))) {
                return middleware.sendError(res, "rest_domain_not_live");
            }

            const errorKey = await inUserTransaction(userId, async (client, user, steps) => {
                const notAllowed = checkStepAllowed(user, steps, "domain");
                if (notAllowed) {
                    return notAllowed;
                }
                const workEmail = steps.work_email?.work_email;
                if (workEmail && !workEmail.endsWith(`@${domain}`) && !workEmail.endsWith(`.${domain}`)) {
                    await dropSteps(client, [steps.work_email.id]);
                }
                await saveStep(client, userId, "domain", { status: STEP_STATUS.VERIFIED, domain });
            });

            if (errorKey) {
                return middleware.sendError(res, errorKey);
            }
            return middleware.sendSuccess(res, "rest_domain_verified", await buildStatus(userId));
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.verifyDomain", error);
        }
    },

    // Founder stage 4 "Work email", part 1: sends a 6-digit code to a mailbox on the company domain
    // (same limits as the SMS code: config/otp.js)
    async sendWorkEmailCode(request, res) {
        const userId = request.loginUser.id;
        const { work_email } = request.body;
        try {
            const user = await loadUser(db, userId);
            const steps = await loadSteps(db, userId);
            const notAllowed = checkStepAllowed(user, steps, "work_email") || (await checkWorkEmail(userId, steps, work_email));
            if (notAllowed) {
                return middleware.sendError(res, notAllowed);
            }

            const created = await otp.create({
                target_hash: common.hashTarget(work_email),
                purpose: OTP_PURPOSE.WORK_EMAIL,
                user_id: userId,
                ip: request.ip,
            });
            if (created.errorKey) {
                return middleware.sendError(res, created.errorKey, created.data);
            }

            try {
                await mail.sendEmail({ to: work_email, template: "otp", data: { code: created.code, purpose: "work_email", name: user.full_name } });
            } catch (error) {
                await otp.remove(created.otpId);
                console.error("Work email code not sent:", error.message);
                return middleware.sendError(res, "rest_mail_failed");
            }

            return middleware.sendSuccess(res, "rest_email_code_sent", otp.sentData(created));
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.sendWorkEmailCode", error);
        }
    },

    // Founder stage 4 "Work email", part 2: the code from the email confirms the mailbox
    async verifyWorkEmail(request, res) {
        const userId = request.loginUser.id;
        const { work_email } = request.body;
        try {
            const before = checkStepAllowed(await loadUser(db, userId), await loadSteps(db, userId), "work_email");
            if (before) {
                return middleware.sendError(res, before);
            }

            const otpCheck = await otp.check({
                target_hash: common.hashTarget(work_email),
                purpose: OTP_PURPOSE.WORK_EMAIL,
                code: request.body.otp,
                user_id: userId,
            });
            if (otpCheck.errorKey) {
                return middleware.sendError(res, otpCheck.errorKey);
            }

            const errorKey = await inUserTransaction(userId, async (client, user, steps) => {
                const notAllowed = checkStepAllowed(user, steps, "work_email") || (await checkWorkEmail(userId, steps, work_email));
                if (notAllowed) {
                    return notAllowed;
                }
                if (!(await otp.markUsed(otpCheck.otpId, client))) {
                    return "rest_invalid_otp";
                }
                await saveStep(client, userId, "work_email", { status: STEP_STATUS.VERIFIED, work_email });
            });

            if (errorKey) {
                return middleware.sendError(res, errorKey);
            }
            return middleware.sendSuccess(res, "rest_work_email_verified", await buildStatus(userId));
        } catch (error) {
            // Two accounts confirming the same work email at the same moment: the unique index stops the second
            if (error.code === DB_ERROR.UNIQUE_VIOLATION && error.constraint === "uq_verification_steps_work_email") {
                return middleware.sendError(res, "rest_work_email_used");
            }
            return middleware.sendServerError(res, "onboardingModule.verifyWorkEmail", error);
        }
    },

    // Founder: "Enter the app with Stage n limits" after any finished stage. The founder can keep verifying from the
    // app; the limits of the stage reached are in /status (founder.limits)
    async enterApp(request, res) {
        const userId = request.loginUser.id;
        try {
            const errorKey = await inUserTransaction(userId, async (client, user, steps) => {
                if (user.company_type !== "founder") {
                    return "rest_step_not_available";
                }
                if (![ONBOARDING_STEP.COMPANY_VERIFICATION, ONBOARDING_STEP.LIMITED_ACCESS].includes(user.onboarding_step)) {
                    return "rest_verification_locked";
                }
                if (founderStage(steps) === 0) {
                    return "rest_stage_required";
                }
                await client.query("UPDATE users SET onboarding_step = $2 WHERE id = $1", [userId, ONBOARDING_STEP.LIMITED_ACCESS]);
            });

            if (errorKey) {
                return middleware.sendError(res, errorKey);
            }
            return middleware.sendSuccess(res, "rest_entered_app", await buildStatus(userId));
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.enterApp", error);
        }
    },

    // "Submit": every step of the picked type must be done.
    // There is no admin review or waitlist: the user goes straight into the app (job seeker → build_profile,
    // recruiter → active) and the verification is locked
    async submitVerification(request, res) {
        const userId = request.loginUser.id;
        try {
            let missingSteps = [];
            const errorKey = await inUserTransaction(userId, async (client, user, steps) => {
                if (!SUBMIT_STEPS.includes(user.onboarding_step)) {
                    return EDITABLE_STEPS.includes(user.onboarding_step) ? "rest_verification_incomplete" : "rest_verification_locked";
                }
                missingSteps = flowOf(user).filter((key) => !isDone(steps[key]));
                if (missingSteps.length > 0) {
                    return "rest_verification_incomplete";
                }
                // Into the app now; the documents are checked within VERIFICATION_REVIEW_DAYS (pending until then)
                await client.query(
                    `UPDATE users SET onboarding_step = $2, verification_completed_at = NOW(),
                         verification_status = $3, verification_due_at = NOW() + make_interval(days => $4),
                         verification_decided_at = NULL, verification_failed_reason = NULL
                     WHERE id = $1`,
                    [userId, constant.VERIFIED_STEP[user.role], constant.VERIFICATION_STATUS.PENDING, constant.VERIFICATION_REVIEW_DAYS],
                );
            });

            if (errorKey) {
                return middleware.sendError(res, errorKey, missingSteps.length > 0 ? { missing_steps: missingSteps } : null);
            }
            // Job seekers: start building the profile card from their resume now, in the background, so it is
            // usually ready when they reach the profile screen (a failure here never fails the Submit)
            if (request.loginUser.role === ROLES.CANDIDATE) {
                startProfileBuild(userId).catch((error) => console.error("submitVerification: profile build not started:", error.message));
            }
            return middleware.sendSuccess(res, "rest_verification_submitted", await buildStatus(userId));
        } catch (error) {
            return middleware.sendServerError(res, "onboardingModule.submitVerification", error);
        }
    },
};

export default onboardingModule;
