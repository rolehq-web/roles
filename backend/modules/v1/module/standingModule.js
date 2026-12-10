// Credits and warnings, worked out from existing rows (see config/standing.js). Nothing is stored.
import db from "../../../config/db.js";
import constant from "../../../config/constant.js";
import middleware from "../../../middleware/middleware.js";
import { creditEvents, recruiterCredits, recruiterWarning, seekerWarning } from "../../../config/standing.js";

const { ROLES } = constant;

// Each recruiter's Credits: Map(employer id → { total, breakdown, zeros, peak, halved }). Three queries for any
// number of recruiters (the cards of a deck)
export const loadRecruiterCredits = async (employerIds) => {
    const ids = [...new Set(employerIds.map(Number))].filter(Boolean);
    const out = new Map();
    if (ids.length === 0) {
        return out;
    }
    const [users, requests, outcomes] = await Promise.all([
        db.query("SELECT id, verification_completed_at FROM users WHERE id = ANY($1::bigint[])", [ids]),
        // requests job seekers sent them: answered, or past their date without an answer
        db.query(
            `SELECT employer_id, created_at, responded_at, expires_at FROM match_requests
             WHERE employer_id = ANY($1::bigint[]) AND from_role = 'candidate'
               AND (responded_at IS NOT NULL OR expires_at <= NOW())`,
            [ids],
        ),
        // Hired / Not selected recorded in their chats (an undone hire is deleted, so it no longer counts)
        db.query(
            `SELECT m.employer_id, c.created_at FROM chat_messages c JOIN matches m ON m.id = c.match_id
             WHERE m.employer_id = ANY($1::bigint[]) AND c.kind = 'event' AND c.body IN ('hired', 'not_hired')
               AND c.is_deleted = 0`,
            [ids],
        ),
    ]);
    const byEmployer = (rows) => {
        const map = new Map();
        for (const row of rows) {
            const id = Number(row.employer_id);
            map.set(id, [...(map.get(id) || []), row]);
        }
        return map;
    };
    const requestsOf = byEmployer(requests.rows);
    const outcomesOf = byEmployer(outcomes.rows);
    for (const user of users.rows) {
        const id = Number(user.id);
        out.set(id, recruiterCredits(creditEvents({
            requests: requestsOf.get(id) || [],
            outcomes: outcomesOf.get(id) || [],
            verifiedAt: user.verification_completed_at,
        })));
    }
    return out;
};

// What a job card shows of its recruiter's Credits
export const creditsView = (credits) => (credits ? { total: credits.total, breakdown: credits.breakdown } : { total: 0, breakdown: {} });

// A job seeker's active days (sign-up, card edits, swipes, requests, replies, applications, messages), one per day
const loadActiveDays = async (userId) => {
    const result = await db.query(
        `SELECT DISTINCT date_trunc('day', at) AS day FROM (
             SELECT created_at AS at FROM users WHERE id = $1
             UNION ALL SELECT updated_at FROM candidate_profiles WHERE user_id = $1
             UNION ALL SELECT created_at FROM swipes WHERE candidate_id = $1 AND by_role = 'candidate'
             UNION ALL SELECT created_at FROM match_requests WHERE candidate_id = $1 AND from_role = 'candidate'
             UNION ALL SELECT responded_at FROM match_requests WHERE candidate_id = $1 AND from_role = 'employer' AND responded_at IS NOT NULL
             UNION ALL SELECT created_at FROM job_applications WHERE candidate_id = $1
             UNION ALL SELECT created_at FROM chat_messages WHERE sender_id = $1 AND kind <> 'event'
         ) activity WHERE at IS NOT NULL`,
        [userId],
    );
    return result.rows.map((row) => row.day);
};

const standingModule = {
    // GET /account/standing. Recruiters: their Credits with the breakdown, and their warning level
    // (0 none, 1 alert, 2 Warning 1, 3 Warning 2, 4 suspension). Job seekers: their warning level
    // (0 none, 1 Warning 1, 2 Warning 2, 3 suspension) and the days since their last activity
    async getStanding(request, res) {
        const { id: userId, role } = request.loginUser;
        try {
            if (role === ROLES.EMPLOYER) {
                const credits = (await loadRecruiterCredits([userId])).get(userId);
                return middleware.sendSuccess(res, "rest_keywords_success", {
                    credits: creditsView(credits),
                    warning: { level: credits ? recruiterWarning(credits) : 0, zeros: credits?.zeros ?? 0 },
                });
            }
            const warning = seekerWarning(await loadActiveDays(userId));
            return middleware.sendSuccess(res, "rest_keywords_success", { warning });
        } catch (error) {
            return middleware.sendServerError(res, "standingModule.getStanding", error);
        }
    },
};

export default standingModule;
