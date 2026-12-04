-- Run on an existing database (after 008):
--   psql -U postgres -d role_app -f database/migrations/009_matching.sql
-- (schema.sql already has these changes for new databases)
-- Discover → request → match. Job seekers swipe on jobs; recruiters swipe on job seekers for one of their jobs.
-- Every row is about one job seeker and one job (the recruiter is the job's owner).

-- ---------- swipes: a card passed (swiped left). Never shown again in that deck; "Rejected" can undo it ----------
-- by_role candidate = the job seeker passed the job; employer = the recruiter passed the job seeker for that job
CREATE TABLE IF NOT EXISTS swipes (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    candidate_id  BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    job_id        BIGINT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    by_role       VARCHAR(16) NOT NULL CHECK (by_role IN ('candidate', 'employer')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_swipes ON swipes (candidate_id, job_id, by_role);
CREATE INDEX IF NOT EXISTS idx_swipes_job ON swipes (job_id, by_role);
DROP TRIGGER IF EXISTS trg_swipes_updated_at ON swipes;
CREATE TRIGGER trg_swipes_updated_at BEFORE UPDATE ON swipes FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- match_requests: a request (swiped right / "Send a request") ----------
-- from_role candidate = the job seeker asked the job's recruiter; employer = the recruiter asked the job seeker.
-- pending until the other side answers or expires_at (constant.MATCHING.REQUEST_DAYS) passes: then expired.
-- Both sides asking for the same job = a match at once. One live request per job seeker and job
CREATE TABLE IF NOT EXISTS match_requests (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    candidate_id  BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    employer_id   BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    job_id        BIGINT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    from_role     VARCHAR(16) NOT NULL CHECK (from_role IN ('candidate', 'employer')),
    status        VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
    fit_score     SMALLINT CHECK (fit_score BETWEEN 0 AND 100), -- when it was sent
    expires_at    TIMESTAMPTZ NOT NULL,
    responded_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_match_requests_live ON match_requests (candidate_id, job_id) WHERE status IN ('pending', 'accepted');
CREATE INDEX IF NOT EXISTS idx_match_requests_candidate ON match_requests (candidate_id, status);
CREATE INDEX IF NOT EXISTS idx_match_requests_employer ON match_requests (employer_id, status);
CREATE INDEX IF NOT EXISTS idx_match_requests_expiry ON match_requests (expires_at) WHERE status = 'pending';
DROP TRIGGER IF EXISTS trg_match_requests_updated_at ON match_requests;
CREATE TRIGGER trg_match_requests_updated_at BEFORE UPDATE ON match_requests FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- matches: a request was accepted. Names, contact details and the resume open up for both sides ----------
CREATE TABLE IF NOT EXISTS matches (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    candidate_id  BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    employer_id   BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    job_id        BIGINT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    request_id    BIGINT REFERENCES match_requests (id) ON DELETE SET NULL,
    fit_score     SMALLINT CHECK (fit_score BETWEEN 0 AND 100),
    status        VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
    is_active     SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted    SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),  -- when they matched
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_matches_pair ON matches (candidate_id, job_id) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_matches_employer ON matches (employer_id) WHERE is_deleted = 0;
DROP TRIGGER IF EXISTS trg_matches_updated_at ON matches;
CREATE TRIGGER trg_matches_updated_at BEFORE UPDATE ON matches FOR EACH ROW EXECUTE FUNCTION set_updated_at();
