-- Run on an existing database (after 007):
--   psql -U postgres -d role_app -f database/migrations/008_job_experience.sql
-- (schema.sql already has these changes for new databases)

-- ---------- Years of experience a job asks for (the jobs page "Min yrs – Max yrs" filter) ----------
-- NULL = not stated. A job matches a search when its range reaches into the range asked for
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS experience_min SMALLINT CHECK (experience_min BETWEEN 0 AND 50);
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS experience_max SMALLINT CHECK (experience_max BETWEEN 0 AND 50);
ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_experience_range;
ALTER TABLE jobs ADD CONSTRAINT jobs_experience_range CHECK (
    experience_min IS NULL OR experience_max IS NULL OR experience_max >= experience_min);

-- Imported jobs (seed/import-scraped-jobs.js) have "Experience: 2-5 Yrs" in their description
UPDATE jobs
SET experience_min = (regexp_match(description, 'Experience:\s*(\d{1,2})\s*-\s*(\d{1,2})\s*Yrs', 'i'))[1]::smallint,
    experience_max = (regexp_match(description, 'Experience:\s*(\d{1,2})\s*-\s*(\d{1,2})\s*Yrs', 'i'))[2]::smallint
WHERE experience_min IS NULL
  AND description ~* 'Experience:\s*\d{1,2}\s*-\s*\d{1,2}\s*Yrs'
  AND (regexp_match(description, 'Experience:\s*(\d{1,2})\s*-\s*(\d{1,2})\s*Yrs', 'i'))[2]::int
      >= (regexp_match(description, 'Experience:\s*(\d{1,2})\s*-\s*(\d{1,2})\s*Yrs', 'i'))[1]::int;

-- "Experience: low to high"
CREATE INDEX IF NOT EXISTS idx_jobs_experience ON jobs (experience_min, experience_max) WHERE is_active = 1 AND is_deleted = 0;
