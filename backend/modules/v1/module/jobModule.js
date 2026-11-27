import db from "../../../config/db.js";
import constant from "../../../config/constant.js";
import Codes from "../../../config/status_codes.js";
import middleware from "../../../middleware/middleware.js";
import { loadResumePoint, loadFounderLimits } from "./onboardingModule.js";

const { ONBOARDING_STEP } = constant;

// The job fields anyone may see (never the recruiter's name, email or mobile number)
const JOB_COLUMNS = `j.id, j.title, j.company_name, j.location, j.job_type, j.work_mode, j.salary_min, j.salary_max,
                     j.description, j.created_at AS posted_at`;

// Listed jobs only: open, not deleted, and posted by a recruiter who isn't blocked or deleted
const LISTED_JOBS = `FROM jobs j
                     JOIN users u ON u.id = j.employer_id AND u.is_active = 1 AND u.is_deleted = 0
                     WHERE j.is_active = 1 AND j.is_deleted = 0`;

// The fields the checks below need (and loadResumePoint, to tell the app which verification screen to open).
// lock = true (inside a transaction): another request of this user waits until this one finishes
const loadUser = async (client, userId, lock = false) => {
    const result = await client.query(
        `SELECT id, role, onboarding_step, candidate_type, company_type, verification_completed_at
         FROM users WHERE id = $1 AND is_deleted = 0 ${lock ? "FOR UPDATE" : ""}`,
        [userId],
    );
    return result.rows[0];
};

// A job id from the URL: a positive whole number, else null
const jobIdFrom = (value) => {
    const jobId = Number(value);
    return Number.isSafeInteger(jobId) && jobId > 0 ? jobId : null;
};

const sendNoJob = (res) => middleware.sendApiResponse(res, Codes.SUCCESS, Codes.NO_DATA_FOUND, "rest_no_data_found");

// Not verified yet: the app opens the verification screen from is_steps / next_step / current_step
const sendVerificationRequired = async (res, user) =>
    middleware.sendError(res, "rest_verification_required", await loadResumePoint(user));

const jobModule = {
    // Guest listing (home page and jobs page, no login needed), newest first
    async listJobs(request, res) {
        try {
            const { page, limit, search, job_type, work_mode } = request;

            const filters = [];
            const values = [];
            if (search) {
                // % and _ typed by the user are searched as text, not as wildcards
                values.push(`%${search.replace(/[\\%_]/g, "\\$&")}%`);
                filters.push(`(j.title ILIKE $${values.length} OR j.company_name ILIKE $${values.length} OR j.location ILIKE $${values.length})`);
            }
            if (job_type) {
                values.push(job_type);
                filters.push(`j.job_type = $${values.length}`);
            }
            if (work_mode) {
                values.push(work_mode);
                filters.push(`j.work_mode = $${values.length}`);
            }
            const where = filters.map((filter) => ` AND ${filter}`).join("");

            const count = await db.query(`SELECT COUNT(*) AS total ${LISTED_JOBS}${where}`, values);
            const jobs = await db.query(
                `SELECT ${JOB_COLUMNS} ${LISTED_JOBS}${where}
                 ORDER BY j.created_at DESC, j.id DESC
                 LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
                [...values, limit, (page - 1) * limit],
            );

            return middleware.sendSuccess(res, "rest_keywords_success", {
                jobs: jobs.rows,
                pagination: { page, limit, total: count.rows[0].total },
            });
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.listJobs", error);
        }
    },

    // Guest job detail (no login needed)
    async getJob(request, res) {
        try {
            const jobId = jobIdFrom(request.id);
            if (!jobId) {
                return sendNoJob(res);
            }
            const result = await db.query(`SELECT ${JOB_COLUMNS} ${LISTED_JOBS} AND j.id = $1`, [jobId]);
            if (!result.rows[0]) {
                return sendNoJob(res);
            }
            return middleware.sendSuccess(res, "rest_keywords_success", { job: result.rows[0] });
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.getJob", error);
        }
    },

    // "Apply for this job" (job seekers). Not logged in → tokenMiddleware answers 401 (the app opens Sign up).
    // Logged in but not verified → rest_verification_required with the screen to open. Applying twice is refused
    async applyJob(request, res) {
        const userId = request.loginUser.id;
        try {
            const jobId = jobIdFrom(request.params.id);
            if (!jobId) {
                return sendNoJob(res);
            }

            const user = await loadUser(db, userId);
            if (!user.verification_completed_at) {
                return sendVerificationRequired(res, user);
            }

            const job = await db.query(`SELECT j.id ${LISTED_JOBS} AND j.id = $1`, [jobId]);
            if (!job.rows[0]) {
                return sendNoJob(res);
            }

            // The unique index (job_id, candidate_id) also stops two clicks at the same moment
            const result = await db.query(
                `INSERT INTO job_applications (job_id, candidate_id) VALUES ($1, $2)
                 ON CONFLICT (job_id, candidate_id) DO NOTHING
                 RETURNING id, job_id, status, created_at AS applied_at`,
                [jobId, userId],
            );
            if (!result.rows[0]) {
                return middleware.sendError(res, "rest_already_applied");
            }
            return middleware.sendSuccess(res, "rest_job_applied", { application: result.rows[0] });
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.applyJob", error);
        }
    },

    // Recruiter posts a job. Needs full access (Submit done → active), or a founder in the app (limited_access)
    // within the job listings of the stage reached (constant.FOUNDER_STAGE_LIMITS)
    async createJob(request, res) {
        const userId = request.loginUser.id;
        const { title, company_name, location, job_type, work_mode, salary_min, salary_max, description } = request.body;
        const client = await db.connect();
        try {
            await client.query("BEGIN");
            // Locked, so two posts at the same moment can't both pass the founder's limit
            const user = await loadUser(client, userId, true);

            if (user.onboarding_step === ONBOARDING_STEP.LIMITED_ACCESS) {
                const limits = await loadFounderLimits(client, userId);
                if (!limits) {
                    await client.query("ROLLBACK");
                    return middleware.sendError(res, "rest_stage_required");
                }
                if (limits.job_listings !== null) {
                    const posted = await client.query(
                        "SELECT COUNT(*) AS total FROM jobs WHERE employer_id = $1 AND is_active = 1 AND is_deleted = 0",
                        [userId],
                    );
                    if (posted.rows[0].total >= limits.job_listings) {
                        await client.query("ROLLBACK");
                        return middleware.sendError(res, "rest_job_limit_reached", { job_listings: limits.job_listings });
                    }
                }
            } else if (user.onboarding_step !== ONBOARDING_STEP.ACTIVE) {
                await client.query("ROLLBACK");
                return sendVerificationRequired(res, user);
            }

            const result = await client.query(
                `INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                 RETURNING id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description,
                           created_at AS posted_at`,
                [userId, title, company_name, location, job_type, work_mode, salary_min ?? null, salary_max ?? null, description],
            );
            await client.query("COMMIT");
            return middleware.sendSuccess(res, "rest_job_posted", { job: result.rows[0] });
        } catch (error) {
            await client.query("ROLLBACK");
            return middleware.sendServerError(res, "jobModule.createJob", error);
        } finally {
            client.release();
        }
    },
};

export default jobModule;
