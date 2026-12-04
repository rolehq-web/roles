// "Report this account": saved for the team to review (table reports, migration 012_reports.sql).
// The app sends the card it came from: a job (→ the job's recruiter) or a job seeker. From the Help center there may
// be no account at all. Reporting the same account again while the report is open updates that report
import db from "../../../config/db.js";
import middleware from "../../../middleware/middleware.js";

const reportModule = {
    async createReport(request, res) {
        const userId = request.loginUser.id;
        const { job_id: jobId, candidate_id: candidateId, reason, note } = request.body;
        try {
            let reported = null;
            if (jobId) {
                const job = await db.query("SELECT employer_id FROM jobs WHERE id = $1", [jobId]);
                if (!job.rows[0]) {
                    return middleware.sendError(res, "rest_report_target_not_found");
                }
                reported = Number(job.rows[0].employer_id);
            } else if (candidateId) {
                const user = await db.query("SELECT id FROM users WHERE id = $1 AND role = 'candidate'", [candidateId]);
                if (!user.rows[0]) {
                    return middleware.sendError(res, "rest_report_target_not_found");
                }
                reported = Number(candidateId);
            }
            if (reported === userId) {
                return middleware.sendError(res, "rest_report_self");
            }
            if (reported) {
                const updated = await db.query(
                    `UPDATE reports SET reason = $3, note = COALESCE($4, note), job_id = COALESCE($5, job_id)
                     WHERE reporter_id = $1 AND reported_user_id = $2 AND status = 'open' RETURNING id`,
                    [userId, reported, reason, note || null, jobId || null],
                );
                if (updated.rows[0]) {
                    return middleware.sendSuccess(res, "rest_report_saved", { report_id: Number(updated.rows[0].id) });
                }
            }
            const saved = await db.query(
                `INSERT INTO reports (reporter_id, reported_user_id, job_id, reason, note)
                 VALUES ($1, $2, $3, $4, $5)
                 ON CONFLICT (reporter_id, reported_user_id) WHERE status = 'open' AND reported_user_id IS NOT NULL
                 DO UPDATE SET reason = EXCLUDED.reason, note = COALESCE(EXCLUDED.note, reports.note)
                 RETURNING id`,
                [userId, reported, jobId || null, reason, note || null],
            );
            return middleware.sendSuccess(res, "rest_report_saved", { report_id: Number(saved.rows[0].id) });
        } catch (error) {
            return middleware.sendServerError(res, "reportModule.createReport", error);
        }
    },
};

export default reportModule;
