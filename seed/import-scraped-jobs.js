/* Scraped JSON → SQL file for the role_app database.
   Usage: node seed/import-scraped-jobs.js <path-to-json>   → writes seed/scraped_jobs.sql
   1. scraped_jobs table: every field of every scraped job (naukri + indeed), as is.
   2. jobs table: naukri jobs as listings (posted by a "Scraped Jobs" employer account), so the app shows them
      through the existing /jobs/guest API. No backend code changes. Safe to run again: nothing is duplicated. */
const fs = require('fs');
const path = require('path');

const src = process.argv[2];
if (!src) { console.error('Usage: node seed/import-scraped-jobs.js <file.json>'); process.exit(1); }
const data = JSON.parse(fs.readFileSync(src, 'utf8'));

const q = (v) => (v === null || v === undefined || v === '' ? 'NULL' : "'" + String(v).replace(/'/g, "''") + "'");
const cut = (s, n) => String(s || '').trim().slice(0, n);

function postedAt(p) {
  const m = String(p || '').match(/(\d+)\+?\s*(day|week|month|hour)/i), now = Date.now();
  if (!m) return new Date(now).toISOString();
  const mult = { hour: 3600e3, day: 864e5, week: 7 * 864e5, month: 30 * 864e5 }[m[2].toLowerCase()];
  return new Date(now - Number(m[1]) * mult).toISOString();
}
function salary(s) {
  s = String(s || '');
  let m = s.match(/([\d.]+)\s*-\s*([\d.]+)\s*Lacs/i);
  if (m) return [Math.round(m[1] * 1e5), Math.round(m[2] * 1e5)];
  m = s.match(/([\d.]+)\s*Lacs/i);
  if (m) return [Math.round(m[1] * 1e5), Math.round(m[1] * 1e5)];
  const n = (s.match(/[\d,]+/g) || []).map((x) => Number(x.replace(/,/g, ''))).filter(Boolean);
  if (!n.length) return [null, null];
  const k = /month/i.test(s) ? 12 : 1;
  return [n[0] * k, (n[1] || n[0]) * k];
}
function jobType(j) {
  const t = (j.title + ' ' + (j.job_type || '')).toLowerCase();
  if (/intern/.test(t)) return 'internship';
  if (/part[\s-]?time/.test(t)) return 'part_time';
  if (/freelanc/.test(t)) return 'freelance';
  return 'full_time';
}
// "2-5 Yrs" → [2, 5]; anything else → not stated
function experience(e) {
  const m = String(e || '').match(/(\d{1,2})\s*-\s*(\d{1,2})\s*Yrs/i);
  return m && Number(m[2]) >= Number(m[1]) ? [Number(m[1]), Number(m[2])] : [null, null];
}
function workMode(l) { return /remote/i.test(l) ? 'remote' : /hybrid/i.test(l) ? 'hybrid' : 'onsite'; }

let sql = `-- Generated from ${path.basename(src)} on ${new Date().toISOString()}
BEGIN;

CREATE TABLE IF NOT EXISTS scraped_jobs (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source          varchar(16)  NOT NULL,
  title           varchar(256),
  company         varchar(256),
  experience      varchar(64),
  salary          varchar(128),
  location        varchar(512),
  posted          varchar(64),
  job_type        varchar(64),
  skills          text,
  job_description text,
  link            varchar(1024),
  company_rating  numeric(3,1),
  company_reviews varchar(64),
  company_page    varchar(1024),
  job_id          bigint REFERENCES jobs(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_scraped_jobs_link ON scraped_jobs (link) WHERE link IS NOT NULL;

-- employer account that owns the imported listings (cannot log in: password hash is not a real hash)
INSERT INTO users (role, full_name, email, country_code, mobile_number, password_hash, onboarding_step, company_type, verification_completed_at)
SELECT 'employer', 'Scraped Jobs', 'scraped-jobs@role.local', '+91', '0000000000', repeat('x', 64), 'active', 'registered_company', now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0);

`;

let nJobs = 0, nRaw = 0;
for (const j of data.naukri || []) {
  if (!j.title) continue;
  const [smin, smax] = salary(j.salary);
  const [emin, emax] = experience(j.experience);
  const desc = cut([
    j.job_description,
    j.experience && 'Experience: ' + j.experience,
    j.salary && 'Salary: ' + j.salary,
    j.skills && 'Skills: ' + j.skills,
    j.link && 'Source: ' + j.link,
  ].filter(Boolean).join('\n'), 4096).padEnd(10, '.');
  const rating = j.company_rating === '' ? null : j.company_rating;
  // raw row + listing, only when this link is new
  sql += `WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', ${q(cut(j.title, 256))}, ${q(cut(j.company, 256))}, ${q(cut(j.experience, 64))}, ${q(cut(j.salary, 128))}, ${q(cut(j.location, 512))}, ${q(cut(j.posted, 64))}, ${q(j.skills)}, ${q(j.job_description)}, ${q(j.link)}, ${rating === null ? 'NULL' : Number(rating)}, ${q(j.company_reviews)}, ${q(j.company_page)})
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, experience_min, experience_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), ${q(cut(j.title, 128))}, ${q(cut(j.company || 'Company', 128))}, ${q(cut(j.location || 'India', 128))}, '${jobType(j)}', '${workMode(j.location)}', ${smin ?? 'NULL'}, ${smax ?? 'NULL'}, ${emin ?? 'NULL'}, ${emax ?? 'NULL'}, ${q(desc)}, '${postedAt(j.posted)}'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
`;
  nJobs++;
}
// indeed rows have no title / link: stored raw only, not listed
for (const j of data.indeed || []) {
  sql += `INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', ${q(cut(j.title, 256))}, ${q(cut(j.company, 256))}, ${q(cut(j.salary, 128))}, ${q(cut(j.location, 512))}, ${q(cut(j.job_type, 64))}, ${q(j.job_description)}
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM ${q(cut(j.company, 256))} AND location IS NOT DISTINCT FROM ${q(cut(j.location, 512))});
`;
  nRaw++;
}
sql += '\nCOMMIT;\n';

const out = path.join(__dirname, 'scraped_jobs.sql');
fs.writeFileSync(out, sql);
console.log(`Wrote ${out}: ${nJobs} naukri jobs (listed in the app), ${nRaw} indeed rows (stored only).`);
