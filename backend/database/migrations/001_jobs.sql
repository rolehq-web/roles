-- ---------- jobs: job listings posted by recruiters (employer) ----------
-- Listed for everyone, guests too (GET /api/v1/jobs/guest). is_active = 0 = closed: not listed, no new applications
CREATE TABLE jobs (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    employer_id   BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title         VARCHAR(128) NOT NULL,
    company_name  VARCHAR(128) NOT NULL,
    location      VARCHAR(128) NOT NULL,
    job_type      VARCHAR(16)  NOT NULL CHECK (job_type IN ('full_time', 'part_time', 'freelance', 'internship')),
    work_mode     VARCHAR(8)   NOT NULL CHECK (work_mode IN ('onsite', 'remote', 'hybrid')),
    salary_min    INT CHECK (salary_min >= 0),          -- ₹ per year, optional
    salary_max    INT CHECK (salary_max >= 0),          -- ₹ per year, optional
    description   VARCHAR(4096) NOT NULL,
    is_active     SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted    SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_max >= salary_min)
);

-- The listing: open jobs, newest first
CREATE INDEX idx_jobs_listed ON jobs (created_at DESC) WHERE is_active = 1 AND is_deleted = 0;
CREATE INDEX idx_jobs_employer ON jobs (employer_id);

CREATE TRIGGER trg_jobs_updated_at BEFORE UPDATE ON jobs
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- job_applications: a job seeker applied for a job ----------
-- One application per job per job seeker. status: applied (the recruiter will change it later)
CREATE TABLE job_applications (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    job_id        BIGINT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    candidate_id  BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status        VARCHAR(16) NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'shortlisted', 'rejected', 'hired')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),   -- when the job seeker applied
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_job_applications_job_candidate ON job_applications (job_id, candidate_id);
CREATE INDEX idx_job_applications_candidate ON job_applications (candidate_id);

CREATE TRIGGER trg_job_applications_updated_at BEFORE UPDATE ON job_applications
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
