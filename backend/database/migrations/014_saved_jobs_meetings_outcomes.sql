-- Run on an existing database (after 013):
--   psql "<DATABASE_URL>" -f database/migrations/014_saved_jobs_meetings_outcomes.sql
-- (schema.sql already has these changes for new databases)
-- Saved jobs, meetings in chat, and the outcome of a match (Hired / Not selected / Confirm rôle).

-- ---------- saved_jobs: a job seeker saved a job (Jobs → Saved), the same on every device ----------
CREATE TABLE IF NOT EXISTS saved_jobs (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    candidate_id  BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    job_id        BIGINT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_saved_jobs ON saved_jobs (candidate_id, job_id);

-- ---------- meetings: the recruiter sends date and time options in a chat, the job seeker picks one ----------
-- options = [{ "date": "2026-12-10", "times": ["10:00", "14:00"] }] (India time). starts_at = the slot picked
CREATE TABLE IF NOT EXISTS meetings (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    match_id      BIGINT NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
    proposed_by   BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    options       JSONB NOT NULL,
    status        VARCHAR(16) NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'confirmed')),
    starts_at     TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_meetings_match ON meetings (match_id);
DROP TRIGGER IF EXISTS trg_meetings_updated_at ON meetings;
CREATE TRIGGER trg_meetings_updated_at BEFORE UPDATE ON meetings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- matches: hired = the recruiter marked the job seeker as hired (the chat stays open) ----------
-- closed = Not selected (read-only) or the other account is gone
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_status_check;
ALTER TABLE matches ADD CONSTRAINT matches_status_check CHECK (status IN ('active', 'closed', 'hired'));

-- ---------- chat_messages: event = a note in the thread written by rôle. ----------
-- body = what happened: hired, not_hired, confirmed (the job seeker confirmed the rôle),
-- meeting_proposed:<meeting id>, meeting_confirmed:<meeting id>
ALTER TABLE chat_messages DROP CONSTRAINT IF EXISTS chat_messages_kind_check;
ALTER TABLE chat_messages ADD CONSTRAINT chat_messages_kind_check CHECK (kind IN ('text', 'file', 'resume', 'event'));
ALTER TABLE chat_messages DROP CONSTRAINT IF EXISTS chat_messages_content;
ALTER TABLE chat_messages ADD CONSTRAINT chat_messages_content CHECK (
    (kind IN ('text', 'event') AND body IS NOT NULL)
    OR (kind = 'file' AND file_name IS NOT NULL AND (stored_name IS NOT NULL OR cloudinary_public_id IS NOT NULL))
    OR kind = 'resume');
