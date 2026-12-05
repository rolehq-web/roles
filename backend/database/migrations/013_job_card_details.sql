-- What the Discover card of a job shows besides the job itself (all optional, written on Post a job):
-- the company line ("Brand and digital agency · 24 people"), skill tags, and the honest good / hard parts of the job.
-- Run once on an existing database:  psql "<DATABASE_URL>" -f database/migrations/013_job_card_details.sql

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS company_industry VARCHAR(64);            -- "Brand and digital agency"
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS team_size        INT CHECK (team_size BETWEEN 1 AND 1000000); -- people
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS skills           JSONB NOT NULL DEFAULT '[]'; -- ["Branding", "Figma"]
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS strengths        VARCHAR(256);           -- "Small team, direct client contact"
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS growth_areas     VARCHAR(256);           -- "Fast pace, light process"
