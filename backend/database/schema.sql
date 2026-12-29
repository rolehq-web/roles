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

    -- Account → Settings: job seekers hidden from every deck / recruiters not hiring right now
    ghost_mode          SMALLINT NOT NULL DEFAULT 0 CHECK (ghost_mode IN (0, 1)),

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
    experience_min SMALLINT CHECK (experience_min BETWEEN 0 AND 50), -- years asked for, optional (NULL = not stated)
    experience_max SMALLINT CHECK (experience_max BETWEEN 0 AND 50),
    description   VARCHAR(4096) NOT NULL,
    -- The Discover card (optional, migration 013): company line, skill tags, the good / hard parts of the job
    company_industry VARCHAR(64),                                   -- "Brand and digital agency"
    team_size     INT CHECK (team_size BETWEEN 1 AND 1000000),     -- "24 people"
    skills        JSONB NOT NULL DEFAULT '[]',                     -- ["Branding", "Figma"]
    strengths     VARCHAR(256),
    growth_areas  VARCHAR(256),
    is_active     SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted    SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_max >= salary_min),
    CONSTRAINT jobs_experience_range CHECK (experience_min IS NULL OR experience_max IS NULL OR experience_max >= experience_min)
);

-- The listing: open jobs, newest first
CREATE INDEX idx_jobs_listed ON jobs (created_at DESC) WHERE is_active = 1 AND is_deleted = 0;
CREATE INDEX idx_jobs_employer ON jobs (employer_id);
CREATE INDEX idx_jobs_experience ON jobs (experience_min, experience_max) WHERE is_active = 1 AND is_deleted = 0;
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
    date_of_birth    DATE,                             -- from the Aadhaar shared in DigiLocker (identity step), read-only
    gender           VARCHAR(16) CHECK (gender IN ('female', 'male', 'non_binary', 'not_said')), -- the job seeker's pick (not_said = Prefer not to say)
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

-- ---------- candidate_resumes: a job seeker's saved resumes (Account → Resumes) ----------
-- Resumes uploaded on the Resumes page are on Cloudinary (storage cloudinary, authenticated: never public). The resume
-- files of verification (constant.RESUMES.IMPORT_STEPS) are copied in once, encrypted on this server like verification
-- documents (storage local, document_id); a deleted copy is never copied in again.
-- One default per job seeker: the one recruiters see unless the job seeker picks another
CREATE TABLE candidate_resumes (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name           VARCHAR(64)  NOT NULL,              -- given by the job seeker, e.g. "Product Design: Senior"
    tags           JSONB NOT NULL DEFAULT '[]',        -- ["Product Design", "Figma"]
    original_name  VARCHAR(256) NOT NULL,
    -- local = encrypted file on this server (copied from verification), cloudinary = uploaded on the Resumes page
    storage        VARCHAR(16)  NOT NULL DEFAULT 'local' CHECK (storage IN ('local', 'cloudinary')),
    stored_name    VARCHAR(128),                       -- local: <user_id>/<random>.bin inside constant.DOCUMENT_DIR
    cloudinary_public_id VARCHAR(256),                 -- cloudinary: resumes/<user_id>/<random>.<ext> (authenticated)
    file_url       VARCHAR(512),                       -- cloudinary: the file's link (opens only with a signature)
    file_type      VARCHAR(8)   NOT NULL CHECK (file_type IN ('pdf', 'doc', 'docx')),
    size_bytes     INT          NOT NULL,
    sha256         VARCHAR(64)  NOT NULL,
    document_id    BIGINT REFERENCES verification_documents (id) ON DELETE SET NULL, -- copied from verification
    is_default     SMALLINT NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    is_active      SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted     SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT candidate_resumes_storage_file CHECK (
        (storage = 'local' AND stored_name IS NOT NULL) OR (storage = 'cloudinary' AND cloudinary_public_id IS NOT NULL))
);

CREATE INDEX idx_candidate_resumes_user ON candidate_resumes (user_id) WHERE is_deleted = 0;
CREATE UNIQUE INDEX uq_candidate_resumes_file ON candidate_resumes (user_id, sha256) WHERE is_deleted = 0;
CREATE UNIQUE INDEX uq_candidate_resumes_default ON candidate_resumes (user_id) WHERE is_default = 1 AND is_deleted = 0;
CREATE UNIQUE INDEX uq_candidate_resumes_cloudinary ON candidate_resumes (cloudinary_public_id)
    WHERE cloudinary_public_id IS NOT NULL AND is_deleted = 0;

CREATE TRIGGER trg_candidate_resumes_updated_at BEFORE UPDATE ON candidate_resumes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ========== Matching ==========
-- Discover → request → match. Job seekers swipe on jobs; recruiters swipe on job seekers for one of their jobs.
-- Every row is about one job seeker and one job (the recruiter is the job's owner).

-- ---------- swipes: a card passed (swiped left). Never shown again in that deck; "Rejected" can undo it ----------
-- by_role candidate = the job seeker passed the job; employer = the recruiter passed the job seeker for that job
CREATE TABLE swipes (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    candidate_id  BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    job_id        BIGINT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    by_role       VARCHAR(16) NOT NULL CHECK (by_role IN ('candidate', 'employer')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX uq_swipes ON swipes (candidate_id, job_id, by_role);
CREATE INDEX idx_swipes_job ON swipes (job_id, by_role);
CREATE TRIGGER trg_swipes_updated_at BEFORE UPDATE ON swipes FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- match_requests: a request (swiped right / "Send a request") ----------
-- from_role candidate = the job seeker asked the job's recruiter; employer = the recruiter asked the job seeker.
-- pending until the other side answers or expires_at (constant.MATCHING.REQUEST_DAYS) passes: then expired.
-- Both sides asking for the same job = a match at once. One live request per job seeker and job
CREATE TABLE match_requests (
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
CREATE UNIQUE INDEX uq_match_requests_live ON match_requests (candidate_id, job_id) WHERE status IN ('pending', 'accepted');
CREATE INDEX idx_match_requests_candidate ON match_requests (candidate_id, status);
CREATE INDEX idx_match_requests_employer ON match_requests (employer_id, status);
CREATE INDEX idx_match_requests_expiry ON match_requests (expires_at) WHERE status = 'pending';
CREATE TRIGGER trg_match_requests_updated_at BEFORE UPDATE ON match_requests FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- matches: a request was accepted. Names, contact details and the resume open up for both sides ----------
CREATE TABLE matches (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    candidate_id  BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    employer_id   BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    job_id        BIGINT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    request_id    BIGINT REFERENCES match_requests (id) ON DELETE SET NULL,
    fit_score     SMALLINT CHECK (fit_score BETWEEN 0 AND 100),
    -- hired = marked hired (the chat stays open); closed = Not selected (read-only) or the other account is gone
    status        VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'hired')),
    -- Chat: the thread's last message, and how far each side has read (unread = the other side's messages after it)
    last_message_id   BIGINT,
    last_message_at   TIMESTAMPTZ,
    candidate_read_id BIGINT NOT NULL DEFAULT 0,
    employer_read_id  BIGINT NOT NULL DEFAULT 0,
    is_active     SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted    SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),  -- when they matched
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX uq_matches_pair ON matches (candidate_id, job_id) WHERE is_deleted = 0;
CREATE INDEX idx_matches_employer ON matches (employer_id) WHERE is_deleted = 0;
CREATE TRIGGER trg_matches_updated_at BEFORE UPDATE ON matches FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX idx_matches_candidate_chat ON matches (candidate_id, last_message_at DESC NULLS LAST) WHERE is_deleted = 0;
CREATE INDEX idx_matches_employer_chat ON matches (employer_id, last_message_at DESC NULLS LAST) WHERE is_deleted = 0;

-- ========== Chat (one thread per match) ==========
-- ---------- chat_messages ----------
-- file: kept like resumes (Cloudinary "chats/<match id>", authenticated; or encrypted under DOCUMENT_DIR when
-- Cloudinary is not set up). resume = the sender's default resume at the time it is opened (job seekers only)
CREATE TABLE chat_messages (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    match_id             BIGINT NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
    sender_id            BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- event = a note written by rôle.: body hired | not_hired | confirmed | meeting_proposed:<id> | meeting_confirmed:<id>
    kind                 VARCHAR(8) NOT NULL CHECK (kind IN ('text', 'file', 'resume', 'event')),
    body                 VARCHAR(2000),                 -- text, or the event
    file_name            VARCHAR(256),
    file_type            VARCHAR(8) CHECK (file_type IN ('pdf', 'jpg', 'png', 'doc', 'docx')),
    file_size            INT,
    storage              VARCHAR(16) CHECK (storage IN ('local', 'cloudinary')),
    stored_name          VARCHAR(128),
    cloudinary_public_id VARCHAR(256),
    is_deleted           SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chat_messages_content CHECK (
        (kind IN ('text', 'event') AND body IS NOT NULL)
        OR (kind = 'file' AND file_name IS NOT NULL AND (stored_name IS NOT NULL OR cloudinary_public_id IS NOT NULL))
        OR kind = 'resume')
);
-- A thread page (newest first, or newer than an id) and the unread count both walk this index
CREATE INDEX idx_chat_messages_match ON chat_messages (match_id, id);
CREATE TRIGGER trg_chat_messages_updated_at BEFORE UPDATE ON chat_messages FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- meetings: the recruiter sends date and time options in a chat, the job seeker picks one ----------
-- options = [{ "date": "2026-12-10", "times": ["10:00", "14:00"] }] (India time). starts_at = the slot picked
CREATE TABLE meetings (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    match_id      BIGINT NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
    proposed_by   BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    options       JSONB NOT NULL,
    status        VARCHAR(16) NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'confirmed')),
    starts_at     TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_meetings_match ON meetings (match_id);
CREATE TRIGGER trg_meetings_updated_at BEFORE UPDATE ON meetings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- profile_files: files a job seeker attaches to their card ----------
-- purpose proof = proof for an experience / education / certification entry ("Add proof"; checked by the team);
-- project = a case study, project or research paper. Kept on Cloudinary in profiles/<user id> (private), or encrypted
-- under DOCUMENT_DIR until Cloudinary is set up. The card's JSON points at them: entry.proof_file_id, project.file_id
CREATE TABLE profile_files (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id              BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    purpose              VARCHAR(8) NOT NULL CHECK (purpose IN ('proof', 'project')),
    original_name        VARCHAR(256) NOT NULL,
    file_type            VARCHAR(8) NOT NULL CHECK (file_type IN ('pdf', 'jpg', 'png', 'doc', 'docx')),
    size_bytes           INT NOT NULL,
    storage              VARCHAR(16) NOT NULL CHECK (storage IN ('local', 'cloudinary')),
    stored_name          VARCHAR(128),
    cloudinary_public_id VARCHAR(256),
    is_deleted           SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT profile_files_where CHECK (stored_name IS NOT NULL OR cloudinary_public_id IS NOT NULL)
);
CREATE INDEX idx_profile_files_user ON profile_files (user_id) WHERE is_deleted = 0;
CREATE TRIGGER trg_profile_files_updated_at BEFORE UPDATE ON profile_files FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- reports: "Report this account" ----------
-- A job card reports the job's recruiter (job_id kept for context); a job seeker card reports that job seeker.
-- From the Help center there may be no account (reported_user_id NULL). The team reviews them (status)
CREATE TABLE reports (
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
CREATE UNIQUE INDEX uq_reports_open ON reports (reporter_id, reported_user_id) WHERE status = 'open' AND reported_user_id IS NOT NULL;
CREATE INDEX idx_reports_status ON reports (status, created_at DESC);
CREATE TRIGGER trg_reports_updated_at BEFORE UPDATE ON reports FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- saved_jobs: a job seeker saved a job (Jobs → Saved), the same on every device ----------
CREATE TABLE saved_jobs (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    candidate_id  BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    job_id        BIGINT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX uq_saved_jobs ON saved_jobs (candidate_id, job_id);
