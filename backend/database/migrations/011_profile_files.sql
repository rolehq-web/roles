-- Run on an existing database (after 010):
--   psql -U postgres -d role_app -f database/migrations/011_profile_files.sql
-- (schema.sql already has these changes for new databases)

-- ---------- profile_files: files a job seeker attaches to their card ----------
-- purpose proof = proof for an experience / education / certification entry ("Add proof"; checked by the team);
-- project = a case study, project or research paper. Kept on Cloudinary in profiles/<user id> (private), or encrypted
-- under DOCUMENT_DIR until Cloudinary is set up. The card's JSON points at them: entry.proof_file_id, project.file_id
CREATE TABLE IF NOT EXISTS profile_files (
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
CREATE INDEX IF NOT EXISTS idx_profile_files_user ON profile_files (user_id) WHERE is_deleted = 0;
DROP TRIGGER IF EXISTS trg_profile_files_updated_at ON profile_files;
CREATE TRIGGER trg_profile_files_updated_at BEFORE UPDATE ON profile_files FOR EACH ROW EXECUTE FUNCTION set_updated_at();
