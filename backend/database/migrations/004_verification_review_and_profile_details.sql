-- Run on an existing database (after 003):
--   psql -U postgres -d role_app -f database/migrations/004_verification_review_and_profile_details.sql
-- (schema.sql already has these changes for new databases)

-- ---------- Verification review: up to 7 days after Submit ----------
-- The user uses the app while the documents are checked (pending). verified → entries from the documents get the
-- Verified badge. failed → the user can't log in or use any API (scripts/reviewVerification.js decides, until an
-- admin panel exists)
ALTER TABLE users ADD COLUMN verification_status VARCHAR(16) CHECK (verification_status IN ('pending', 'verified', 'failed'));
ALTER TABLE users ADD COLUMN verification_due_at TIMESTAMPTZ;           -- Submit + constant.VERIFICATION_REVIEW_DAYS
ALTER TABLE users ADD COLUMN verification_decided_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN verification_failed_reason VARCHAR(256);   -- shown to the user when they try to log in

-- Users who already pressed Submit are now waiting for the check
UPDATE users SET verification_status = 'pending', verification_due_at = verification_completed_at + INTERVAL '7 days'
WHERE verification_completed_at IS NOT NULL AND verification_status IS NULL;

-- ---------- Profile card: more details ----------
-- certifications = [{ name, issuer, year, from_documents }], projects = [{ title, description, link }].
-- experience / education / certification entries carry from_documents: true when the entry is exactly what the
-- resume says (worked out by the server from `extracted`, the last build's result, never trusted from the app).
-- date_of_birth / gender come from DigiLocker (not connected yet): read-only for the job seeker
ALTER TABLE candidate_profiles ADD COLUMN about VARCHAR(1024);
ALTER TABLE candidate_profiles ADD COLUMN certifications JSONB NOT NULL DEFAULT '[]';
ALTER TABLE candidate_profiles ADD COLUMN projects JSONB NOT NULL DEFAULT '[]';
ALTER TABLE candidate_profiles ADD COLUMN disability VARCHAR(256);       -- optional, written by the job seeker only
ALTER TABLE candidate_profiles ADD COLUMN date_of_birth DATE;
ALTER TABLE candidate_profiles ADD COLUMN gender VARCHAR(16) CHECK (gender IN ('female', 'male', 'non_binary', 'not_said'));
ALTER TABLE candidate_profiles ADD COLUMN extracted JSONB;              -- what the last build read from the resume
