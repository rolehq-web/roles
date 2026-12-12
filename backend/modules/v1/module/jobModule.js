import db from "../../../config/db.js";
import constant from "../../../config/constant.js";
import Codes from "../../../config/status_codes.js";
import middleware from "../../../middleware/middleware.js";
import { loadResumePoint, loadFounderLimits } from "./onboardingModule.js";
import realtime from "../../../config/realtime.js";

const { ONBOARDING_STEP, JOB_LIST_CACHE_SECONDS, JOB_LIST_CACHE_MAX_ENTRIES, PROFILE_STATUS } = constant;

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

// Sector filter as a PostgreSQL regex (built from constant.JOB_SECTORS only, never from the request):
// \m = the start of a word, \M = the end of one ("pr " → the whole word "pr")
const SECTOR_PATTERNS = Object.fromEntries(
    Object.entries(constant.JOB_SECTORS).map(([key, words]) => {
        const parts = words.map((word) => {
            const text = word.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            return word.endsWith(" ") ? `${text}\\M` : text;
        });
        return [key, `\\m(${parts.join("|")})`];
    }),
);

// Skill tags once each (any case)
const uniqueSkills = (list) => {
    const skills = [];
    for (const skill of list || []) {
        if (!skills.some((s) => s.toLowerCase() === skill.toLowerCase())) {
            skills.push(skill);
        }
    }
    return skills;
};

const sendNoJob = (res) => middleware.sendApiResponse(res, Codes.SUCCESS, Codes.NO_DATA_FOUND, "rest_no_data_found");

// Not verified yet: the app opens the verification screen from is_steps / next_step / current_step
const sendVerificationRequired = async (res, user) =>
    middleware.sendError(res, "rest_verification_required", await loadResumePoint(user));

const jobModule = {
    // Guest listing (home page and jobs page, no login needed). Filters: see listJobsSchema. Newest first,
    // highest salary first (sort = salary) or least experience first (sort = experience). One query returns the page and the total (COUNT(*) OVER())
    async listJobs(request, res) {
        try {
            const { page, limit, search, location, company, job_type, exclude_job_type, work_mode, sector,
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
                if (sector) {
                    add("concat_ws(' ', j.title, j.company_industry, j.skills::text) ~* ?", SECTOR_PATTERNS[sector]);
                }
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
    // (first part of the location, e.g. "Mumbai") with their job counts, the job types, work modes and sectors
    // that have jobs (with counts), the salary and experience ranges, and each company with its open jobs,
    // job types and cities. The Filters pop-up of the jobs page builds its choices from these
    async listFacets(request, res) {
        try {
            const data = await cached("facets", async () => {
                // A company's cities: "Hybrid - Pune, India" → "Pune" (a work mode before the place is dropped)
                const city = `TRIM(REGEXP_REPLACE(REGEXP_REPLACE(j.location, '^\\s*(hybrid|remote|on-?site|wfh)\\s*[-–:]\\s*', '', 'i'), '[,(].*$', ''))`;
                const sectorText = "concat_ws(' ', j.title, j.company_industry, j.skills::text)";
                const sectorKeys = Object.keys(SECTOR_PATTERNS);
                const [total, cities, types, modes, sectors, ranges, companies] = await Promise.all([
                    db.query(`SELECT COUNT(*) AS total ${LISTED_JOBS}`),
                    // Every city a job names ("New Delhi, Pune, Bengaluru" → three), each counted the way the
                    // location filter finds it (location ILIKE '%city%'), so a count is what picking it shows.
                    // "mumbai" and "Mumbai" are one city, shown capitalised (C collation puts capitals first)
                    db.query(
                        `WITH listed AS (SELECT j.id, j.location ${LISTED_JOBS}),
                         names AS (
                             SELECT MIN(name COLLATE "C") AS city
                             FROM (SELECT TRIM(REGEXP_REPLACE(REGEXP_REPLACE(part, '^\\s*(hybrid|remote|on-?site|wfh)\\s*[-–:]\\s*', '', 'i'), '\\(.*$', '')) AS name
                                   FROM listed, REGEXP_SPLIT_TO_TABLE(listed.location, '\\s*[,;]\\s*') AS part) parts
                             WHERE name <> '' AND name !~* '^(remote|hybrid|on-?site|wfh|anywhere|india)$'
                             GROUP BY LOWER(name)
                         )
                         SELECT n.city, COUNT(*) AS jobs
                         FROM names n JOIN listed l ON l.location ILIKE '%' || n.city || '%'
                         GROUP BY n.city ORDER BY jobs DESC, n.city LIMIT 200`,
                    ),
                    db.query(`SELECT j.job_type AS value, COUNT(*) AS jobs ${LISTED_JOBS} GROUP BY 1 ORDER BY jobs DESC`),
                    db.query(`SELECT j.work_mode AS value, COUNT(*) AS jobs ${LISTED_JOBS} GROUP BY 1 ORDER BY jobs DESC`),
                    // the patterns come from constant.JOB_SECTORS, never from a request
                    db.query(
                        `SELECT ${sectorKeys.map((key, i) => `COUNT(*) FILTER (WHERE ${sectorText} ~* $${i + 1}) AS "${key}"`).join(", ")}
                         ${LISTED_JOBS}`,
                        sectorKeys.map((key) => SECTOR_PATTERNS[key]),
                    ),
                    db.query(
                        `SELECT MAX(COALESCE(j.salary_max, j.salary_min)) AS salary_max,
                                MAX(COALESCE(j.experience_max, j.experience_min)) AS experience_max
                         ${LISTED_JOBS}`,
                    ),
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
                const sectorRow = sectors.rows[0];
                return {
                    total: total.rows[0].total,
                    // A to Z (the Location box); cities has the counts, most jobs first
                    locations: cities.rows.map((row) => row.city).sort((a, b) => a.localeCompare(b)),
                    cities: cities.rows.map((row) => ({ value: row.city, jobs: row.jobs })),
                    job_types: types.rows,
                    work_modes: modes.rows,
                    sectors: sectorKeys
                        .map((key) => ({ value: key, jobs: Number(sectorRow[key]) }))
                        .filter((row) => row.jobs > 0)
                        .sort((a, b) => b.jobs - a.jobs),
                    salary_max: ranges.rows[0].salary_max,
                    experience_max: ranges.rows[0].experience_max,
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
    // Logged in but not verified → rest_verification_required with the screen to open. Submitted but the profile card
    // isn't published yet (still on build_profile) → rest_apply_profile_required: the recruiter reads the card first.
    // Applying twice is refused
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

            const card = await db.query("SELECT status FROM candidate_profiles WHERE user_id = $1 AND is_deleted = 0", [userId]);
            if (card.rows[0]?.status !== PROFILE_STATUS.PUBLISHED) {
                return middleware.sendError(res, "rest_apply_profile_required", { profile_required: true, ...(await loadResumePoint(user)) });
            }

            const job = await db.query(`SELECT j.id, j.employer_id ${LISTED_JOBS} AND j.id = $1`, [jobId]);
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
            // Real time: the application shows in the recruiter's Requests → Received
            realtime.matchingChanged(job.rows[0].employer_id, ["received"]);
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

    // A job seeker's applications, newest first (Jobs → Applied, on every device)
    async listApplications(request, res) {
        const userId = request.loginUser.id;
        try {
            const result = await db.query(
                `SELECT job_id, status, created_at AS applied_at FROM job_applications
                 WHERE candidate_id = $1 ORDER BY created_at DESC, id DESC LIMIT 500`,
                [userId],
            );
            return middleware.sendSuccess(res, "rest_keywords_success", { applications: result.rows });
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.listApplications", error);
        }
    },

    // A job seeker's saved jobs, newest first (job ids; the list asks GET /guest?ids= for the jobs themselves)
    async listSaved(request, res) {
        const userId = request.loginUser.id;
        try {
            const result = await db.query(
                "SELECT job_id, created_at AS saved_at FROM saved_jobs WHERE candidate_id = $1 ORDER BY created_at DESC, id DESC",
                [userId],
            );
            return middleware.sendSuccess(res, "rest_keywords_success", { saved: result.rows });
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.listSaved", error);
        }
    },

    // Save a listed job (saving it again changes nothing). Up to MAX_JOB_IDS, the most the saved list can ask for
    async saveJob(request, res) {
        const userId = request.loginUser.id;
        try {
            const jobId = jobIdFrom(request.params.id);
            const job = jobId ? await db.query(`SELECT j.id ${LISTED_JOBS} AND j.id = $1`, [jobId]) : null;
            if (!job?.rows[0]) {
                return sendNoJob(res);
            }
            const count = await db.query("SELECT COUNT(*) AS total FROM saved_jobs WHERE candidate_id = $1", [userId]);
            if (count.rows[0].total >= constant.MAX_JOB_IDS) {
                return middleware.sendError(res, "rest_saved_limit", { max: constant.MAX_JOB_IDS });
            }
            await db.query(
                "INSERT INTO saved_jobs (candidate_id, job_id) VALUES ($1, $2) ON CONFLICT (candidate_id, job_id) DO NOTHING",
                [userId, jobId],
            );
            return middleware.sendSuccess(res, "rest_job_saved", { job_id: jobId, saved: true });
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.saveJob", error);
        }
    },

    async unsaveJob(request, res) {
        const userId = request.loginUser.id;
        try {
            const jobId = jobIdFrom(request.params.id);
            await db.query("DELETE FROM saved_jobs WHERE candidate_id = $1 AND job_id = $2", [userId, jobId]);
            return middleware.sendSuccess(res, "rest_job_unsaved", { job_id: jobId, saved: false });
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.unsaveJob", error);
        }
    },

    // The recruiter edits one of their open jobs (the same fields as posting it)
    async updateJob(request, res) {
        const userId = request.loginUser.id;
        const { title, company_name, location, job_type, work_mode, salary_min, salary_max, experience_min, experience_max,
            description, company_industry, team_size, strengths, growth_areas } = request.body;
        try {
            const jobId = jobIdFrom(request.params.id);
            const result = await db.query(
                `UPDATE jobs SET title = $3, company_name = $4, location = $5, job_type = $6, work_mode = $7,
                     salary_min = $8, salary_max = $9, experience_min = $10, experience_max = $11, description = $12,
                     company_industry = $13, team_size = $14, skills = $15, strengths = $16, growth_areas = $17
                 WHERE id = $1 AND employer_id = $2 AND is_active = 1 AND is_deleted = 0
                 RETURNING id, title, company_name, location, job_type, work_mode, salary_min, salary_max,
                           experience_min, experience_max, description, company_industry, team_size, skills,
                           strengths, growth_areas, created_at AS posted_at`,
                [jobId, userId, title, company_name, location, job_type, work_mode, salary_min ?? null, salary_max ?? null,
                    experience_min ?? null, experience_max ?? null, description, company_industry || null, team_size ?? null,
                    JSON.stringify(uniqueSkills(request.body.skills)), strengths || null, growth_areas || null],
            );
            if (!result.rows[0]) {
                return middleware.sendError(res, "rest_job_not_found");
            }
            clearJobListCache();
            return middleware.sendSuccess(res, "rest_job_updated", { job: result.rows[0] });
        } catch (error) {
            return middleware.sendServerError(res, "jobModule.updateJob", error);
        }
    },

    // The recruiter deletes one of their jobs: no longer listed or in any deck. Requests still waiting on it are
    // declined (an answer, so they leave both Requests boxes); matches and their chats stay
    async deleteJob(request, res) {
        const userId = request.loginUser.id;
        const client = await db.connect();
        try {
            const jobId = jobIdFrom(request.params.id);
            await client.query("BEGIN");
            const result = await client.query(
                "UPDATE jobs SET is_active = 0, is_deleted = 1 WHERE id = $1 AND employer_id = $2 AND is_deleted = 0 RETURNING id",
                [jobId, userId],
            );
            if (!result.rows[0]) {
                await client.query("ROLLBACK");
                return middleware.sendError(res, "rest_job_not_found");
            }
            await client.query(
                "UPDATE match_requests SET status = 'declined', responded_at = NOW() WHERE job_id = $1 AND status = 'pending'",
                [jobId],
            );
            await client.query("COMMIT");
            clearJobListCache();
            return middleware.sendSuccess(res, "rest_job_deleted", { job_id: jobId, deleted: true });
        } catch (error) {
            await client.query("ROLLBACK").catch(() => {});
            return middleware.sendServerError(res, "jobModule.deleteJob", error);
        } finally {
            client.release();
        }
    },

    // Recruiter posts a job. Needs full access (Submit done → active), or a founder in the app (limited_access)
    // within the job listings of the stage reached (constant.FOUNDER_STAGE_LIMITS)
    async createJob(request, res) {
        const userId = request.loginUser.id;
        const { title, company_name, location, job_type, work_mode, salary_min, salary_max, experience_min, experience_max,
            description, company_industry, team_size, strengths, growth_areas } = request.body;
        const skills = uniqueSkills(request.body.skills);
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
