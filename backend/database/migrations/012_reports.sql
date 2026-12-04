-- Run on an existing database (after 011):
--   psql -U postgres -d role_app -f database/migrations/012_reports.sql
-- (schema.sql already has these changes for new databases)

-- ---------- reports: "Report this account" ----------
-- A job card reports the job's recruiter (job_id kept for context); a job seeker card reports that job seeker.
-- From the Help center there may be no account (reported_user_id NULL). The team reviews them (status)
CREATE TABLE IF NOT EXISTS reports (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reporter_id       BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    reported_user_id  BIGINT REFERENCES users (id) ON DELETE SET NULL,
    job_id            BIGINT REFERENCES jobs (id) ON DELETE SET NULL,
    reason            VARCHAR(16) NOT NULL CHECK (reason IN ('fee', 'fake', 'abuse', 'other')),
    note              VARCHAR(1000),
    status            VARCHAR(16) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'dismissed')),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- One open report per person and account (reporting again only updates it)
CREATE UNIQUE INDEX IF NOT EXISTS uq_reports_open ON reports (reporter_id, reported_user_id) WHERE status = 'open' AND reported_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports (status, created_at DESC);
DROP TRIGGER IF EXISTS trg_reports_updated_at ON reports;
CREATE TRIGGER trg_reports_updated_at BEFORE UPDATE ON reports FOR EACH ROW EXECUTE FUNCTION set_updated_at();
