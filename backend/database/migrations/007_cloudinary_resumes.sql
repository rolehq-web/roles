-- Run on an existing database (after 006):
--   psql -U postgres -d role_app -f database/migrations/007_cloudinary_resumes.sql
-- (schema.sql already has these changes for new databases)

-- ---------- Resumes uploaded on the Resumes page are kept on Cloudinary ----------
-- storage local = encrypted file on this server (stored_name; copied from verification),
-- cloudinary = uploaded by the browser to Cloudinary (cloudinary_public_id, file_url; authenticated, never public)
ALTER TABLE candidate_resumes ALTER COLUMN stored_name DROP NOT NULL;
ALTER TABLE candidate_resumes ADD COLUMN IF NOT EXISTS storage VARCHAR(16) NOT NULL DEFAULT 'local'
    CHECK (storage IN ('local', 'cloudinary'));
ALTER TABLE candidate_resumes ADD COLUMN IF NOT EXISTS cloudinary_public_id VARCHAR(256);
ALTER TABLE candidate_resumes ADD COLUMN IF NOT EXISTS file_url VARCHAR(512);
ALTER TABLE candidate_resumes DROP CONSTRAINT IF EXISTS candidate_resumes_storage_file;
ALTER TABLE candidate_resumes ADD CONSTRAINT candidate_resumes_storage_file CHECK (
    (storage = 'local' AND stored_name IS NOT NULL) OR (storage = 'cloudinary' AND cloudinary_public_id IS NOT NULL));

-- One Cloudinary upload is saved once
CREATE UNIQUE INDEX IF NOT EXISTS uq_candidate_resumes_cloudinary ON candidate_resumes (cloudinary_public_id)
    WHERE cloudinary_public_id IS NOT NULL AND is_deleted = 0;
