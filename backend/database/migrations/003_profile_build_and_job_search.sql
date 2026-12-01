-- Run on an existing database (after 002):
--   psql -U postgres -d role_app -f database/migrations/003_profile_build_and_job_search.sql
-- (schema.sql already has these changes for new databases)

-- ---------- Profile card: built in the background with a text-extraction library (no paid API) ----------
-- build_status: NULL = never built (manual card), building = running, done = filled in, failed = see build_error.
-- docs_hash = SHA-256 of the documents it was built from: the same documents are never read twice
ALTER TABLE candidate_profiles DROP COLUMN IF EXISTS auto_build_count;
ALTER TABLE candidate_profiles ADD COLUMN build_status VARCHAR(16) CHECK (build_status IN ('building', 'done', 'failed'));
ALTER TABLE candidate_profiles ADD COLUMN build_error VARCHAR(64);       -- language key of why the build failed
ALTER TABLE candidate_profiles ADD COLUMN build_started_at TIMESTAMPTZ;
ALTER TABLE candidate_profiles ADD COLUMN docs_hash VARCHAR(64);

-- ---------- Jobs: "contains" search (ILIKE '%…%') uses trigram indexes instead of reading the whole table ----------
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_jobs_title_trgm ON jobs USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_jobs_company_trgm ON jobs USING GIN (company_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_jobs_location_trgm ON jobs USING GIN (location gin_trgm_ops);
