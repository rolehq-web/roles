-- Profile card of job seekers. Run on an existing database:
--   psql -U postgres -d role_app -f database/migrations/002_candidate_profiles.sql
-- (already appended to schema.sql for new databases)

-- ---------- candidate_profiles: the profile card of a job seeker (candidate) ----------
-- One per job seeker. Built from their verification documents by Claude (source auto) or written by hand (manual).
-- draft until the job seeker presses "Save and start discovering" (published; onboarding_step → active).
-- experience = [{ title, company, start, end, is_current }] (dates "YYYY-MM" or "YYYY"),
-- education = [{ degree, field, institution, year }], skills = ["Figma", …]
CREATE TABLE candidate_profiles (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id          BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    full_name        VARCHAR(128),
    headline         VARCHAR(128),                     -- e.g. "Product Designer"
    city             VARCHAR(64),
    experience       JSONB NOT NULL DEFAULT '[]',
    education        JSONB NOT NULL DEFAULT '[]',
    skills           JSONB NOT NULL DEFAULT '[]',
    strengths        VARCHAR(256),                     -- written by the job seeker, never extracted
    growth_areas     VARCHAR(256),                     -- written by the job seeker, never extracted
    source           VARCHAR(8)  NOT NULL DEFAULT 'manual' CHECK (source IN ('auto', 'manual')),
    status           VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    auto_build_count SMALLINT    NOT NULL DEFAULT 0,   -- Claude builds used (constant.PROFILE_BUILD.MAX_BUILDS)
    published_at     TIMESTAMPTZ,
    is_active        SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted       SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_candidate_profiles_user ON candidate_profiles (user_id) WHERE is_deleted = 0;

CREATE TRIGGER trg_candidate_profiles_updated_at BEFORE UPDATE ON candidate_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
