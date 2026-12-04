-- Run on an existing database (after 005):
--   psql -U postgres -d role_app -f database/migrations/006_resumes_and_ghost_mode.sql
-- (schema.sql already has these changes for new databases)

-- ---------- Ghost mode (Account → Settings) ----------
-- Job seekers: hidden from every deck. Recruiters: not hiring right now
ALTER TABLE users ADD COLUMN IF NOT EXISTS ghost_mode SMALLINT NOT NULL DEFAULT 0 CHECK (ghost_mode IN (0, 1));

-- ---------- candidate_resumes: a job seeker's saved resumes (Account → Resumes) ----------
-- Saved encrypted under constant.DOCUMENT_DIR like verification documents. The resume files of verification
-- (constant.RESUMES.IMPORT_STEPS) are copied in once (document_id); a deleted copy is never copied in again.
-- One default per job seeker: the one recruiters see unless the job seeker picks another
CREATE TABLE IF NOT EXISTS candidate_resumes (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name           VARCHAR(64)  NOT NULL,              -- given by the job seeker, e.g. "Product Design: Senior"
    tags           JSONB NOT NULL DEFAULT '[]',        -- ["Product Design", "Figma"]
    original_name  VARCHAR(256) NOT NULL,
    stored_name    VARCHAR(128) NOT NULL,              -- <user_id>/<random>.bin inside constant.DOCUMENT_DIR
    file_type      VARCHAR(8)   NOT NULL CHECK (file_type IN ('pdf', 'doc', 'docx')),
    size_bytes     INT          NOT NULL,
    sha256         VARCHAR(64)  NOT NULL,
    document_id    BIGINT REFERENCES verification_documents (id) ON DELETE SET NULL, -- copied from verification
    is_default     SMALLINT NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    is_active      SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted     SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_candidate_resumes_user ON candidate_resumes (user_id) WHERE is_deleted = 0;
CREATE UNIQUE INDEX IF NOT EXISTS uq_candidate_resumes_file ON candidate_resumes (user_id, sha256) WHERE is_deleted = 0;
CREATE UNIQUE INDEX IF NOT EXISTS uq_candidate_resumes_default ON candidate_resumes (user_id) WHERE is_default = 1 AND is_deleted = 0;

DROP TRIGGER IF EXISTS trg_candidate_resumes_updated_at ON candidate_resumes;
CREATE TRIGGER trg_candidate_resumes_updated_at BEFORE UPDATE ON candidate_resumes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
