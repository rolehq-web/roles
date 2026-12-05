import db from "../../../config/db.js";
import constant from "../../../config/constant.js";
import Codes from "../../../config/status_codes.js";
import middleware from "../../../middleware/middleware.js";
import { loadResumePoint, loadFounderLimits } from "./onboardingModule.js";

const { ONBOARDING_STEP, JOB_LIST_CACHE_SECONDS, JOB_LIST_CACHE_MAX_ENTRIES } = constant;

// The job fields anyone may see (never the recruiter's name, email or mobile number)
const JOB_COLUMNS = `j.id, j.title, j.company_name, j.location, j.job_type, j.work_mode, j.salary_min, j.salary_max,
                     j.experience_min, j.experience_max, j.description, j.company_industry, j.team_size, j.skills,
                     j.strengths, j.growth_areas, j.created_at AS posted_at`;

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

// ---------- Guest list cache ----------
// The guest list and its filters are the same for every visitor: answers are kept in memory for
// JOB_LIST_CACHE_SECONDS, so busy home / jobs pages don't query the database each time. Posting a job clears it.
// (Per server process: with several servers a new job shows up within JOB_LIST_CACHE_SECONDS everywhere)
const listCache = new Map();

const cached = async (key, load) => {
    const hit = listCache.get(key);
    if (hit && hit.expires > Date.now()) {
        return hit.data;
    }
    const data = await load();
    if (listCache.size >= JOB_LIST_CACHE_MAX_ENTRIES) {
        listCache.delete(listCache.keys().next().value); // the oldest entry
    }
    listCache.set(key, { data, expires: Date.now() + JOB_LIST_CACHE_SECONDS * 1000 });
    return data;
};

export const clearJobListCache = () => listCache.clear();

// "%text%" for ILIKE: % and _ typed by the user are searched as text, not as wildcards
const contains = (text) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

const sendNoJob = (res) => middleware.sendApiResponse(res, Codes.SUCCESS, Codes.NO_DATA_FOUND, "rest_no_data_found");

// Not verified yet: the app opens the verification screen from is_steps / next_step / current_step
const sendVerificationRequired = async (res, user) =>
    middleware.sendError(res, "rest_verification_required", await loadResumePoint(user));

const jobModule = {
    // Guest listing (home page and jobs page, no login needed). Filters: see listJobsSchema. Newest first,
    // highest salary first (sort = salary) or least experience first (sort = experience). One query returns the page and the total (COUNT(*) OVER())
    async listJobs(request, res) {
        try {
            const { page, limit, search, location, company, job_type, exclude_job_type, work_mode,
                salary_min, salary_max, experience_min, experience_max, ids, sort } = request;

            const data = await cached(`list:${JSON.stringify(request)}`, async () => {
                const filters = [];
                const values = [];
                const add = (sql, value) => {
                    values.push(value);
                    filters.push(sql.replace("?", `$${values.length}`));
                };
                if (search) {
                    values.push(contains(search));
                    const n = values.length;
                    filters.push(`(j.title ILIKE $${n} OR j.company_name ILIKE $${n} OR j.location ILIKE $${n})`);
                }
                if (location) add("j.location ILIKE ?", contains(location));
                if (company) add("j.company_name = ?", company);
                if (job_type) add("j.job_type = ?", job_type);
                if (exclude_job_type) add("j.job_type <> ?", exclude_job_type);
                if (work_mode) add("j.work_mode = ?", work_mode);
                // A job's range [min or max, max or min] must reach into the range asked for; no salary → left out
                if (salary_min !== undefined || salary_max !== undefined) {
                    filters.push("COALESCE(j.salary_max, j.salary_min) IS NOT NULL");
                }
                if (salary_min !== undefined) add("COALESCE(j.salary_max, j.salary_min) >= ?", salary_min);
                if (salary_max !== undefined) add("COALESCE(j.salary_min, j.salary_max) <= ?", salary_max);
                // Experience works the same way; a job that doesn't state it is left out
                if (experience_min !== undefined || experience_max !== undefined) {
                    filters.push("COALESCE(j.experience_min, j.experience_max) IS NOT NULL");
                }
                if (experience_min !== undefined) add("COALESCE(j.experience_max, j.experience_min) >= ?", experience_min);
                if (experience_max !== undefined) add("COALESCE(j.experience_min, j.experience_max) <= ?", experience_max);
                if (ids) add("j.id = ANY(?::bigint[])", ids.split(",").map(Number));
                const where = filters.map((filter) => ` AND ${filter}`).join("");

                const ORDERS = {
                    salary: "COALESCE(j.salary_max, j.salary_min) DESC NULLS LAST, j.created_at DESC, j.id DESC",
                    experience: "j.experience_min ASC NULLS LAST, j.experience_max ASC NULLS LAST, j.created_at DESC, j.id DESC",
                    new: "j.created_at DESC, j.id DESC",
                };
                const order = ORDERS[sort] || ORDERS.new;
                const result = await db.query(
                    `SELECT ${JOB_COLUMNS}, COUNT(*) OVER() AS total_count ${LISTED_JOBS}${where}
                     ORDER BY ${order}
                     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
                    [...values, limit, (page - 1) * limit],
                );

                let total = result.rows[0]?.total_count ?? 0;
                if (result.rows.length === 0 && page > 1) {
                    // Past the last page: the window count has no row to ride on
                    const count = await db.query(`SELECT COUNT(*) AS total ${LISTED_JOBS}${where}`, values);
                    total = count.rows[0].total;
                }
                const jobs = result.rows.map(({ total_count, ...job }) => job);
                return { jobs, pagination: { page, limit, total } };
            });

            return middleware.sendSuccess(res, "rest_keywords_success", data);
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.listJobs", error);
        }
    },

    // What the job filters and the companies page need, from every listed job: the total, the cities
    // (first part of the location, e.g. "Mumbai"), and each company with its open jobs, job types and cities
    async listFacets(request, res) {
        try {
            const data = await cached("facets", async () => {
                const city = "TRIM(REGEXP_REPLACE(j.location, '[,(].*$', ''))";
                const [total, cities, companies] = await Promise.all([
                    db.query(`SELECT COUNT(*) AS total ${LISTED_JOBS}`),
                    db.query(`SELECT DISTINCT ${city} AS city ${LISTED_JOBS} AND ${city} <> '' ORDER BY city LIMIT 200`),
                    db.query(
                        `SELECT j.company_name AS name, COUNT(*) AS jobs,
                                ARRAY_AGG(DISTINCT j.job_type) AS job_types,
                                ARRAY_AGG(DISTINCT ${city}) AS cities
                         ${LISTED_JOBS}
                         GROUP BY j.company_name
                         ORDER BY jobs DESC, name
                         LIMIT 500`,
                    ),
                ]);
                return {
                    total: total.rows[0].total,
                    locations: cities.rows.map((row) => row.city),
                    companies: companies.rows,
                };
            });
            return middleware.sendSuccess(res, "rest_keywords_success", data);
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.listFacets", error);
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

    // The recruiter's open jobs, newest first, with how many requests from job seekers wait for an answer
    // (Discover's "Hiring for" picker and the folders on Requests)
    async listMyJobs(request, res) {
        const userId = request.loginUser.id;
        try {
            const result = await db.query(
                `SELECT j.id, j.title, j.company_name, j.location, j.job_type, j.work_mode, j.salary_min, j.salary_max,
                        j.experience_min, j.experience_max, j.description, j.company_industry, j.team_size, j.skills,
                        j.strengths, j.growth_areas, j.created_at AS posted_at,
                        (SELECT COUNT(*) FROM match_requests r WHERE r.job_id = j.id AND r.from_role = 'candidate'
                            AND r.status = 'pending' AND r.expires_at > NOW()) AS pending_requests
                 FROM jobs j WHERE j.employer_id = $1 AND j.is_active = 1 AND j.is_deleted = 0
                 ORDER BY j.created_at DESC, j.id DESC`,
                [userId],
            );
            return middleware.sendSuccess(res, "rest_keywords_success", { jobs: result.rows });
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.listMyJobs", error);
        }
    },

    // Recruiter posts a job. Needs full access (Submit done → active), or a founder in the app (limited_access)
    // within the job listings of the stage reached (constant.FOUNDER_STAGE_LIMITS)
    async createJob(request, res) {
        const userId = request.loginUser.id;
        const { title, company_name, location, job_type, work_mode, salary_min, salary_max, experience_min, experience_max,
            description, company_industry, team_size, strengths, growth_areas } = request.body;
        // Skill tags once each (any case)
        const skills = [];
        for (const skill of request.body.skills || []) {
            if (!skills.some((s) => s.toLowerCase() === skill.toLowerCase())) {
                skills.push(skill);
            }
        }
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
                `INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max,
                     experience_min, experience_max, description, company_industry, team_size, skills, strengths, growth_areas)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
                 RETURNING id, title, company_name, location, job_type, work_mode, salary_min, salary_max,
                           experience_min, experience_max, description, company_industry, team_size, skills,
                           strengths, growth_areas, created_at AS posted_at`,
                [userId, title, company_name, location, job_type, work_mode, salary_min ?? null, salary_max ?? null,
                    experience_min ?? null, experience_max ?? null, description, company_industry || null, team_size ?? null,
                    JSON.stringify(skills), strengths || null, growth_areas || null],
            );
            await client.query("COMMIT");
            clearJobListCache(); // the new job shows up in the guest list at once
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
