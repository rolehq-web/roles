// Discover → request → match (see database/migrations/009_matching.sql).
// Job seekers swipe on jobs; recruiters swipe on job seekers for one of their jobs. Right = a request, left = a pass.
// The other side accepts → a match: only then names, contact details and the resume open up.
// Before a match a recruiter sees the card only (headline, skills, experience, education…), never the name.
import db from "../../../config/db.js";
import constant from "../../../config/constant.js";
import middleware from "../../../middleware/middleware.js";
import { fitScore, candidatePreScore, jobPreScore } from "../../../config/fitScore.js";
import { experienceMonths } from "./profileModule.js";
import { isUsableHeadline } from "../../../config/profileExtractor.js";
import { sendDefaultResume } from "./resumeModule.js";
import realtime from "../../../config/realtime.js";
import { loadFounderLimits } from "./onboardingModule.js";
import { loadRecruiterCredits, creditsView } from "./standingModule.js";

const { ROLES, MATCHING, CREDITS, REQUEST_STATUS, PROFILE_STATUS, VERIFICATION_STATUS, ONBOARDING_STEP, APPLICATION_STATUS } = constant;
const { PENDING, ACCEPTED, DECLINED, EXPIRED } = REQUEST_STATUS;

// ---------- SQL pieces ----------

const JOB_COLUMNS = `j.id, j.title, j.company_name, j.location, j.job_type, j.work_mode, j.salary_min, j.salary_max,
    j.experience_min, j.experience_max, j.description, j.company_industry, j.team_size, j.skills, j.strengths,
    j.growth_areas, j.created_at AS posted_at, j.employer_id,
    e.verification_status AS recruiter_verification`;

// Jobs a request can go to: open, posted by an active recruiter (not the imported-jobs account, verification not
// failed). $1 = MATCHING.IMPORTED_JOBS_EMAIL
const REQUESTABLE_JOBS = `FROM jobs j
    JOIN users e ON e.id = j.employer_id AND e.role = 'employer' AND e.is_active = 1 AND e.is_deleted = 0
        AND e.email <> $1 AND COALESCE(e.verification_status, '') <> 'failed'
    WHERE j.is_active = 1 AND j.is_deleted = 0`;

const PROFILE_COLUMNS = `u.id AS user_id, u.candidate_type, u.verification_status, u.full_name, u.email, u.country_code,
    u.mobile_number, p.headline, p.city, p.about, p.skills, p.experience, p.education, p.certifications, p.projects,
    p.strengths, p.growth_areas, p.disability, p.date_of_birth, p.gender`;

// Job seekers recruiters can see: a published card, active, not in ghost mode, verification not failed
const VISIBLE_CANDIDATES = `FROM candidate_profiles p
    JOIN users u ON u.id = p.user_id AND u.role = 'candidate' AND u.is_active = 1 AND u.is_deleted = 0
        AND u.ghost_mode = 0 AND COALESCE(u.verification_status, '') <> 'failed'
    WHERE p.is_deleted = 0 AND p.status = '${PROFILE_STATUS.PUBLISHED}'`;

// A request that still counts (r = match_requests): accepted, or pending and not past its date
const LIVE_REQUEST = `(r.status = '${ACCEPTED}' OR (r.status = '${PENDING}' AND r.expires_at > NOW()))`;

// ---------- Cards ----------

const jobView = (job) => ({
    id: job.id,
    title: job.title,
    company_name: job.company_name,
    location: job.location,
    job_type: job.job_type,
    work_mode: job.work_mode,
    salary_min: job.salary_min,
    salary_max: job.salary_max,
    experience_min: job.experience_min,
    experience_max: job.experience_max,
    description: job.description,
    company_industry: job.company_industry,
    team_size: job.team_size,
    skills: job.skills || [],
    strengths: job.strengths,
    growth_areas: job.growth_areas,
    posted_at: job.posted_at,
});

// The title on a job seeker's card. Cards built before the headline rules may hold a place or a header word
// ("Gujarat", "Anywhere", "Indian") as the headline: then their newest job title is shown, or nothing.
// Only what is shown changes; the saved card stays as the job seeker wrote it
const cardHeadline = (row) => {
    if (isUsableHeadline(row.headline)) {
        return row.headline.trim();
    }
    const newest = [...(row.experience || [])]
        .sort((a, b) => Number(Boolean(b.is_current)) - Number(Boolean(a.is_current)) || String(b.start || "").localeCompare(String(a.start || "")))
        .find((entry) => isUsableHeadline(entry.title));
    return newest ? newest.title.trim() : null;
};

// The parts of a card fitScore reads
const fitInput = (row) => ({
    headline: cardHeadline(row),
    city: row.city,
    skills: row.skills || [],
    experience: row.experience || [],
    experience_months: experienceMonths(row.experience || []),
});

// Each experience / education / certification entry is Verified only when it came from the documents and the
// documents passed the check (same rule as the card itself)
const withBadges = (list, verified) => (list || []).map(({ from_documents: fromDocuments, ...entry }) => ({
    ...entry,
    verified: Boolean(fromDocuments) && verified,
}));

// A job card (what a job seeker sees). recruiter = the poster's name and contact, only after a match.
// recruiter_credits = the poster's Credits (the badge on the card), added by withCredits
const jobCard = (job, profileRow, candidateType, recruiter = null) => ({
    card_id: `job-${job.id}`,
    kind: "job",
    job: jobView(job),
    company_verified: job.recruiter_verification === VERIFICATION_STATUS.VERIFIED,
    fit: fitScore(profileRow ? fitInput(profileRow) : {}, candidateType, job),
    recruiter,
});

// Adds each job card's recruiter Credits. pairs: [{ job (row with employer_id), card }] → the cards
const withCredits = async (pairs) => {
    const credits = await loadRecruiterCredits(pairs.map(({ job }) => job.employer_id));
    return pairs.map(({ job, card }) => (card ? { ...card, recruiter_credits: creditsView(credits.get(Number(job.employer_id))) } : card));
};

// A job seeker card (what a recruiter sees) for one of the recruiter's jobs. reveal = after a match:
// name, contact, personal details and project links; before it the card only
// job = null: a recruiter without an open job browsing (no job to match against, so no fit and no requests)
const candidateCard = (row, job, reveal = false) => {
    const verified = row.verification_status === VERIFICATION_STATUS.VERIFIED;
    return {
        card_id: job ? `c${row.user_id}-j${job.id}` : `c${row.user_id}-browse`,
        kind: "candidate",
        candidate_id: row.user_id,
        job: job ? { id: job.id, title: job.title, company_name: job.company_name } : null,
        fit: job ? fitScore(fitInput(row), row.candidate_type, job) : null,
        person: {
            headline: cardHeadline(row),
            city: row.city,
            about: row.about,
            candidate_type: row.candidate_type,
            verified,
            skills: row.skills || [],
            experience: withBadges(row.experience, verified),
            education: withBadges(row.education, verified),
            certifications: withBadges(row.certifications, verified),
            projects: (row.projects || []).map((project) => ({ ...project, link: reveal ? project.link : null, file_id: reveal ? project.file_id ?? null : null })),
            strengths: row.strengths,
            growth_areas: row.growth_areas,
            experience_months: experienceMonths(row.experience || []),
            ...(reveal
                ? {
                    full_name: row.full_name,
                    email: row.email,
                    phone: `${row.country_code} ${row.mobile_number}`,
                    disability: row.disability,
                    date_of_birth: row.date_of_birth,
                    gender: row.gender,
                }
                : {}),
        },
    };
};

// ---------- Loading ----------

const loadUser = async (userId) => {
    const result = await db.query(
        "SELECT id, role, candidate_type, onboarding_step FROM users WHERE id = $1 AND is_deleted = 0",
        [userId],
    );
    return result.rows[0];
};

// The job seeker's own card (null when they have none yet)
const loadOwnProfile = async (userId) => {
    const result = await db.query(
        `SELECT p.status, p.headline, p.city, p.skills, p.experience
         FROM candidate_profiles p WHERE p.user_id = $1 AND p.is_deleted = 0`,
        [userId],
    );
    return result.rows[0] || null;
};

// Job seeker cards by user id (for the recruiter's lists)
const loadCandidates = async (candidateIds) => {
    if (candidateIds.length === 0) {
        return new Map();
    }
    const result = await db.query(
        `SELECT ${PROFILE_COLUMNS} FROM candidate_profiles p JOIN users u ON u.id = p.user_id
         WHERE p.is_deleted = 0 AND u.id = ANY($1::bigint[])`,
        [candidateIds],
    );
    return new Map(result.rows.map((row) => [Number(row.user_id), row]));
};

// Jobs by id with their poster's verification (any state: a closed job still shows in old requests and matches)
const loadJobs = async (jobIds) => {
    if (jobIds.length === 0) {
        return new Map();
    }
    const result = await db.query(
        `SELECT ${JOB_COLUMNS} FROM jobs j JOIN users e ON e.id = j.employer_id WHERE j.id = ANY($1::bigint[])`,
        [jobIds],
    );
    return new Map(result.rows.map((row) => [Number(row.id), row]));
};

// The recruiter's open jobs, newest first
const loadOwnJobs = async (employerId) => {
    const result = await db.query(
        `SELECT ${JOB_COLUMNS} FROM jobs j JOIN users e ON e.id = j.employer_id
         WHERE j.employer_id = $1 AND j.is_active = 1 AND j.is_deleted = 0
         ORDER BY j.created_at DESC, j.id DESC`,
        [employerId],
    );
    return result.rows;
};

// A job a request may go to (or that a recruiter swipes for), or undefined
const loadRequestableJob = async (client, jobId) => {
    const result = await client.query(`SELECT ${JOB_COLUMNS} ${REQUESTABLE_JOBS} AND j.id = $2`, [MATCHING.IMPORTED_JOBS_EMAIL, jobId]);
    return result.rows[0];
};

// Pending requests past their date become expired (also done every night by the cron job)
export const expireRequests = async (userId = null) => {
    await db.query(
        `UPDATE match_requests SET status = $1
         WHERE status = $2 AND expires_at <= NOW() ${userId ? "AND (candidate_id = $3 OR employer_id = $3)" : ""}`,
        userId ? [EXPIRED, PENDING, userId] : [EXPIRED, PENDING],
    );
};

// A recruiter's swipes today (India's day): passes and requests they made. A pass later undone or turned into a
// request is counted once
const countSwipesToday = async (client, employerId) => {
    const result = await client.query(
        `WITH today AS (SELECT (date_trunc('day', NOW() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata') AS since)
         SELECT (SELECT COUNT(*) FROM swipes s JOIN jobs j ON j.id = s.job_id, today
                 WHERE j.employer_id = $1 AND s.by_role = 'employer' AND s.created_at >= today.since)
              + (SELECT COUNT(*) FROM match_requests r, today
                 WHERE r.employer_id = $1 AND r.from_role = 'employer' AND r.created_at >= today.since) AS used`,
        [employerId],
    );
    return Number(result.rows[0].used);
};

// A job seeker's Credits this week (free plan): the requests they sent since Monday 00:00 India time. A request
// keeps counting when it is declined or expires. Accepting a recruiter's request is free (the job seeker sends no
// request row), and so is a pass. Nothing is stored: the week's rows are counted
export const loadCredits = async (client, candidateId) => {
    const result = await client.query(
        `WITH week AS (SELECT date_trunc('week', NOW() AT TIME ZONE 'Asia/Kolkata') AS start)
         SELECT (SELECT COUNT(*) FROM match_requests r
                 WHERE r.candidate_id = $1 AND r.from_role = 'candidate'
                   AND r.created_at >= (week.start AT TIME ZONE 'Asia/Kolkata')) AS used,
                ((week.start + INTERVAL '7 days') AT TIME ZONE 'Asia/Kolkata') AS resets_at
         FROM week`,
        [candidateId],
    );
    const used = Number(result.rows[0].used);
    return {
        plan: CREDITS.PLAN,
        weekly: CREDITS.WEEKLY,
        used,
        left: Math.max(0, CREDITS.WEEKLY - used),
        resets_at: result.rows[0].resets_at,
    };
};

const daysLeft = (expiresAt) => Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86_400_000));

// Turns request / match / pass rows (candidate_id, job_id) into cards for the user who asked
const cardsFor = async (user, rows, reveal = false) => {
    const jobs = await loadJobs([...new Set(rows.map((row) => Number(row.job_id)))]);
    if (user.role === ROLES.CANDIDATE) {
        const own = await loadOwnProfile(user.id);
        let recruiters = new Map();
        if (reveal) {
            const ids = [...new Set([...jobs.values()].map((job) => Number(job.employer_id)))];
            const result = await db.query(
                "SELECT id, full_name, email, country_code, mobile_number FROM users WHERE id = ANY($1::bigint[])",
                [ids],
            );
            recruiters = new Map(result.rows.map((r) => [Number(r.id), { full_name: r.full_name, email: r.email, phone: `${r.country_code} ${r.mobile_number}` }]));
        }
        return withCredits(rows.map((row) => {
            const job = jobs.get(Number(row.job_id));
            return { job: job || {}, card: job ? jobCard(job, own, user.candidate_type, reveal ? recruiters.get(Number(job.employer_id)) || null : null) : null };
        }));
    }
    const people = await loadCandidates([...new Set(rows.map((row) => Number(row.candidate_id)))]);
    return rows.map((row) => {
        const job = jobs.get(Number(row.job_id));
        const person = people.get(Number(row.candidate_id));
        return job && person ? candidateCard(person, job, reveal) : null;
    });
};

// Creates the match of an accepted request (or finds it, if it is there already). Returns its id
const createMatch = async (client, request) => {
    const inserted = await client.query(
        `INSERT INTO matches (candidate_id, employer_id, job_id, request_id, fit_score)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (candidate_id, job_id) WHERE is_deleted = 0 DO NOTHING
         RETURNING id`,
        [request.candidate_id, request.employer_id, request.job_id, request.id, request.fit_score],
    );
    if (inserted.rows[0]) {
        return inserted.rows[0].id;
    }
    const existing = await client.query(
        "SELECT id FROM matches WHERE candidate_id = $1 AND job_id = $2 AND is_deleted = 0",
        [request.candidate_id, request.job_id],
    );
    return existing.rows[0].id;
};

// A job seeker and a job matched: their other open ways in are answered too. The application becomes shortlisted
// and a request still waiting either way is accepted, so neither shows in Requests any more
const closeOtherWaysIn = async (client, candidateId, jobId) => {
    await client.query(
        "UPDATE job_applications SET status = $3 WHERE candidate_id = $1 AND job_id = $2 AND status = $4",
        [candidateId, jobId, APPLICATION_STATUS.SHORTLISTED, APPLICATION_STATUS.APPLIED],
    );
    await client.query(
        "UPDATE match_requests SET status = $3, responded_at = NOW() WHERE candidate_id = $1 AND job_id = $2 AND status = $4",
        [candidateId, jobId, ACCEPTED, PENDING],
    );
};

// Applications waiting for the recruiter (Jobs → Apply): on their jobs, not answered, not matched yet, and without
// a request from the same job seeker for the same job (that request shows instead; answering it answers both)
const loadWaitingApplications = async (employerId) => {
    const result = await db.query(
        `SELECT a.id, a.candidate_id, a.job_id, a.created_at FROM job_applications a
         JOIN jobs j ON j.id = a.job_id AND j.employer_id = $1 AND j.is_deleted = 0
         WHERE a.status = $2
           AND NOT EXISTS (SELECT 1 FROM matches m WHERE m.candidate_id = a.candidate_id AND m.job_id = a.job_id AND m.is_deleted = 0)
           AND NOT EXISTS (SELECT 1 FROM match_requests r WHERE r.candidate_id = a.candidate_id AND r.job_id = a.job_id
                           AND r.from_role = '${ROLES.CANDIDATE}' AND r.status = '${PENDING}' AND r.expires_at > NOW())
         ORDER BY a.created_at DESC LIMIT 200`,
        [employerId, APPLICATION_STATUS.APPLIED],
    );
    return result.rows;
};

// One match for the app, with its card revealed
const matchItem = async (user, matchId) => {
    const result = await db.query(
        "SELECT id, candidate_id, job_id, created_at FROM matches WHERE id = $1 AND is_deleted = 0",
        [matchId],
    );
    const row = result.rows[0];
    const [card] = await cardsFor(user, [row], true);
    return { id: row.id, matched_at: row.created_at, card };
};

// In the app: a job seeker after Submit (building or done with their card), a recruiter with access (a founder
// in limited access too). Others still verify: the app opens their verification screen
const IN_APP = {
    [ROLES.CANDIDATE]: [ONBOARDING_STEP.BUILD_PROFILE, ONBOARDING_STEP.ACTIVE],
    [ROLES.EMPLOYER]: [ONBOARDING_STEP.ACTIVE, ONBOARDING_STEP.LIMITED_ACCESS],
};
const isInApp = (user) => IN_APP[user.role].includes(user.onboarding_step);

const idFrom = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// ---------- APIs ----------

const matchingModule = {
    // The Discover deck, best fit first. Job seekers: open jobs of real recruiters they haven't swiped, requested
    // or matched. Recruiters: job seekers for one of their open jobs (query job_id; the newest job when missing)
    async getDeck(request, res) {
        const userId = request.loginUser.id;
        try {
            const user = await loadUser(userId);
            if (!isInApp(user)) {
                return middleware.sendError(res, "rest_verification_required");
            }
            if (user.role === ROLES.CANDIDATE) {
                const own = await loadOwnProfile(userId);
                // Every requestable job ranked by a quick fit score in the database, the best DECK_POOL scored exactly
                const pre = jobPreScore(own ? fitInput(own) : {}, user.candidate_type, 4);
                const result = await db.query(
                    `SELECT ${JOB_COLUMNS} ${REQUESTABLE_JOBS} AND e.ghost_mode = 0
                       AND NOT EXISTS (SELECT 1 FROM swipes s WHERE s.candidate_id = $2 AND s.job_id = j.id AND s.by_role = 'candidate')
                       AND NOT EXISTS (SELECT 1 FROM match_requests r WHERE r.candidate_id = $2 AND r.job_id = j.id
                                       AND (${LIVE_REQUEST} OR r.status = '${DECLINED}'))
                       AND NOT EXISTS (SELECT 1 FROM matches m WHERE m.candidate_id = $2 AND m.job_id = j.id AND m.is_deleted = 0)
                     ORDER BY ${pre.sql} DESC, j.created_at DESC, j.id DESC LIMIT $3`,
                    [MATCHING.IMPORTED_JOBS_EMAIL, userId, MATCHING.DECK_POOL, ...pre.values],
                );
                const cards = await withCredits(result.rows
                    .map((job) => ({ job, card: jobCard(job, own, user.candidate_type) }))
                    .sort((a, b) => b.card.fit.score - a.card.fit.score)
                    .slice(0, MATCHING.DECK_SIZE));
                return middleware.sendSuccess(res, "rest_keywords_success", {
                    cards,
                    can_request: own?.status === PROFILE_STATUS.PUBLISHED,
                    credits: await loadCredits(db, userId),
                });
            }

            const jobs = await loadOwnJobs(userId);
            // A founder in limited access: how many of the day's swipes are used (the banner on Discover)
            const swipesToday = user.onboarding_step === ONBOARDING_STEP.LIMITED_ACCESS ? await countSwipesToday(db, userId) : null;
            const wanted = idFrom(request.body.job_id);
            const job = jobs.find((j) => Number(j.id) === wanted) || jobs[0];
            // No open job yet: browse the published cards (newest first). Requests need a job, so can_request = false
            if (!job) {
                const browse = await db.query(
                    `SELECT ${PROFILE_COLUMNS} ${VISIBLE_CANDIDATES} ORDER BY p.published_at DESC NULLS LAST LIMIT $1`,
                    [MATCHING.DECK_SIZE],
                );
                return middleware.sendSuccess(res, "rest_keywords_success", {
                    job_id: null,
                    cards: browse.rows.map((row) => candidateCard(row, null)),
                    can_request: false,
                    browse: true,
                    swipes_today: swipesToday,
                });
            }
            // Every visible card ranked by a quick fit score in the database, the best DECK_POOL scored exactly
            const pre = candidatePreScore(job, 3);
            const result = await db.query(
                `SELECT ${PROFILE_COLUMNS} ${VISIBLE_CANDIDATES}
                   AND NOT EXISTS (SELECT 1 FROM swipes s WHERE s.candidate_id = u.id AND s.job_id = $1 AND s.by_role = 'employer')
                   AND NOT EXISTS (SELECT 1 FROM match_requests r WHERE r.candidate_id = u.id AND r.job_id = $1
                                   AND (${LIVE_REQUEST} OR r.status = '${DECLINED}'))
                   AND NOT EXISTS (SELECT 1 FROM matches m WHERE m.candidate_id = u.id AND m.job_id = $1 AND m.is_deleted = 0)
                 ORDER BY ${pre.sql} DESC, p.published_at DESC NULLS LAST LIMIT $2`,
                [job.id, MATCHING.DECK_POOL, ...pre.values],
            );
            const cards = result.rows
                .map((row) => candidateCard(row, job))
                .sort((a, b) => b.fit.score - a.fit.score)
                .slice(0, MATCHING.DECK_SIZE);
            return middleware.sendSuccess(res, "rest_keywords_success", { job_id: job.id, cards, can_request: true, swipes_today: swipesToday });
        } catch (error) {
            return middleware.sendServerError(res, "matchingModule.getDeck", error);
        }
    },

    // A swipe. body: { job_id, candidate_id (recruiters), action: pass | request }.
    // pass → never shown again in that deck (undo in Rejected). request → the other side has REQUEST_DAYS to answer.
    // A request to someone who already asked you for the same job is a match at once
    async swipe(request, res) {
        const userId = request.loginUser.id;
        const { action } = request.body;
        const jobId = idFrom(request.body.job_id);
        const client = await db.connect();
        try {
            const user = await loadUser(userId);
            if (!isInApp(user)) {
                return middleware.sendError(res, "rest_verification_required");
            }
            const isCandidate = user.role === ROLES.CANDIDATE;
            const candidateId = isCandidate ? userId : idFrom(request.body.candidate_id);
            // A founder in limited access: the day's swipes used, after this one (the banner on Discover). Others: left out
            const founderSwipes = async () =>
                (!isCandidate && user.onboarding_step === ONBOARDING_STEP.LIMITED_ACCESS ? countSwipesToday(db, userId) : undefined);
            if (!candidateId) {
                return middleware.sendError(res, "rest_match_candidate_not_found");
            }

            await client.query("BEGIN");
            // A founder in limited access has swipes_per_day of their stage (counted on the server, India's day)
            if (!isCandidate && user.onboarding_step === ONBOARDING_STEP.LIMITED_ACCESS) {
                await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`swipes:${userId}`]);
                const limits = await loadFounderLimits(client, userId);
                const perDay = limits?.swipes_per_day ?? null;
                if (perDay !== null && (await countSwipesToday(client, userId)) >= perDay) {
                    await client.query("ROLLBACK");
                    return middleware.sendError(res, "rest_swipe_limit_reached", { swipes_per_day: perDay });
                }
            }
            // A job seeker's requests at the same moment wait for each other, so two can't both use the last Credit
            if (isCandidate && action === "request") {
                await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`credits:${userId}`]);
            }
            // One swipe per job seeker and job at a time (both sides may swipe at the same moment)
            await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`match:${candidateId}:${jobId}`]);

            const job = await loadRequestableJob(client, jobId);
            if (!job || (!isCandidate && Number(job.employer_id) !== userId)) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_match_job_not_found");
            }
            const person = await client.query(
                `SELECT ${PROFILE_COLUMNS} FROM candidate_profiles p JOIN users u ON u.id = p.user_id
                 WHERE p.user_id = $1 AND p.is_deleted = 0 AND u.is_deleted = 0 AND u.is_active = 1`,
                [candidateId],
            );
            const profile = person.rows[0];
            // A recruiter only swipes on visible cards; a job seeker needs a published card to send a request
            if (!isCandidate && !profile) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_match_candidate_not_found");
            }

            if (action === "pass") {
                await client.query(
                    `INSERT INTO swipes (candidate_id, job_id, by_role) VALUES ($1, $2, $3)
                     ON CONFLICT (candidate_id, job_id, by_role) DO NOTHING`,
                    [candidateId, jobId, user.role],
                );
                await client.query("COMMIT");
                return middleware.sendSuccess(res, "rest_swipe_passed", { passed: true, swipes_today: await founderSwipes() });
            }

            if (isCandidate) {
                const own = await client.query("SELECT status FROM candidate_profiles WHERE user_id = $1 AND is_deleted = 0", [userId]);
                if (own.rows[0]?.status !== PROFILE_STATUS.PUBLISHED) {
                    await client.query("ROLLBACK");
                    return middleware.sendError(res, "rest_match_profile_required");
                }
            }

            const matched = await client.query(
                "SELECT id FROM matches WHERE candidate_id = $1 AND job_id = $2 AND is_deleted = 0",
                [candidateId, jobId],
            );
            if (matched.rows[0]) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_match_exists");
            }

            const earlier = await client.query(
                `SELECT r.id, r.candidate_id, r.employer_id, r.job_id, r.from_role, r.status, r.fit_score
                 FROM match_requests r WHERE r.candidate_id = $1 AND r.job_id = $2 AND (${LIVE_REQUEST} OR r.status = '${DECLINED}')
                 ORDER BY r.id DESC LIMIT 1`,
                [candidateId, jobId],
            );
            const before = earlier.rows[0];
            if (before?.status === DECLINED) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_request_declined_before");
            }
            if (before && before.from_role === user.role) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_request_already_sent");
            }

            // They asked you already: that is a match
            if (before) {
                await client.query(
                    "UPDATE match_requests SET status = $2, responded_at = NOW() WHERE id = $1",
                    [before.id, ACCEPTED],
                );
                const matchId = await createMatch(client, before);
                await client.query("COMMIT");
                // Real time: their request became a match
                realtime.matchingChanged(isCandidate ? before.employer_id : before.candidate_id, ["sent", "matches"]);
                return middleware.sendSuccess(res, "rest_matched", {
                    match: await matchItem(user, matchId),
                    credits: isCandidate ? await loadCredits(db, userId) : undefined,
                    swipes_today: await founderSwipes(),
                });
            }

            // A new request from a job seeker costs 1 Credit (none left this week → refused until Monday)
            let credits = null;
            if (isCandidate) {
                credits = await loadCredits(client, userId);
                if (credits.left <= 0) {
                    await client.query("ROLLBACK");
                    return middleware.sendError(res, "rest_credits_used_up", { credits });
                }
            }

            const fit = fitScore(fitInput(profile || {}), profile?.candidate_type, job);
            const saved = await client.query(
                `INSERT INTO match_requests (candidate_id, employer_id, job_id, from_role, fit_score, expires_at)
                 VALUES ($1, $2, $3, $4, $5, NOW() + make_interval(days => $6))
                 RETURNING id, status, created_at, expires_at`,
                [candidateId, job.employer_id, jobId, user.role, fit.score, MATCHING.REQUEST_DAYS],
            );
            // A pass from before doesn't hide it any more
            await client.query("DELETE FROM swipes WHERE candidate_id = $1 AND job_id = $2 AND by_role = $3", [candidateId, jobId, user.role]);
            await client.query("COMMIT");
            // Real time: a new request in their Requests → Received
            realtime.matchingChanged(isCandidate ? job.employer_id : candidateId, ["received"]);
            const row = saved.rows[0];
            return middleware.sendSuccess(res, "rest_request_sent", {
                request: { id: row.id, status: row.status, created_at: row.created_at, expires_at: row.expires_at, days_left: daysLeft(row.expires_at) },
                credits: credits ? { ...credits, used: credits.used + 1, left: credits.left - 1 } : undefined,
                swipes_today: await founderSwipes(),
            });
        } catch (error) {
            await client.query("ROLLBACK").catch(() => {});
            return middleware.sendServerError(res, "matchingModule.swipe", error);
        } finally {
            client.release();
        }
    },

    // Requests: box received (waiting for your answer) or sent (yours: waiting, or answered / expired in the last
    // REQUEST_DAYS). Each with its card
    async listRequests(request, res) {
        const userId = request.loginUser.id;
        const box = request.body.box;
        try {
            const user = await loadUser(userId);
            await expireRequests(userId);
            const isCandidate = user.role === ROLES.CANDIDATE;
            const mine = isCandidate ? "r.candidate_id = $1" : "r.employer_id = $1";
            const otherRole = isCandidate ? ROLES.EMPLOYER : ROLES.CANDIDATE;
            const where = box === "received"
                ? `${mine} AND r.from_role = '${otherRole}' AND r.status = '${PENDING}'`
                : `${mine} AND r.from_role = '${user.role}'
                   AND (r.status = '${PENDING}' OR (r.status IN ('${DECLINED}', '${EXPIRED}') AND r.updated_at > NOW() - make_interval(days => ${MATCHING.REQUEST_DAYS})))`;
            const result = await db.query(
                `SELECT r.id, r.candidate_id, r.job_id, r.status, r.created_at, r.expires_at FROM match_requests r
                 WHERE ${where} ORDER BY r.created_at DESC LIMIT 200`,
                [userId],
            );
            const cards = await cardsFor(user, result.rows);
            const requests = result.rows
                .map((row, i) => ({
                    id: row.id,
                    source: "request",
                    status: row.status,
                    created_at: row.created_at,
                    expires_at: row.expires_at,
                    days_left: daysLeft(row.expires_at),
                    card: cards[i],
                }))
                .filter((item) => item.card);

            // Recruiters: job seekers who pressed Apply on their jobs are in the same box (answered with
            // /matching/applications/:id/accept | decline). They don't expire
            if (!isCandidate && box === "received") {
                const applications = await loadWaitingApplications(userId);
                const appCards = await cardsFor(user, applications);
                applications.forEach((row, i) => {
                    if (appCards[i]) {
                        requests.push({
                            id: row.id, source: "application", status: PENDING, created_at: row.created_at,
                            expires_at: null, days_left: null, card: appCards[i],
                        });
                    }
                });
                requests.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            }
            return middleware.sendSuccess(res, "rest_keywords_success", { requests });
        } catch (error) {
            return middleware.sendServerError(res, "matchingModule.listRequests", error);
        }
    },

    // Accept a request sent to you: a match (the card opens up for both sides)
    async acceptRequest(request, res) {
        return matchingModule.answer(request, res, true);
    },

    async declineRequest(request, res) {
        return matchingModule.answer(request, res, false);
    },

    async answer(request, res, accept) {
        const userId = request.loginUser.id;
        const requestId = idFrom(request.params.id);
        const client = await db.connect();
        try {
            const user = await loadUser(userId);
            if (!requestId) {
                return middleware.sendError(res, "rest_request_not_found");
            }
            await client.query("BEGIN");
            const found = await client.query(
                `SELECT id, candidate_id, employer_id, job_id, from_role, status, expires_at, fit_score
                 FROM match_requests WHERE id = $1 FOR UPDATE`,
                [requestId],
            );
            const row = found.rows[0];
            // Only the side the request was sent to may answer it
            const isRecipient = row && (row.from_role === ROLES.CANDIDATE ? Number(row.employer_id) === userId : Number(row.candidate_id) === userId);
            if (!isRecipient || row.from_role === user.role || row.status !== PENDING) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_request_not_found");
            }
            if (new Date(row.expires_at).getTime() <= Date.now()) {
                await client.query("UPDATE match_requests SET status = $2 WHERE id = $1", [requestId, EXPIRED]);
                await client.query("COMMIT");
                return middleware.sendError(res, "rest_request_expired");
            }
            await client.query(
                "UPDATE match_requests SET status = $2, responded_at = NOW() WHERE id = $1",
                [requestId, accept ? ACCEPTED : DECLINED],
            );
            // Real time: the side that sent the request (a job seeker's application may be shortlisted too)
            const requesterId = row.from_role === ROLES.CANDIDATE ? row.candidate_id : row.employer_id;
            if (!accept) {
                await client.query("COMMIT");
                realtime.matchingChanged(requesterId, ["sent"]);
                return middleware.sendSuccess(res, "rest_request_declined", { declined: true });
            }
            const matchId = await createMatch(client, row);
            await closeOtherWaysIn(client, row.candidate_id, row.job_id);
            await client.query("COMMIT");
            realtime.matchingChanged(requesterId, row.from_role === ROLES.CANDIDATE ? ["sent", "matches", "applied"] : ["sent", "matches"]);
            return middleware.sendSuccess(res, "rest_matched", { match: await matchItem(user, matchId) });
        } catch (error) {
            await client.query("ROLLBACK").catch(() => {});
            return middleware.sendServerError(res, "matchingModule.answer", error);
        } finally {
            client.release();
        }
    },

    // A recruiter answers an application (Requests → Received, source "application"). Accept → a match (the card
    // opens up, chat starts) and the application is shortlisted; decline → rejected (the job seeker sees it in Applied)
    async acceptApplication(request, res) {
        return matchingModule.answerApplication(request, res, true);
    },

    async declineApplication(request, res) {
        return matchingModule.answerApplication(request, res, false);
    },

    async answerApplication(request, res, accept) {
        const userId = request.loginUser.id;
        const applicationId = idFrom(request.params.id);
        if (!applicationId) {
            return middleware.sendError(res, "rest_application_not_found");
        }
        const client = await db.connect();
        try {
            const user = await loadUser(userId);
            await client.query("BEGIN");
            const found = await client.query(
                `SELECT a.id, a.candidate_id, a.job_id, a.status, j.employer_id FROM job_applications a
                 JOIN jobs j ON j.id = a.job_id AND j.is_deleted = 0
                 WHERE a.id = $1 FOR UPDATE OF a`,
                [applicationId],
            );
            const row = found.rows[0];
            if (!row || Number(row.employer_id) !== userId || row.status !== APPLICATION_STATUS.APPLIED) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_application_not_found");
            }
            if (!accept) {
                await client.query("UPDATE job_applications SET status = $2 WHERE id = $1", [applicationId, APPLICATION_STATUS.REJECTED]);
                await client.query("COMMIT");
                realtime.matchingChanged(row.candidate_id, ["applied"]); // Real time: Jobs → Applied shows it
                return middleware.sendSuccess(res, "rest_application_declined", { declined: true });
            }
            const [people, jobs] = await Promise.all([loadCandidates([Number(row.candidate_id)]), loadJobs([Number(row.job_id)])]);
            const person = people.get(Number(row.candidate_id));
            const job = jobs.get(Number(row.job_id));
            if (!person || !job) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_application_not_found");
            }
            const fit = fitScore(fitInput(person), person.candidate_type, job);
            const matchId = await createMatch(client, {
                candidate_id: row.candidate_id, employer_id: userId, job_id: row.job_id, id: null, fit_score: fit.score,
            });
            await closeOtherWaysIn(client, row.candidate_id, row.job_id);
            await client.query("COMMIT");
            // Real time: the job seeker's match, Applied status, and a request of theirs for this job now accepted
            realtime.matchingChanged(row.candidate_id, ["matches", "applied", "sent"]);
            return middleware.sendSuccess(res, "rest_matched", { match: await matchItem(user, matchId) });
        } catch (error) {
            await client.query("ROLLBACK").catch(() => {});
            return middleware.sendServerError(res, "matchingModule.answerApplication", error);
        } finally {
            client.release();
        }
    },

    // Your matches, newest first, with names and contact details
    async listMatches(request, res) {
        const userId = request.loginUser.id;
        try {
            const user = await loadUser(userId);
            const mine = user.role === ROLES.CANDIDATE ? "candidate_id = $1" : "employer_id = $1";
            const result = await db.query(
                `SELECT id, candidate_id, job_id, created_at FROM matches
                 WHERE ${mine} AND is_deleted = 0 ORDER BY created_at DESC, id DESC LIMIT 200`,
                [userId],
            );
            const cards = await cardsFor(user, result.rows, true);
            const matches = result.rows
                .map((row, i) => ({ id: row.id, matched_at: row.created_at, card: cards[i] }))
                .filter((item) => item.card);
            return middleware.sendSuccess(res, "rest_keywords_success", { matches });
        } catch (error) {
            return middleware.sendServerError(res, "matchingModule.listMatches", error);
        }
    },

    // A matched recruiter opens the job seeker's default resume
    async matchResume(request, res) {
        const userId = request.loginUser.id;
        const matchId = idFrom(request.params.id);
        try {
            const result = await db.query(
                "SELECT candidate_id FROM matches WHERE id = $1 AND employer_id = $2 AND is_deleted = 0",
                [matchId, userId],
            );
            if (!result.rows[0]) {
                return middleware.sendError(res, "rest_match_not_found");
            }
            return await sendDefaultResume(res, Number(result.rows[0].candidate_id));
        } catch (error) {
            return middleware.sendServerError(res, "matchingModule.matchResume", error);
        }
    },

    // The cards you passed (Matches → Rejected), newest first
    async listPasses(request, res) {
        const userId = request.loginUser.id;
        try {
            const user = await loadUser(userId);
            const result = user.role === ROLES.CANDIDATE
                ? await db.query(
                    `SELECT s.id, s.candidate_id, s.job_id FROM swipes s
                     WHERE s.candidate_id = $1 AND s.by_role = 'candidate' ORDER BY s.id DESC LIMIT 200`,
                    [userId],
                )
                : await db.query(
                    `SELECT s.id, s.candidate_id, s.job_id FROM swipes s JOIN jobs j ON j.id = s.job_id AND j.employer_id = $1
                     WHERE s.by_role = 'employer' ORDER BY s.id DESC LIMIT 200`,
                    [userId],
                );
            const cards = await cardsFor(user, result.rows);
            const passes = result.rows.map((row, i) => ({ id: row.id, card: cards[i] })).filter((item) => item.card);
            return middleware.sendSuccess(res, "rest_keywords_success", { passes });
        } catch (error) {
            return middleware.sendServerError(res, "matchingModule.listPasses", error);
        }
    },

    // Undo a pass: the card can come back to the deck
    async undoPass(request, res) {
        const userId = request.loginUser.id;
        const passId = idFrom(request.params.id);
        try {
            const user = await loadUser(userId);
            const result = user.role === ROLES.CANDIDATE
                ? await db.query("DELETE FROM swipes WHERE id = $1 AND candidate_id = $2 AND by_role = 'candidate' RETURNING id", [passId, userId])
                : await db.query(
                    `DELETE FROM swipes s USING jobs j
                     WHERE s.id = $1 AND s.by_role = 'employer' AND j.id = s.job_id AND j.employer_id = $2 RETURNING s.id`,
                    [passId, userId],
                );
            if (!result.rows[0]) {
                return middleware.sendError(res, "rest_match_not_found");
            }
            return middleware.sendSuccess(res, "rest_pass_undone", { restored: true });
        } catch (error) {
            return middleware.sendServerError(res, "matchingModule.undoPass", error);
        }
    },

    // GET /matching/credits (job seekers): this week's Credits → { credits: { plan, weekly, used, left, resets_at } }
    async getCredits(request, res) {
        try {
            const credits = await loadCredits(db, request.loginUser.id);
            return middleware.sendSuccess(res, "rest_keywords_success", { credits });
        } catch (error) {
            return middleware.sendServerError(res, "matchingModule.getCredits", error);
        }
    },
};

export default matchingModule;
