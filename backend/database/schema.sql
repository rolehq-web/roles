-- rôle. database schema (PostgreSQL 13+)
-- Run on an empty database:  psql -U postgres -d role_app -f database/schema.sql
-- New tables are added here as each API is built.
--
-- Conventions
--   * id: BIGINT GENERATED ALWAYS AS IDENTITY
--   * Text: VARCHAR with a length in steps of 8 (8, 16, 32, 64, 128, 256, 512), sized to what the column holds
--   * Main (parent) tables: is_active (1 / 0), is_deleted (0 / 1, soft delete), created_at, updated_at
--   * Child / log tables: created_at, updated_at
--   * updated_at is kept current by the set_updated_at trigger
--   * Unique values ignore deleted rows (partial unique index ... WHERE is_deleted = 0)

-- Keeps updated_at current on every UPDATE
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------- users: every account, job seekers (candidate) and recruiters (employer) ----------
CREATE TABLE users (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role                VARCHAR(16)  NOT NULL CHECK (role IN ('candidate', 'employer')),
    full_name           VARCHAR(128) NOT NULL,
    email               VARCHAR(256) NOT NULL CHECK (email = LOWER(email)), -- always saved in lowercase
    country_code        VARCHAR(8)   NOT NULL,
    mobile_number       VARCHAR(16)  NOT NULL,
    password_hash       VARCHAR(64)  NOT NULL,         -- bcrypt (60 characters), never the password itself
    mobile_verified_at  TIMESTAMPTZ,                   -- set at sign-up (SMS code checked)
    email_verified_at   TIMESTAMPTZ,                   -- set at sign-up (email code checked), or when the email changes

    -- Where the user is in sign-up / verification; the app opens this screen after login (constant.ONBOARDING_STEP)
    onboarding_step     VARCHAR(32)  NOT NULL CHECK (onboarding_step IN (
                            'institution_verification', 'candidate_type', 'candidate_verification',
                            'company_type', 'company_verification', 'limited_access',
                            'build_profile', 'active')),
    candidate_type      VARCHAR(16)  CHECK (candidate_type IN ('full_time', 'freelancer', 'intern')),     -- job seekers
    company_type        VARCHAR(32)  CHECK (company_type IN ('registered_company', 'founder')),           -- recruiters
    verification_completed_at TIMESTAMPTZ,             -- when the user pressed Submit and got full access
    -- The check of the documents after Submit (up to 7 days; the user uses the app meanwhile).
    -- verified → Verified badges; failed → can't log in or use any API (scripts/reviewVerification.js)
    verification_status VARCHAR(16) CHECK (verification_status IN ('pending', 'verified', 'failed')),
    verification_due_at TIMESTAMPTZ,                   -- Submit + constant.VERIFICATION_REVIEW_DAYS
    verification_decided_at TIMESTAMPTZ,
    verification_failed_reason VARCHAR(256),           -- shown to the user when they try to log in

    -- Login protection: after constant.LOGIN_MAX_FAILS wrong passwords the account waits LOGIN_LOCK_MINUTES
    failed_login_count  SMALLINT NOT NULL DEFAULT 0,
    login_locked_until  TIMESTAMPTZ,
    last_login_at       TIMESTAMPTZ,

    is_active           SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),   -- 0 = blocked / suspended
    is_deleted          SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One account per email and per mobile number (a deleted account frees them)
CREATE UNIQUE INDEX uq_users_email ON users (email) WHERE is_deleted = 0;
CREATE UNIQUE INDEX uq_users_mobile ON users (country_code, mobile_number) WHERE is_deleted = 0;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- user_devices: one row per device / browser a user is logged in on ----------
-- Several devices can be logged in at once. token_hash = SHA-256 of that device's login token:
-- every request must match it, and logout clears it (token_hash = NULL, is_active = 0)
CREATE TABLE user_devices (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    device_uid      VARCHAR(128) NOT NULL,             -- sent by the app / browser, or made by the server
    device_type     VARCHAR(16)  NOT NULL DEFAULT 'web' CHECK (device_type IN ('web', 'android', 'ios')),
    device_name     VARCHAR(128),
    device_model    VARCHAR(128),
    os_version      VARCHAR(32),
    app_version     VARCHAR(32),
    push_token      VARCHAR(512),                      -- FCM / APNs token, for push notifications later
    token_hash      VARCHAR(64),                       -- NULL = logged out on this device
    ip_address      VARCHAR(64),
    user_agent      VARCHAR(512),
    last_login_at   TIMESTAMPTZ,
    is_active       SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),   -- 0 = logged out
    is_deleted      SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_devices_user ON user_devices (user_id);
CREATE UNIQUE INDEX uq_user_devices_device ON user_devices (user_id, device_uid) WHERE is_deleted = 0;
CREATE UNIQUE INDEX uq_user_devices_token ON user_devices (token_hash) WHERE token_hash IS NOT NULL;

CREATE TRIGGER trg_user_devices_updated_at BEFORE UPDATE ON user_devices
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- otp_codes: one-time codes, a table of their own ----------
-- SMS: signup (sign-up phone), phone_change (new number). Email: signup_email (sign-up email), work_email (founder),
-- forgot_password (password reset), email_change (new email address)
-- A mobile number / email is not stored until it is verified: this table keeps only target_hash (a keyed hash of
-- where the code went, common.hashTarget), and only a keyed hash of the code. Only the newest code for a target
-- is accepted. Old rows are removed by a cron job (to be added after deployment)
CREATE TABLE otp_codes (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    target_hash    VARCHAR(64) NOT NULL,               -- HMAC-SHA256 of the phone number / email address
    purpose        VARCHAR(16) NOT NULL CHECK (purpose IN ('signup', 'signup_email', 'work_email', 'forgot_password',
                                                           'email_change', 'phone_change')),
    user_id        BIGINT REFERENCES users (id) ON DELETE CASCADE, -- who asked for it, when logged in (work_email, *_change)
    otp_hash       VARCHAR(64) NOT NULL,               -- HMAC-SHA256 hex (64 characters)
    attempts       SMALLINT NOT NULL DEFAULT 0,        -- guesses, blocked at constant.OTP_MAX_ATTEMPTS
    expires_at     TIMESTAMPTZ NOT NULL,
    used_at        TIMESTAMPTZ,                        -- set once the code is used: it can't be used twice
    request_ip     VARCHAR(64),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_otp_codes_target ON otp_codes (target_hash, purpose, created_at DESC);
CREATE INDEX idx_otp_codes_created ON otp_codes (created_at); -- for the cleanup cron job

CREATE TRIGGER trg_otp_codes_updated_at BEFORE UPDATE ON otp_codes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- user_consents: proof of what each user agreed to, and when ----------
-- age_18_plus     "I am 18 or older."
-- terms_privacy   "I agree to the Terms and the Privacy Policy."
-- reference_check "rôle. may contact my former employers or managers…" (job seekers)
-- face_match      no longer asked (there is no face match step); kept in the list for rows saved before
CREATE TABLE user_consents (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    consent_type  VARCHAR(32) NOT NULL CHECK (consent_type IN ('age_18_plus', 'terms_privacy', 'reference_check', 'face_match')),
    version       VARCHAR(16) NOT NULL,                -- constant.CONSENT_VERSION at the time
    ip_address    VARCHAR(64),
    user_agent    VARCHAR(512),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- when it was accepted
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_user_consents UNIQUE (user_id, consent_type, version)
);

CREATE TRIGGER trg_user_consents_updated_at BEFORE UPDATE ON user_consents
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- verification_steps: one row per verification step a user has done ----------
-- The steps of each verification type (constant.TYPE_STEPS):
--   job seekers: institution, identity, employment, resume_docs, client_attestation, case_studies, resume
--   recruiters:  company_registration, identity, domain, work_email
-- Doing a step again (before Submit) updates its row.
-- status: submitted = the user did their part; verified = checked automatically (identity, domain, work email);
-- rejected = a check failed (e.g. a provider such as DigiLocker, when connected). There is no admin review
CREATE TABLE verification_steps (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    step_key       VARCHAR(32) NOT NULL CHECK (step_key IN (
                       'institution', 'identity', 'employment', 'resume_docs',
                       'client_attestation', 'case_studies', 'resume',
                       'company_registration', 'domain', 'work_email')),
    status         VARCHAR(16) NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'verified', 'rejected')),
    doc_type       VARCHAR(32) CHECK (doc_type IN ('id_card', 'bonafide_letter', 'graduation_certificate')), -- institution only
    business_type  VARCHAR(16) CHECK (business_type IN ('opc', 'pvt_ltd', 'llp')), -- company_registration (registered company)
    client_name    VARCHAR(128),                       -- client_attestation only
    client_email   VARCHAR(256),                       -- client_attestation only
    domain         VARCHAR(256),                       -- domain: the company domain, checked live
    work_email     VARCHAR(256),                       -- work_email: the mailbox confirmed with a code
    provider       VARCHAR(32),                        -- identity: who checked it (e.g. digilocker; dev_stub in development)
    is_active      SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted     SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_verification_steps_user_step ON verification_steps (user_id, step_key) WHERE is_deleted = 0;
-- One work email can confirm only one account
CREATE UNIQUE INDEX uq_verification_steps_work_email ON verification_steps (work_email) WHERE work_email IS NOT NULL AND is_deleted = 0;

CREATE TRIGGER trg_verification_steps_updated_at BEFORE UPDATE ON verification_steps
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- verification_documents: the files uploaded for a step ----------
-- Files are saved encrypted (AES-256-GCM, FILE_ENCRYPTION_KEY) under constant.DOCUMENT_DIR, never in the public
-- uploads/ folder, with a random name. sha256 = hash of the original file: the same file can't be used twice
-- (not for two steps, not twice in one step). Replacing a step's files marks the old rows deleted
CREATE TABLE verification_documents (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    step_id        BIGINT NOT NULL REFERENCES verification_steps (id) ON DELETE CASCADE,
    original_name  VARCHAR(256) NOT NULL,              -- the file name as uploaded (shown to the user only)
    stored_name    VARCHAR(128) NOT NULL,              -- <user_id>/<random>.bin inside constant.DOCUMENT_DIR
    file_type      VARCHAR(8)   NOT NULL CHECK (file_type IN ('pdf', 'jpg', 'png', 'doc', 'docx')),
    size_bytes     INT          NOT NULL,
    sha256         VARCHAR(64)  NOT NULL,
    is_active      SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted     SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_verification_documents_step ON verification_documents (step_id);
CREATE UNIQUE INDEX uq_verification_documents_file ON verification_documents (user_id, sha256) WHERE is_deleted = 0;

CREATE TRIGGER trg_verification_documents_updated_at BEFORE UPDATE ON verification_documents
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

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
-- "Contains" search (ILIKE '%…%') of the guest job list uses these trigram indexes
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_jobs_title_trgm ON jobs USING GIN (title gin_trgm_ops);
CREATE INDEX idx_jobs_company_trgm ON jobs USING GIN (company_name gin_trgm_ops);
CREATE INDEX idx_jobs_location_trgm ON jobs USING GIN (location gin_trgm_ops);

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

-- ---------- candidate_profiles: the profile card of a job seeker (candidate) ----------
-- One per job seeker. Built from their verification documents by a text-extraction library (source auto) or written by hand (manual).
-- draft until the job seeker presses "Save and start discovering" (published; onboarding_step → active).
-- experience = [{ title, company, start, end, is_current, from_documents }] (dates "YYYY-MM" or "YYYY"),
-- education = [{ degree, field, institution, start_year, year, from_documents }], skills = ["Figma", …].
-- from_documents = the entry is exactly what the resume says (server decides); with users.verification_status
-- verified it shows the Verified badge
CREATE TABLE candidate_profiles (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id          BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    full_name        VARCHAR(128),
    headline         VARCHAR(128),                     -- e.g. "Product Designer"
    city             VARCHAR(64),
    experience       JSONB NOT NULL DEFAULT '[]',
    education        JSONB NOT NULL DEFAULT '[]',
    skills           JSONB NOT NULL DEFAULT '[]',
    about            VARCHAR(1024),                    -- the resume's summary, or written by the job seeker
    certifications   JSONB NOT NULL DEFAULT '[]',      -- [{ name, issuer, year, from_documents }]
    projects         JSONB NOT NULL DEFAULT '[]',      -- [{ title, description, link }]
    disability       VARCHAR(256),                     -- optional, written by the job seeker only
    date_of_birth    DATE,                             -- from DigiLocker (not connected yet), read-only
    gender           VARCHAR(16) CHECK (gender IN ('female', 'male', 'non_binary', 'not_said')), -- from DigiLocker
    extracted        JSONB,                            -- what the last build read from the resume (decides from_documents)
    strengths        VARCHAR(256),                     -- written by the job seeker, never extracted
    growth_areas     VARCHAR(256),                     -- written by the job seeker, never extracted
    source           VARCHAR(8)  NOT NULL DEFAULT 'manual' CHECK (source IN ('auto', 'manual')),
    status           VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    -- Background build from the documents (config/profileBuilder.js). NULL = never built (manual card)
    build_status     VARCHAR(16) CHECK (build_status IN ('building', 'done', 'failed')),
    build_error      VARCHAR(64),                      -- language key of why the build failed
    build_started_at TIMESTAMPTZ,
    docs_hash        VARCHAR(64),                      -- SHA-256 of the documents it was built from (never read twice)
    published_at     TIMESTAMPTZ,
    is_active        SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted       SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_candidate_profiles_user ON candidate_profiles (user_id) WHERE is_deleted = 0;

CREATE TRIGGER trg_candidate_profiles_updated_at BEFORE UPDATE ON candidate_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
