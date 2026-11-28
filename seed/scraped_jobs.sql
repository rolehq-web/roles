-- Generated from scraped_data_20261128_155158.json on 2026-11-28T10:36:52.972Z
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

WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Capgemini', '4-9 Yrs', NULL, 'Hybrid - Delhi / NCR, Chennai, Mumbai (All Areas)', '3 weeks ago', 'Data Visualization, Data analysis, Data analytics, Analysis, SQL, Tableau, Analytics, Power Bi', 'Required Skills & Qualifications: . Bachelors degree in Data Science, Statistics, Compu...', 'https://www.naukri.com/job-listings-data-analyst-capgemini-chennai-delhi-ncr-mumbai-all-areas-4-to-9-years-021225014173', 3.6, '61217 Reviews', 'https://www.naukri.com/capgemini-jobs-careers-649')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Capgemini', 'Hybrid - Delhi / NCR, Chennai, Mumbai (All Areas)', 'full_time', 'hybrid', NULL, NULL, 'Required Skills & Qualifications: . Bachelors degree in Data Science, Statistics, Compu...
Experience: 4-9 Yrs
Skills: Data Visualization, Data analysis, Data analytics, Analysis, SQL, Tableau, Analytics, Power Bi
Source: https://www.naukri.com/job-listings-data-analyst-capgemini-chennai-delhi-ncr-mumbai-all-areas-4-to-9-years-021225014173', '2026-11-07T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Procurement Data Analyst', 'G4S', '2-5 Yrs', '7-9 Lacs PA', 'Remote', '2 days ago', 'Power Bi, Looker, Procurement management, Google Sheets, Procurement, SAP, Management, Excel', 'Purpose of the role:The ESS Procurement Data Analyst will be responsible for ESS (Elect...', 'https://www.naukri.com/job-listings-procurement-data-analyst-g4s-gurugram-2-to-5-years-140526019457', 4, '3080 Reviews', 'https://www.naukri.com/g4s-jobs-careers-114809')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Procurement Data Analyst', 'G4S', 'Remote', 'full_time', 'remote', 700000, 900000, 'Purpose of the role:The ESS Procurement Data Analyst will be responsible for ESS (Elect...
Experience: 2-5 Yrs
Salary: 7-9 Lacs PA
Skills: Power Bi, Looker, Procurement management, Google Sheets, Procurement, SAP, Management, Excel
Source: https://www.naukri.com/job-listings-procurement-data-analyst-g4s-gurugram-2-to-5-years-140526019457', '2026-11-26T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Square Yards', '2-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'tableau, CSS, jQuery, Google Analytics, MySQL, Javascript, power bi, HTML', 'Experience with Google tag management solutions . Should have hands in MySQL . Intermed...', 'https://www.naukri.com/job-listings-data-analyst-square-yards-gurugram-2-to-5-years-270723500414', 3.5, '3413 Reviews', 'https://www.naukri.com/square-yards-jobs-careers-1046798')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Square Yards', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Experience with Google tag management solutions . Should have hands in MySQL . Intermed...
Experience: 2-5 Yrs
Skills: tableau, CSS, jQuery, Google Analytics, MySQL, Javascript, power bi, HTML
Source: https://www.naukri.com/job-listings-data-analyst-square-yards-gurugram-2-to-5-years-270723500414', '2026-11-07T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Magic Bus', '3-8 Yrs', NULL, 'Noida', '3+ weeks ago', 'data analysis, data management, dashboard development, data mining, presentation skills, pivot table, vlookup, analysis', 'Minimum requirement is Graduation . Tech support to the Operations team . Tech platform...', 'https://www.naukri.com/job-listings-data-analyst-magic-bus-noida-3-to-8-years-280125500558', 3.8, '847 Reviews', 'https://www.naukri.com/magic-bus-jobs-careers-8056')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Magic Bus', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Minimum requirement is Graduation . Tech support to the Operations team . Tech platform...
Experience: 3-8 Yrs
Skills: data analysis, data management, dashboard development, data mining, presentation skills, pivot table, vlookup, analysis
Source: https://www.naukri.com/job-listings-data-analyst-magic-bus-noida-3-to-8-years-280125500558', '2026-11-07T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Wipro', '3-8 Yrs', NULL, 'Gurugram', '6 days ago', 'HRO, Data, Data analysis', 'Any Graduate (Engineering / Computer Science / Mathematics / Statistics preferred)Hands...', 'https://www.naukri.com/job-listings-data-analyst-wipro-limited-gurugram-3-to-8-years-221126001064', 3.6, '73340 Reviews', 'https://www.naukri.com/wipro-jobs-careers-1384')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Wipro', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Any Graduate (Engineering / Computer Science / Mathematics / Statistics preferred)Hands...
Experience: 3-8 Yrs
Skills: HRO, Data, Data analysis
Source: https://www.naukri.com/job-listings-data-analyst-wipro-limited-gurugram-3-to-8-years-221126001064', '2026-11-22T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'AI Data Analyst', 'Job Excel', '0-3 Yrs', NULL, 'Delhi / NCR', '1 week ago', 'Data analysis, Artificial Intelligence, Data analytics, Engineering, Advanced Analytics, MIS, Analytics, Ai Platform', 'Deploy AI tools, analyze sales/marketing data, build MIS dashboards, manage large datas...', 'https://www.naukri.com/job-listings-ai-data-analyst-excel-delhi-ncr-0-to-3-years-201126920119', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'AI Data Analyst', 'Job Excel', 'Delhi / NCR', 'full_time', 'onsite', NULL, NULL, 'Deploy AI tools, analyze sales/marketing data, build MIS dashboards, manage large datas...
Experience: 0-3 Yrs
Skills: Data analysis, Artificial Intelligence, Data analytics, Engineering, Advanced Analytics, MIS, Analytics, Ai Platform
Source: https://www.naukri.com/job-listings-ai-data-analyst-excel-delhi-ncr-0-to-3-years-201126920119', '2026-11-21T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Magic Infomedia', '0-2 Yrs', NULL, 'New Delhi', '1 week ago', 'Google, Word, Analysis, Excel, Monthly reports, Data, Google Apps Script, Reporting', 'Full Time Basic knowledge of MS Excel and MS Word. . Understanding of data analysis and...', 'https://www.naukri.com/job-listings-data-analyst-magic-infomedia-new-delhi-0-to-2-years-191126502427', NULL, NULL, 'https://www.naukri.com/magic-infomedia-jobs-careers-1969864')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Magic Infomedia', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Full Time Basic knowledge of MS Excel and MS Word. . Understanding of data analysis and...
Experience: 0-2 Yrs
Skills: Google, Word, Analysis, Excel, Monthly reports, Data, Google Apps Script, Reporting
Source: https://www.naukri.com/job-listings-data-analyst-magic-infomedia-new-delhi-0-to-2-years-191126502427', '2026-11-21T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Talentstream', '2-6 Yrs', '15-25 Lacs PA', 'Remote', '1 week ago', 'Data analysis, Python, Data analytics, SQL, Excel, Analytics, Data', 'Experience with regression, forecasting, and machine learning modelsExperience as a Dat...', 'https://www.naukri.com/job-listings-data-analyst-talentstream-gurugram-2-to-6-years-201126014026', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Talentstream', 'Remote', 'full_time', 'remote', 1500000, 2500000, 'Experience with regression, forecasting, and machine learning modelsExperience as a Dat...
Experience: 2-6 Yrs
Salary: 15-25 Lacs PA
Skills: Data analysis, Python, Data analytics, SQL, Excel, Analytics, Data
Source: https://www.naukri.com/job-listings-data-analyst-talentstream-gurugram-2-to-6-years-201126014026', '2026-11-21T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Bootminds System', '2-3 Yrs', NULL, 'Greater Noida', '1 day ago', 'Data analysis, Python, Automation, Workflow, SLA, Data Profiling, JIRA, SQL', 'Git / GitLab. Python experience - most new automation and processing will be based in P...', 'https://www.naukri.com/job-listings-data-analyst-bootminds-system-greater-noida-2-to-3-years-271126500222', NULL, NULL, 'https://www.naukri.com/bootminds-system-jobs-careers-3415872')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Bootminds System', 'Greater Noida', 'full_time', 'onsite', NULL, NULL, 'Git / GitLab. Python experience - most new automation and processing will be based in P...
Experience: 2-3 Yrs
Skills: Data analysis, Python, Automation, Workflow, SLA, Data Profiling, JIRA, SQL
Source: https://www.naukri.com/job-listings-data-analyst-bootminds-system-greater-noida-2-to-3-years-271126500222', '2026-11-27T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'WebBee', '3-5 Yrs', NULL, 'Noida(Sector 62)', '2 weeks ago', 'Power Bi, Tableau, Analysis, Data Visualization, SQL, Data, Bi, Data analysis', 'Preferred candidate profile . Bachelors degree in computer science, Information Technol...', 'https://www.naukri.com/job-listings-data-analyst-webbee-noida-3-to-5-years-131126031592', 3.7, '92 Reviews', 'https://www.naukri.com/webbee-jobs-careers-96777')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'WebBee', 'Noida(Sector 62)', 'full_time', 'onsite', NULL, NULL, 'Preferred candidate profile . Bachelors degree in computer science, Information Technol...
Experience: 3-5 Yrs
Skills: Power Bi, Tableau, Analysis, Data Visualization, SQL, Data, Bi, Data analysis
Source: https://www.naukri.com/job-listings-data-analyst-webbee-noida-3-to-5-years-131126031592', '2026-11-14T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'National Institute of Electronics and Information Technology', '5-7 Yrs', NULL, 'New Delhi', '2 days ago', 'Data integration, R, Tableau, Analysis, Data Visualization, MySQL, Data, Python', 'Create customized reports & dashboards as per requirementEssential Qualification . BE /...', 'https://www.naukri.com/job-listings-data-analyst-national-institute-of-electronics-and-information-technology-new-delhi-5-to-7-years-251126932030', 4.1, '300 Reviews', 'https://www.naukri.com/national-institute-of-electronics-information-technology-nielit-jobs-careers-125786366')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'National Institute of Electronics and Information Technology', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Create customized reports & dashboards as per requirementEssential Qualification . BE /...
Experience: 5-7 Yrs
Skills: Data integration, R, Tableau, Analysis, Data Visualization, MySQL, Data, Python
Source: https://www.naukri.com/job-listings-data-analyst-national-institute-of-electronics-and-information-technology-new-delhi-5-to-7-years-251126932030', '2026-11-26T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Client of Markmakers', '0-3 Yrs', NULL, 'Remote', '4 days ago', 'Statistical Modeling, Python, SQL, Data Analysis, Data Analytics, Analytics, Analysis, Modeling', 'Develop, automate, and maintain MI reports and dashboards using relevant tools (Advance...', 'https://www.naukri.com/job-listings-data-analyst-mark-makers-consultancy-services-gurugram-0-to-3-years-160626032383', NULL, NULL, 'https://www.naukri.com/client-of-markmakers-jobs-careers-1704484')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Client of Markmakers', 'Remote', 'full_time', 'remote', NULL, NULL, 'Develop, automate, and maintain MI reports and dashboards using relevant tools (Advance...
Experience: 0-3 Yrs
Skills: Statistical Modeling, Python, SQL, Data Analysis, Data Analytics, Analytics, Analysis, Modeling
Source: https://www.naukri.com/job-listings-data-analyst-mark-makers-consultancy-services-gurugram-0-to-3-years-160626032383', '2026-11-24T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst -Salesforce', 'Symbiosis Management Consultants', '3-8 Yrs', NULL, 'New Delhi', '1 day ago', 'Power Bi, Salesforce, Analysis, Bi, Data analysis, Data', 'Experience with statistical analysis and machine learning techniques. . Please note tha...', 'https://www.naukri.com/job-listings-data-analyst-salesforce-symbiosis-management-consultants-new-delhi-3-to-8-years-271126940189', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst -Salesforce', 'Symbiosis Management Consultants', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Experience with statistical analysis and machine learning techniques. . Please note tha...
Experience: 3-8 Yrs
Skills: Power Bi, Salesforce, Analysis, Bi, Data analysis, Data
Source: https://www.naukri.com/job-listings-data-analyst-salesforce-symbiosis-management-consultants-new-delhi-3-to-8-years-271126940189', '2026-11-27T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst -Salesforce', 'Symbiosis Management Consultants', '3-8 Yrs', NULL, 'Faridabad', '1 day ago', 'Power Bi, Salesforce, Analysis, Bi, Data analysis, Data', 'Experience with statistical analysis and machine learning techniques. . Please note tha...', 'https://www.naukri.com/job-listings-data-analyst-salesforce-symbiosis-management-consultants-faridabad-3-to-8-years-271126935324', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst -Salesforce', 'Symbiosis Management Consultants', 'Faridabad', 'full_time', 'onsite', NULL, NULL, 'Experience with statistical analysis and machine learning techniques. . Please note tha...
Experience: 3-8 Yrs
Skills: Power Bi, Salesforce, Analysis, Bi, Data analysis, Data
Source: https://www.naukri.com/job-listings-data-analyst-salesforce-symbiosis-management-consultants-faridabad-3-to-8-years-271126935324', '2026-11-27T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst -Salesforce', 'Symbiosis Management Consultants', '3-8 Yrs', NULL, 'Delhi / NCR', '1 day ago', 'Power Bi, Salesforce, Analysis, Bi, Data analysis, Data', 'Experience with statistical analysis and machine learning techniques. . Please note tha...', 'https://www.naukri.com/job-listings-data-analyst-salesforce-symbiosis-management-consultants-delhi-ncr-3-to-8-years-271126936612', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst -Salesforce', 'Symbiosis Management Consultants', 'Delhi / NCR', 'full_time', 'onsite', NULL, NULL, 'Experience with statistical analysis and machine learning techniques. . Please note tha...
Experience: 3-8 Yrs
Skills: Power Bi, Salesforce, Analysis, Bi, Data analysis, Data
Source: https://www.naukri.com/job-listings-data-analyst-salesforce-symbiosis-management-consultants-delhi-ncr-3-to-8-years-271126936612', '2026-11-27T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst -Salesforce', 'Symbiosis Management Consultants', '3-8 Yrs', NULL, 'Noida', '1 day ago', 'Data analysis, Analysis, Salesforce, Power Bi, Data, Bi', 'Experience with statistical analysis and machine learning techniques. . Please note tha...', 'https://www.naukri.com/job-listings-data-analyst-salesforce-symbiosis-management-consultants-noida-3-to-8-years-271126936414', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst -Salesforce', 'Symbiosis Management Consultants', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Experience with statistical analysis and machine learning techniques. . Please note tha...
Experience: 3-8 Yrs
Skills: Data analysis, Analysis, Salesforce, Power Bi, Data, Bi
Source: https://www.naukri.com/job-listings-data-analyst-salesforce-symbiosis-management-consultants-noida-3-to-8-years-271126936414', '2026-11-27T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Actuarial Data Analyst - 3+ Years - Remote', 'Crescendo Global Leadership Hiring India', '3-8 Yrs', NULL, 'Remote', '1 day ago', 'SQL, Life insurance, Analysis, Excel, Advanced Excel, Remote, Data analysis, Python', 'Actuarial Data Analyst - 3+ Years - RemoteAre you an experienced Actuarial or Insuranc...', 'https://www.naukri.com/job-listings-actuarial-data-analyst-3-years-remote-crescendo-global-leadership-hiring-india-gurugram-3-to-8-years-111126005630', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Actuarial Data Analyst - 3+ Years - Remote', 'Crescendo Global Leadership Hiring India', 'Remote', 'full_time', 'remote', NULL, NULL, 'Actuarial Data Analyst - 3+ Years - RemoteAre you an experienced Actuarial or Insuranc...
Experience: 3-8 Yrs
Skills: SQL, Life insurance, Analysis, Excel, Advanced Excel, Remote, Data analysis, Python
Source: https://www.naukri.com/job-listings-actuarial-data-analyst-3-years-remote-crescendo-global-leadership-hiring-india-gurugram-3-to-8-years-111126005630', '2026-11-27T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Evoke HR Solution', '2-7 Yrs', NULL, 'Gurugram', '2 days ago', 'SQL, Analytics, Finance, Data analysis, Python, Data, Bfsi, Data analytics', 'Education: Bachelors degree in Computer Science, IT, Engineering, or a related technica...', 'https://www.naukri.com/job-listings-data-analyst-evoke-hr-gurugram-2-to-7-years-251126032375', NULL, NULL, 'https://www.naukri.com/evoke-hr-solution-jobs-careers-119333')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Evoke HR Solution', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Education: Bachelors degree in Computer Science, IT, Engineering, or a related technica...
Experience: 2-7 Yrs
Skills: SQL, Analytics, Finance, Data analysis, Python, Data, Bfsi, Data analytics
Source: https://www.naukri.com/job-listings-data-analyst-evoke-hr-gurugram-2-to-7-years-251126032375', '2026-11-26T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'National e-Governance Division', '3-8 Yrs', NULL, 'New Delhi', '2 days ago', 'Data Visualization, Bi, Data analysis, Python, MIS reporting, Qlik, R, MIS', 'Experience Criteria & Desirable Certifications . 3+ years of experience in data analyti...', 'https://www.naukri.com/job-listings-data-analyst-national-e-governance-division-new-delhi-3-to-8-years-150626014300', 3.6, '78 Reviews', 'https://www.naukri.com/digital-india-corporation-jobs-careers-123555059')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'National e-Governance Division', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Experience Criteria & Desirable Certifications . 3+ years of experience in data analyti...
Experience: 3-8 Yrs
Skills: Data Visualization, Bi, Data analysis, Python, MIS reporting, Qlik, R, MIS
Source: https://www.naukri.com/job-listings-data-analyst-national-e-governance-division-new-delhi-3-to-8-years-150626014300', '2026-11-26T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Crescendo Global', '3-4 Yrs', NULL, 'Hybrid - New Delhi, Gurugram, Bengaluru', '1 day ago', 'Power Bi, VBA, Excel, Advanced Excel, Data, Bi, Data analysis, Excel VBA', 'SQL exposure preferredExperience: 3+ YearsStrong Excel and Power BI hands-on experience...', 'https://www.naukri.com/job-listings-data-analyst-crescendo-global-leadership-hiring-india-new-delhi-gurugram-bengaluru-3-to-4-years-271126025923', NULL, NULL, 'https://www.naukri.com/crescendo-global-jobs-careers-2861464')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Crescendo Global', 'Hybrid - New Delhi, Gurugram, Bengaluru', 'full_time', 'hybrid', NULL, NULL, 'SQL exposure preferredExperience: 3+ YearsStrong Excel and Power BI hands-on experience...
Experience: 3-4 Yrs
Skills: Power Bi, VBA, Excel, Advanced Excel, Data, Bi, Data analysis, Excel VBA
Source: https://www.naukri.com/job-listings-data-analyst-crescendo-global-leadership-hiring-india-new-delhi-gurugram-bengaluru-3-to-4-years-271126025923', '2026-11-27T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Job | Data Analyst/Part Time Supports.', 'Platinus Technologies Pvt Ltd', '8-13 Yrs', NULL, 'New Delhi', '2 weeks ago', 'Data Visualization, Time, Part, KPI, Data analysis, Data, Part time', 'We are inviting Dynamic IT Consultants who are interested to work as a Part time freela...', 'https://www.naukri.com/job-listings-data-analyst-part-time-supports-platinus-technologies-new-delhi-8-to-13-years-131126920762', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Job | Data Analyst/Part Time Supports.', 'Platinus Technologies Pvt Ltd', 'New Delhi', 'part_time', 'onsite', NULL, NULL, 'We are inviting Dynamic IT Consultants who are interested to work as a Part time freela...
Experience: 8-13 Yrs
Skills: Data Visualization, Time, Part, KPI, Data analysis, Data, Part time
Source: https://www.naukri.com/job-listings-data-analyst-part-time-supports-platinus-technologies-new-delhi-8-to-13-years-131126920762', '2026-11-14T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Job | Data Analyst/Part Time Supports.', 'Platinus Technologies Pvt Ltd', '8-13 Yrs', NULL, 'Faridabad', '2 weeks ago', 'Part time, Data Visualization, Data analysis, Part, KPI, Time, Data', 'We are inviting Dynamic IT Consultants who are interested to work as a Part time freela...', 'https://www.naukri.com/job-listings-data-analyst-part-time-supports-platinus-technologies-faridabad-8-to-13-years-131126920766', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Job | Data Analyst/Part Time Supports.', 'Platinus Technologies Pvt Ltd', 'Faridabad', 'part_time', 'onsite', NULL, NULL, 'We are inviting Dynamic IT Consultants who are interested to work as a Part time freela...
Experience: 8-13 Yrs
Skills: Part time, Data Visualization, Data analysis, Part, KPI, Time, Data
Source: https://www.naukri.com/job-listings-data-analyst-part-time-supports-platinus-technologies-faridabad-8-to-13-years-131126920766', '2026-11-14T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst Course', 'Eduluk', '0-3 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'SQL, Reporting, Dashboards, Data Integrity, Data, Data Visualization, Quality, Quality assurance', 'Eduluk is looking for Data Analyst Course to join our dynamic team and embark on a rewa...', 'https://www.naukri.com/job-listings-data-analyst-course-eduluk-new-delhi-0-to-3-years-240725503929', NULL, NULL, 'https://www.naukri.com/eduluk-jobs-careers-124932993')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst Course', 'Eduluk', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Eduluk is looking for Data Analyst Course to join our dynamic team and embark on a rewa...
Experience: 0-3 Yrs
Skills: SQL, Reporting, Dashboards, Data Integrity, Data, Data Visualization, Quality, Quality assurance
Source: https://www.naukri.com/job-listings-data-analyst-course-eduluk-new-delhi-0-to-3-years-240725503929', '2026-11-07T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Leading Client', '8-13 Yrs', NULL, 'New Delhi', '2 weeks ago', 'KPI, Stakeholder management, Analysis, Data Visualization, Data, Data analysis, Acquisition, Data Acquisition', 'Part Time Supports', 'https://www.naukri.com/job-listings-data-analyst-platinus-technologies-private-limited-new-delhi-8-to-13-years-131126922299', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Leading Client', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Part Time Supports
Experience: 8-13 Yrs
Skills: KPI, Stakeholder management, Analysis, Data Visualization, Data, Data analysis, Acquisition, Data Acquisition
Source: https://www.naukri.com/job-listings-data-analyst-platinus-technologies-private-limited-new-delhi-8-to-13-years-131126922299', '2026-11-14T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Leading Client', '8-13 Yrs', NULL, 'Gurugram', '2 weeks ago', 'KPI, Stakeholder management, Analysis, Data Visualization, Data, Data analysis, Acquisition, Data Acquisition', 'Part Time Supports', 'https://www.naukri.com/job-listings-data-analyst-platinus-technologies-private-limited-gurugram-8-to-13-years-131126922300', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Leading Client', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Part Time Supports
Experience: 8-13 Yrs
Skills: KPI, Stakeholder management, Analysis, Data Visualization, Data, Data analysis, Acquisition, Data Acquisition
Source: https://www.naukri.com/job-listings-data-analyst-platinus-technologies-private-limited-gurugram-8-to-13-years-131126922300', '2026-11-14T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Leading Client', '8-13 Yrs', NULL, 'Noida', '2 weeks ago', 'Data Visualization, Acquisition, Data analysis, KPI, Analysis, Management, Data Acquisition, Stakeholder management', 'Part Time Supports', 'https://www.naukri.com/job-listings-data-analyst-platinus-technologies-private-limited-noida-8-to-13-years-131126922302', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Leading Client', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Part Time Supports
Experience: 8-13 Yrs
Skills: Data Visualization, Acquisition, Data analysis, KPI, Analysis, Management, Data Acquisition, Stakeholder management
Source: https://www.naukri.com/job-listings-data-analyst-platinus-technologies-private-limited-noida-8-to-13-years-131126922302', '2026-11-14T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Legistify', '0-1 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining', 'Legistify is looking for Data Analyst to join our dynamic team and embark on a rewardin...', 'https://www.naukri.com/job-listings-data-analyst-legistify-gurugram-0-to-1-years-221124503733', 2.8, '17 Reviews', 'https://www.naukri.com/legistify-jobs-careers-3110158')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Legistify', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Legistify is looking for Data Analyst to join our dynamic team and embark on a rewardin...
Experience: 0-1 Yrs
Skills: metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining
Source: https://www.naukri.com/job-listings-data-analyst-legistify-gurugram-0-to-1-years-221124503733', '2026-11-07T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'WebBee', '4-5 Yrs', NULL, 'Noida', '1 week ago', 'Postgresql, IT services, Amazon Redshift, Data analysis, CRM, Netsuite, Cloud, Advanced Excel', 'Experience with Zoho CRM, Zoho Desk or Zoho AnalyticsPrior experience building a compan...', 'https://www.naukri.com/job-listings-data-analyst-webbee-esolutions-private-limited-noida-4-to-5-years-191126504610', 3.7, '92 Reviews', 'https://www.naukri.com/webbee-jobs-careers-96777')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'WebBee', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Experience with Zoho CRM, Zoho Desk or Zoho AnalyticsPrior experience building a compan...
Experience: 4-5 Yrs
Skills: Postgresql, IT services, Amazon Redshift, Data analysis, CRM, Netsuite, Cloud, Advanced Excel
Source: https://www.naukri.com/job-listings-data-analyst-webbee-esolutions-private-limited-noida-4-to-5-years-191126504610', '2026-11-21T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst- IQAC', 'Shree Guru Gobind Singh Tricentenary University (SGTU)', '1-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Data analysis, Python, Data analytics, Advanced Analytics, Analytics, Data', 'Bachelors or Masters degree in Computer Science, Data Science, Statistics, Mathematics,...', 'https://www.naukri.com/job-listings-data-analyst-iqac-shree-guru-gobind-singh-tricentenary-university-sgtu-gurugram-1-to-5-years-291026001450', 3.5, '369 Reviews', 'https://www.naukri.com/shree-guru-gobind-singh-tricentenary-university-sgtu-jobs-careers-667075')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst- IQAC', 'Shree Guru Gobind Singh Tricentenary University (SGTU)', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Bachelors or Masters degree in Computer Science, Data Science, Statistics, Mathematics,...
Experience: 1-5 Yrs
Skills: Data analysis, Python, Data analytics, Advanced Analytics, Analytics, Data
Source: https://www.naukri.com/job-listings-data-analyst-iqac-shree-guru-gobind-singh-tricentenary-university-sgtu-gurugram-1-to-5-years-291026001450', '2026-11-07T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst (Deployment)', 'Legistify', '0-2 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining', 'Legistify is looking for Data Analyst (Deployment) to join our dynamic team and embark ...', 'https://www.naukri.com/job-listings-data-analyst-deployment-legistify-gurugram-0-to-2-years-221124503740', 2.8, '17 Reviews', 'https://www.naukri.com/legistify-jobs-careers-3110158')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst (Deployment)', 'Legistify', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Legistify is looking for Data Analyst (Deployment) to join our dynamic team and embark ...
Experience: 0-2 Yrs
Skills: metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining
Source: https://www.naukri.com/job-listings-data-analyst-deployment-legistify-gurugram-0-to-2-years-221124503740', '2026-11-07T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Green Sm', '3-6 Yrs', NULL, 'Gurugram', '3 days ago', 'Data analysis, Macros, Excel, Business operations, Operations, Data', 'Bachelors degree in any discipline 3-6 years of hands-on experience in data analysisExp...', 'https://www.naukri.com/job-listings-data-analyst-green-sm-gurugram-3-to-6-years-251126022113', 1.6, '30 Reviews', 'https://www.naukri.com/green-sm-jobs-careers-125335824')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Green Sm', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Bachelors degree in any discipline 3-6 years of hands-on experience in data analysisExp...
Experience: 3-6 Yrs
Skills: Data analysis, Macros, Excel, Business operations, Operations, Data
Source: https://www.naukri.com/job-listings-data-analyst-green-sm-gurugram-3-to-6-years-251126022113', '2026-11-25T10:36:52.975Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Leading Client', '8-13 Yrs', NULL, 'Faridabad', '2 weeks ago', 'Data Visualization, Acquisition, Data analysis, KPI, Analysis, Management, Data Acquisition, Stakeholder management', 'Part Time Supports', 'https://www.naukri.com/job-listings-data-analyst-platinus-technologies-private-limited-faridabad-8-to-13-years-131126922303', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Leading Client', 'Faridabad', 'full_time', 'onsite', NULL, NULL, 'Part Time Supports
Experience: 8-13 Yrs
Skills: Data Visualization, Acquisition, Data analysis, KPI, Analysis, Management, Data Acquisition, Stakeholder management
Source: https://www.naukri.com/job-listings-data-analyst-platinus-technologies-private-limited-faridabad-8-to-13-years-131126922303', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst |', 'Hiring for Top MNC', '3-8 Yrs', '3.5-8 Lacs PA', 'New Delhi, Gurugram, Delhi / NCR', '5 days ago', 'SQL, Data Visualization, Analytics, Reporting, Data Reporting, Analysis, Advance SQL, Dashboards', 'Hiring for Data Analyst Exp- 3.5yrs Location-Gurugram Ctc upto-8LPA Skills- Advanced SQ...', 'https://www.naukri.com/job-listings-data-analyst-imaginators-try-going-beyond-new-delhi-gurugram-delhi-ncr-3-to-8-years-231126010935', NULL, NULL, 'https://www.naukri.com/hiring-for-top-mnc-jobs-careers-744755')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst |', 'Hiring for Top MNC', 'New Delhi, Gurugram, Delhi / NCR', 'full_time', 'onsite', 350000, 800000, 'Hiring for Data Analyst Exp- 3.5yrs Location-Gurugram Ctc upto-8LPA Skills- Advanced SQ...
Experience: 3-8 Yrs
Salary: 3.5-8 Lacs PA
Skills: SQL, Data Visualization, Analytics, Reporting, Data Reporting, Analysis, Advance SQL, Dashboards
Source: https://www.naukri.com/job-listings-data-analyst-imaginators-try-going-beyond-new-delhi-gurugram-delhi-ncr-3-to-8-years-231126010935', '2026-11-23T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Aye Finance', '3-8 Yrs', '1-4 Lacs PA', 'Gurugram', '1 week ago', 'Power Bi, Automation, Dashboards, Analysis, Excel, Advanced Excel, Data, Macros', '.', 'https://www.naukri.com/job-listings-data-analyst-aye-finance-gurugram-3-to-8-years-191126033410', 4, '2441 Reviews', 'https://www.naukri.com/aye-finance-jobs-careers-1935364')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Aye Finance', 'Gurugram', 'full_time', 'onsite', 100000, 400000, '.
Experience: 3-8 Yrs
Salary: 1-4 Lacs PA
Skills: Power Bi, Automation, Dashboards, Analysis, Excel, Advanced Excel, Data, Macros
Source: https://www.naukri.com/job-listings-data-analyst-aye-finance-gurugram-3-to-8-years-191126033410', '2026-11-21T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Aye Finance', '3-8 Yrs', '1-3.5 Lacs PA', 'Gurugram', '1 week ago', 'Data analysis, Automation, Macros, Excel, Advanced Excel, MIS, Power Bi, Dashboards', '.', 'https://www.naukri.com/job-listings-data-analyst-aye-finance-gurugram-3-to-8-years-191126032347', 4, '2441 Reviews', 'https://www.naukri.com/aye-finance-jobs-careers-1935364')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Aye Finance', 'Gurugram', 'full_time', 'onsite', 100000, 350000, '.
Experience: 3-8 Yrs
Salary: 1-3.5 Lacs PA
Skills: Data analysis, Automation, Macros, Excel, Advanced Excel, MIS, Power Bi, Dashboards
Source: https://www.naukri.com/job-listings-data-analyst-aye-finance-gurugram-3-to-8-years-191126032347', '2026-11-21T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Doorstep', '2-5 Yrs', NULL, 'Noida', '3+ weeks ago', 'python, macros, data analysis, data analytics, predictive analytics, problem solving, data integrity, machine learning', 'We are looking for a highly skilled Data Analyst with 2 to 5 years of experience to joi...', 'https://www.naukri.com/job-listings-data-analyst-doorstep-noida-2-to-5-years-230626502047', NULL, NULL, 'https://www.naukri.com/doorstep-jobs-careers-125102353')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Doorstep', 'Noida', 'full_time', 'onsite', NULL, NULL, 'We are looking for a highly skilled Data Analyst with 2 to 5 years of experience to joi...
Experience: 2-5 Yrs
Skills: python, macros, data analysis, data analytics, predictive analytics, problem solving, data integrity, machine learning
Source: https://www.naukri.com/job-listings-data-analyst-doorstep-noida-2-to-5-years-230626502047', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Data Economy', '8-13 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Analytical, Consulting, Senior Data Analyst, power bi, Data Analyst, Data analytics, Asset management, SQL', 'Shift Time - 12 PM to 8:30 PM IST . Role Summary . CFA designation preferred, or curre...', 'https://www.naukri.com/job-listings-data-analyst-dataeconomy-gurugram-8-to-13-years-260626505358', 3.9, '98 Reviews', 'https://www.naukri.com/data-economy-jobs-careers-5510998')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Data Economy', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Shift Time - 12 PM to 8:30 PM IST . Role Summary . CFA designation preferred, or curre...
Experience: 8-13 Yrs
Skills: Analytical, Consulting, Senior Data Analyst, power bi, Data Analyst, Data analytics, Asset management, SQL
Source: https://www.naukri.com/job-listings-data-analyst-dataeconomy-gurugram-8-to-13-years-260626505358', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'MitKat', '0-1 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Incident Response, Data management, Incident management, Analytics, Cost Variance Analysis, Tools, Incident, Data analysis', 'Location: Mumbai, Gurgaon, Hyderabad, Bangalore, India. Job Type: Full Time. Key Respon...', 'https://www.naukri.com/job-listings-data-analyst-mitkat-advisory-services-pvt-ltd-gurugram-0-to-1-years-261026500429', 3.7, '35 Reviews', 'https://www.naukri.com/mitkat-jobs-careers-2114202')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'MitKat', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Location: Mumbai, Gurgaon, Hyderabad, Bangalore, India. Job Type: Full Time. Key Respon...
Experience: 0-1 Yrs
Skills: Incident Response, Data management, Incident management, Analytics, Cost Variance Analysis, Tools, Incident, Data analysis
Source: https://www.naukri.com/job-listings-data-analyst-mitkat-advisory-services-pvt-ltd-gurugram-0-to-1-years-261026500429', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'S&C GN - TS&T - AI & Data - Analyst', 'Accenture', '5-10 Yrs', NULL, 'Gurugram', '1 week ago', 'Data modeling, Data management, Microsoft Azure, Architecture, Business process, Cloud, Enterprise, AWS', 'Transforming Businesses: Envisioning and designing customised, next-generation data and...', 'https://www.naukri.com/job-listings-s-c-gn-ts-t-ai-data-analyst-accenture-solutions-pvt-ltd-gurugram-5-to-10-years-161126915394', 3.7, '84401 Reviews', 'https://www.naukri.com/accenture-jobs-careers-7682')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'S&C GN - TS&T - AI & Data - Analyst', 'Accenture', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Transforming Businesses: Envisioning and designing customised, next-generation data and...
Experience: 5-10 Yrs
Skills: Data modeling, Data management, Microsoft Azure, Architecture, Business process, Cloud, Enterprise, AWS
Source: https://www.naukri.com/job-listings-s-c-gn-ts-t-ai-data-analyst-accenture-solutions-pvt-ltd-gurugram-5-to-10-years-161126915394', '2026-11-21T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Wrixty Services', '7-9 Yrs', '15-20 Lacs PA', 'Hyderabad, Gurugram, Bengaluru', '1 week ago', 'Pipeline, Data Lake, SQL, Data, Python, Data analysis, ETL / Elt, ETL', 'Ensure high-quality delivery of projects by testing thoroughly, documenting code change...', 'https://www.naukri.com/job-listings-data-analyst-wrixty-services-hyderabad-gurugram-bengaluru-7-to-9-years-161126021818', NULL, NULL, 'https://www.naukri.com/wrixty-services-jobs-careers-7042369')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Wrixty Services', 'Hyderabad, Gurugram, Bengaluru', 'full_time', 'onsite', 1500000, 2000000, 'Ensure high-quality delivery of projects by testing thoroughly, documenting code change...
Experience: 7-9 Yrs
Salary: 15-20 Lacs PA
Skills: Pipeline, Data Lake, SQL, Data, Python, Data analysis, ETL / Elt, ETL
Source: https://www.naukri.com/job-listings-data-analyst-wrixty-services-hyderabad-gurugram-bengaluru-7-to-9-years-161126021818', '2026-11-21T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Digital Glyde', '0-3 Yrs', NULL, 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', '3+ weeks ago', 'Data analysis, Excel, Statistical analysis, Analytical, power bi, data integrity, Data Analyst, data visualization', 'Bachelor s degree in a quantitative field (e.g., Statistics, Mathematics, Economics) or...', 'https://www.naukri.com/job-listings-data-analyst-digital-glyde-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-0-to-3-years-170524500934', 3.4, '12 Reviews', 'https://www.naukri.com/digital-glyde-jobs-careers-123666901')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Digital Glyde', 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', 'full_time', 'onsite', NULL, NULL, 'Bachelor s degree in a quantitative field (e.g., Statistics, Mathematics, Economics) or...
Experience: 0-3 Yrs
Skills: Data analysis, Excel, Statistical analysis, Analytical, power bi, data integrity, Data Analyst, data visualization
Source: https://www.naukri.com/job-listings-data-analyst-digital-glyde-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-0-to-3-years-170524500934', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Job | Data Analyst/Part Time Supports.', 'Platinus Technologies Pvt Ltd', '8-13 Yrs', NULL, 'Noida', '2 weeks ago', 'Part time, Data Visualization, Data analysis, Part, KPI, Time, Data', 'We are inviting Dynamic IT Consultants who are interested to work as a Part time freela...', 'https://www.naukri.com/job-listings-data-analyst-part-time-supports-platinus-technologies-noida-8-to-13-years-131126920765', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Job | Data Analyst/Part Time Supports.', 'Platinus Technologies Pvt Ltd', 'Noida', 'part_time', 'onsite', NULL, NULL, 'We are inviting Dynamic IT Consultants who are interested to work as a Part time freela...
Experience: 8-13 Yrs
Skills: Part time, Data Visualization, Data analysis, Part, KPI, Time, Data
Source: https://www.naukri.com/job-listings-data-analyst-part-time-supports-platinus-technologies-noida-8-to-13-years-131126920765', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Job | Data Analyst/Part Time Supports.', 'Platinus Technologies Pvt Ltd', '8-13 Yrs', NULL, 'Gurugram', '2 weeks ago', 'Part time, Data Visualization, Data analysis, Part, KPI, Time, Data', 'We are inviting Dynamic IT Consultants who are interested to work as a Part time freela...', 'https://www.naukri.com/job-listings-data-analyst-part-time-supports-platinus-technologies-gurugram-8-to-13-years-131126920763', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Job | Data Analyst/Part Time Supports.', 'Platinus Technologies Pvt Ltd', 'Gurugram', 'part_time', 'onsite', NULL, NULL, 'We are inviting Dynamic IT Consultants who are interested to work as a Part time freela...
Experience: 8-13 Yrs
Skills: Part time, Data Visualization, Data analysis, Part, KPI, Time, Data
Source: https://www.naukri.com/job-listings-data-analyst-part-time-supports-platinus-technologies-gurugram-8-to-13-years-131126920763', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'USHA International', '4-8 Yrs', '4.5-6 Lacs PA', 'Gurugram', '1 week ago', 'SAP, Management, Analysis, Excel, Data management, Advanced Excel, CRM, CRM Tool', 'Preferred candidate profile : Any Graduate . Role & responsibilities : . Strong profici...', 'https://www.naukri.com/job-listings-data-analyst-usha-international-gurugram-4-to-8-years-161126006120', 4, '1997 Reviews', 'https://www.naukri.com/usha-international-jobs-careers-87332')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'USHA International', 'Gurugram', 'full_time', 'onsite', 450000, 600000, 'Preferred candidate profile : Any Graduate . Role & responsibilities : . Strong profici...
Experience: 4-8 Yrs
Salary: 4.5-6 Lacs PA
Skills: SAP, Management, Analysis, Excel, Data management, Advanced Excel, CRM, CRM Tool
Source: https://www.naukri.com/job-listings-data-analyst-usha-international-gurugram-4-to-8-years-161126006120', '2026-11-21T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'CAT Data Analyst', 'Axa Xl', '1-5 Yrs', NULL, 'Gurugram', '3 weeks ago', 'Modeling, Extraction, Macros, Analytics, Power Bi, Predictive analytics, Machine, Data analysis', 'Job Requirements . . Strong understanding of data analysis principles and techniques, i...', 'https://www.naukri.com/job-listings-cat-data-analyst-xl-india-business-services-pvt-ltd-gurugram-1-to-5-years-051126911059', 3.6, '605 Reviews', 'https://www.naukri.com/axa-xl-jobs-careers-26290')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'CAT Data Analyst', 'Axa Xl', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Job Requirements . . Strong understanding of data analysis principles and techniques, i...
Experience: 1-5 Yrs
Skills: Modeling, Extraction, Macros, Analytics, Power Bi, Predictive analytics, Machine, Data analysis
Source: https://www.naukri.com/job-listings-cat-data-analyst-xl-india-business-services-pvt-ltd-gurugram-1-to-5-years-051126911059', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'DATA - ANALYST', 'Justlead.in', '1-4 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'python, data analysis, data analytics, strong analytical skills, pivot table, business analysis, vlookup, machine learning', 'Strong analytical skills, leadership abilities, and industry knowledge are essential fo...', 'https://www.naukri.com/job-listings-data-analyst-justlead-solutions-private-limited-gurugram-1-to-4-years-280526502040', NULL, NULL, 'https://www.naukri.com/justlead-in-jobs-careers-5026312')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'DATA - ANALYST', 'Justlead.in', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Strong analytical skills, leadership abilities, and industry knowledge are essential fo...
Experience: 1-4 Yrs
Skills: python, data analysis, data analytics, strong analytical skills, pivot table, business analysis, vlookup, machine learning
Source: https://www.naukri.com/job-listings-data-analyst-justlead-solutions-private-limited-gurugram-1-to-4-years-280526502040', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Yocreativ', '1-3 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'database maintenance, python, data analytics, data analysis, data mining, predictive analytics, business analysis, power bi', 'YoCreativ is looking for Data Analyst to join our dynamic team and embark on a rewardin...', 'https://www.naukri.com/job-listings-data-analyst-yocreativ-gurugram-1-to-3-years-290725501993', 4, '7 Reviews', 'https://www.naukri.com/yocreativ-jobs-careers-4022876')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Yocreativ', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'YoCreativ is looking for Data Analyst to join our dynamic team and embark on a rewardin...
Experience: 1-3 Yrs
Skills: database maintenance, python, data analytics, data analysis, data mining, predictive analytics, business analysis, power bi
Source: https://www.naukri.com/job-listings-data-analyst-yocreativ-gurugram-1-to-3-years-290725501993', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'DATA - ANALYST', 'Justlead.in', '1-4 Yrs', NULL, 'Noida', '3+ weeks ago', 'python, data analysis, data analytics, strong analytical skills, pivot table, business analysis, vlookup, machine learning', 'Strong analytical skills, leadership abilities, and industry knowledge are essential fo...', 'https://www.naukri.com/job-listings-data-analyst-justlead-solutions-private-limited-noida-1-to-4-years-280526502038', NULL, NULL, 'https://www.naukri.com/justlead-in-jobs-careers-5026312')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'DATA - ANALYST', 'Justlead.in', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Strong analytical skills, leadership abilities, and industry knowledge are essential fo...
Experience: 1-4 Yrs
Skills: python, data analysis, data analytics, strong analytical skills, pivot table, business analysis, vlookup, machine learning
Source: https://www.naukri.com/job-listings-data-analyst-justlead-solutions-private-limited-noida-1-to-4-years-280526502038', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Eminenture', '1-2 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'SQL, SAS, Bi, Dashboard Development, Intelligence, Dashboards, Data Visualization, Data', 'We are seeking a detail-oriented Data Analyst to transform complex datasets into action...', 'https://www.naukri.com/job-listings-data-analyst-eminenture-private-limited-new-delhi-1-to-2-years-301026503877', 2.9, '51 Reviews', 'https://www.naukri.com/eminenture-jobs-careers-888192')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Eminenture', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'We are seeking a detail-oriented Data Analyst to transform complex datasets into action...
Experience: 1-2 Yrs
Skills: SQL, SAS, Bi, Dashboard Development, Intelligence, Dashboards, Data Visualization, Data
Source: https://www.naukri.com/job-listings-data-analyst-eminenture-private-limited-new-delhi-1-to-2-years-301026503877', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Oculusit', '0-4 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'ci/cd pipelines, data analysis, business requirements, power bi, cognos, business intelligence, data analyst, sql', 'Working experience in insurance reporting, including analyzing and visualizing data. . ...', 'https://www.naukri.com/job-listings-data-analyst-oculusit-gurugram-0-to-4-years-240826502754', 2.3, '43 Reviews', 'https://www.naukri.com/oculusit-jobs-careers-715465')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Oculusit', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Working experience in insurance reporting, including analyzing and visualizing data. . ...
Experience: 0-4 Yrs
Skills: ci/cd pipelines, data analysis, business requirements, power bi, cognos, business intelligence, data analyst, sql
Source: https://www.naukri.com/job-listings-data-analyst-oculusit-gurugram-0-to-4-years-240826502754', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Manufapp', '1-3 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'python, data analysis, data analytics, data mining, power bi, problem solving, analysis, machine learning', 'Proven experience as a Data Analyst (1+ years)', 'https://www.naukri.com/job-listings-data-analyst-manufapp-new-delhi-1-to-3-years-200325504598', 2.2, '7 Reviews', 'https://www.naukri.com/manufapp-jobs-careers-5760574')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Manufapp', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Proven experience as a Data Analyst (1+ years)
Experience: 1-3 Yrs
Skills: python, data analysis, data analytics, data mining, power bi, problem solving, analysis, machine learning
Source: https://www.naukri.com/job-listings-data-analyst-manufapp-new-delhi-1-to-3-years-200325504598', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Nexon Software', '1-4 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'python, data analysis, data analytics, oracle, cdc, sas, spotfire, amazon redshift', 'Analyze complex data sets to identify trends and patterns that inform business decisio...', 'https://www.naukri.com/job-listings-data-analyst-nexon-software-solutions-new-delhi-1-to-4-years-100626505603', 3, '6 Reviews', 'https://www.naukri.com/nexon-jobs-careers-125659230')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Nexon Software', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Analyze complex data sets to identify trends and patterns that inform business decisio...
Experience: 1-4 Yrs
Skills: python, data analysis, data analytics, oracle, cdc, sas, spotfire, amazon redshift
Source: https://www.naukri.com/job-listings-data-analyst-nexon-software-solutions-new-delhi-1-to-4-years-100626505603', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'TPM Consultants', '3-7 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Modeling, Macros, Maintenance, Analytics, Power Bi, Predictive analytics, Data analysis, Database maintenance', 'Analyze complex data sets to identify trends and patterns. Develop and maintain databa...', 'https://www.naukri.com/job-listings-data-analyst-tpm-consultants-new-delhi-3-to-7-years-270526504626', 3.2, '22 Reviews', 'https://www.naukri.com/tpm-consultants-jobs-careers-34558')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'TPM Consultants', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Analyze complex data sets to identify trends and patterns. Develop and maintain databa...
Experience: 3-7 Yrs
Skills: Modeling, Macros, Maintenance, Analytics, Power Bi, Predictive analytics, Data analysis, Database maintenance
Source: https://www.naukri.com/job-listings-data-analyst-tpm-consultants-new-delhi-3-to-7-years-270526504626', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Prospect Info Solution', '1-5 Yrs', NULL, 'Noida', '3+ weeks ago', 'database maintenance, python, macros, data analysis, data analytics, data mining, predictive analytics, power bi', 'Analyze complex data sets to identify trends and patterns, providing insights to stake...', 'https://www.naukri.com/job-listings-data-analyst-prospect-info-solution-noida-1-to-5-years-260626502427', NULL, NULL, 'https://www.naukri.com/prospect-info-solution-jobs-careers-125664106')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Prospect Info Solution', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Analyze complex data sets to identify trends and patterns, providing insights to stake...
Experience: 1-5 Yrs
Skills: database maintenance, python, macros, data analysis, data analytics, data mining, predictive analytics, power bi
Source: https://www.naukri.com/job-listings-data-analyst-prospect-info-solution-noida-1-to-5-years-260626502427', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Kaba Group', '2-5 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining', 'Kaba Infratech Pvt Ltd is looking for Data Analyst to join our dynamic team and embark ...', 'https://www.naukri.com/job-listings-data-analyst-kaba-infratech-pvt-ltd-new-delhi-2-to-5-years-270325503411', 5, '6 Reviews', 'https://www.naukri.com/kaba-group-jobs-careers-124701880')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Kaba Group', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Kaba Infratech Pvt Ltd is looking for Data Analyst to join our dynamic team and embark ...
Experience: 2-5 Yrs
Skills: metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining
Source: https://www.naukri.com/job-listings-data-analyst-kaba-infratech-pvt-ltd-new-delhi-2-to-5-years-270325503411', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'MNC', '3-6 Yrs', '5-8 Lacs PA', 'Gurugram', '2 weeks ago', 'Data modeling, Data analysis, Bigquery, Data analytics, Analysis, Modeling, SQL, Analytics', 'Good to have: BigQuery, Looker, LookML, and GCP experience', 'https://www.naukri.com/job-listings-data-analyst-manning-consulting-gurugram-3-to-6-years-111126007026', NULL, NULL, 'https://www.naukri.com/mnc-jobs-careers-487263')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'MNC', 'Gurugram', 'full_time', 'onsite', 500000, 800000, 'Good to have: BigQuery, Looker, LookML, and GCP experience
Experience: 3-6 Yrs
Salary: 5-8 Lacs PA
Skills: Data modeling, Data analysis, Bigquery, Data analytics, Analysis, Modeling, SQL, Analytics
Source: https://www.naukri.com/job-listings-data-analyst-manning-consulting-gurugram-3-to-6-years-111126007026', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Bean Hr Consulting', '5-8 Yrs', NULL, 'Gurugram', '3 weeks ago', 'Adobe, Snowflake, Data, Data analysis, Data analytics, Analytics, Insurance, Adobe Analytics', 'Hiring: Digital Analytics & Data Solutions SpecialistExperience: 5+ YearsLocation: Guru...', 'https://www.naukri.com/job-listings-data-analyst-bean-hr-consulting-gurugram-5-to-8-years-041126028032', NULL, NULL, NULL)
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Bean Hr Consulting', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Hiring: Digital Analytics & Data Solutions SpecialistExperience: 5+ YearsLocation: Guru...
Experience: 5-8 Yrs
Skills: Adobe, Snowflake, Data, Data analysis, Data analytics, Analytics, Insurance, Adobe Analytics
Source: https://www.naukri.com/job-listings-data-analyst-bean-hr-consulting-gurugram-5-to-8-years-041126028032', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'The Scholar', '4-9 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'SQL queries, Automation, Data management, Finance, Issue resolution, Data quality, Data analytics, Data Analyst', 'Pre Requisite : Any Graduate . 4+ years of experience in data analytics . Collaborate c...', 'https://www.naukri.com/job-listings-data-analyst-thescholar-new-delhi-4-to-9-years-081025501148', 2.4, '8 Reviews', 'https://www.naukri.com/the-scholar-jobs-careers-123817189')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'The Scholar', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Pre Requisite : Any Graduate . 4+ years of experience in data analytics . Collaborate c...
Experience: 4-9 Yrs
Skills: SQL queries, Automation, Data management, Finance, Issue resolution, Data quality, Data analytics, Data Analyst
Source: https://www.naukri.com/job-listings-data-analyst-thescholar-new-delhi-4-to-9-years-081025501148', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Steward & Remediation Analyst', 'Aristocrat', '2-7 Yrs', NULL, 'Gurugram', '1 week ago', 'Data Operations, SQL, Stewardship, Captivate, ERP, Data, Salesforce, Quality', 'Bachelors degree in business, information systems, or a related field. . 2+ years of ex...', 'https://www.naukri.com/job-listings-data-steward-remediation-analyst-aristocrat-technologies-india-pvt-ltd-gurugram-2-to-7-years-191126503892', 3.4, '362 Reviews', 'https://www.naukri.com/aristocrat-jobs-careers-509011')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Steward & Remediation Analyst', 'Aristocrat', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Bachelors degree in business, information systems, or a related field. . 2+ years of ex...
Experience: 2-7 Yrs
Skills: Data Operations, SQL, Stewardship, Captivate, ERP, Data, Salesforce, Quality
Source: https://www.naukri.com/job-listings-data-steward-remediation-analyst-aristocrat-technologies-india-pvt-ltd-gurugram-2-to-7-years-191126503892', '2026-11-21T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Governance Analyst- GCP', 'Coforge', '4-8 Yrs', NULL, 'Hybrid - Pune, Greater Noida', '4 days ago', 'Data Governance, Cloud, SQL, Quality, Management, Analysis, Metadata Management, Data management', 'Required Skills Exposure to cloud data platforms, preferably Google Cloud PlatformPrefe...', 'https://www.naukri.com/job-listings-data-governance-analyst-gcp-coforge-pune-greater-noida-4-to-8-years-241126015990', 3.2, '10422 Reviews', 'https://www.naukri.com/coforge-jobs-careers-24468')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Governance Analyst- GCP', 'Coforge', 'Hybrid - Pune, Greater Noida', 'full_time', 'hybrid', NULL, NULL, 'Required Skills Exposure to cloud data platforms, preferably Google Cloud PlatformPrefe...
Experience: 4-8 Yrs
Skills: Data Governance, Cloud, SQL, Quality, Management, Analysis, Metadata Management, Data management
Source: https://www.naukri.com/job-listings-data-governance-analyst-gcp-coforge-pune-greater-noida-4-to-8-years-241126015990', '2026-11-24T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Jobaaj com', '0-2 Yrs', '3-6.5 Lacs PA', 'Pune, Gurugram, Bengaluru', '3 weeks ago', 'Looker, SQL, Reporting, Ab Testing, Bi, KPI, Dashboards, Microsoft', '0 to 2 years of experience in data analysis, reporting, or related role (internships co...', 'https://www.naukri.com/job-listings-data-analyst-jobaaj-com-pune-gurugram-bengaluru-0-to-2-years-051126031938', NULL, NULL, 'https://www.naukri.com/jobaaj-com-jobs-careers-5230756')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Jobaaj com', 'Pune, Gurugram, Bengaluru', 'full_time', 'onsite', 300000, 650000, '0 to 2 years of experience in data analysis, reporting, or related role (internships co...
Experience: 0-2 Yrs
Salary: 3-6.5 Lacs PA
Skills: Looker, SQL, Reporting, Ab Testing, Bi, KPI, Dashboards, Microsoft
Source: https://www.naukri.com/job-listings-data-analyst-jobaaj-com-pune-gurugram-bengaluru-0-to-2-years-051126031938', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Airtel Payments Bank', '3-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Data Visualization, Data analysis, Customer experience, Data analytics, Analysis, SQL, Excel, Advanced Excel', 'Strong proficiency in SQL (Oracle preferred) for data extraction and manipulation Good ...', 'https://www.naukri.com/job-listings-data-analyst-airtel-payments-bank-gurugram-3-to-5-years-280726015294', 3.7, '1792 Reviews', 'https://www.naukri.com/airtel-payments-bank-jobs-careers-4393562')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Airtel Payments Bank', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Strong proficiency in SQL (Oracle preferred) for data extraction and manipulation Good ...
Experience: 3-5 Yrs
Skills: Data Visualization, Data analysis, Customer experience, Data analytics, Analysis, SQL, Excel, Advanced Excel
Source: https://www.naukri.com/job-listings-data-analyst-airtel-payments-bank-gurugram-3-to-5-years-280726015294', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Oliver Wyman', '2-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Data analysis, Supervision, Automation, Consulting, Data Reporting, Management consulting, Administration, Analysis', 'This role is for the Analyst in the compensation consulting teaM The position offers go...', 'https://www.naukri.com/job-listings-data-analyst-oliver-wyman-gurugram-2-to-5-years-230426501872', 2.4, '24 Reviews', 'https://www.naukri.com/oliver-wyman-jobs-careers-4921818')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Oliver Wyman', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'This role is for the Analyst in the compensation consulting teaM The position offers go...
Experience: 2-5 Yrs
Skills: Data analysis, Supervision, Automation, Consulting, Data Reporting, Management consulting, Administration, Analysis
Source: https://www.naukri.com/job-listings-data-analyst-oliver-wyman-gurugram-2-to-5-years-230426501872', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'UE Autotech (i)', '2-6 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Data management, Data Visualization, SQL, Data analysis, Quality, Configuration, Reporting, Data mining', 'Providing technical expertise in data storage structures, data mining, and data cleansi...', 'https://www.naukri.com/job-listings-data-analyst-ue-autotech-new-delhi-2-to-6-years-291025500975', 3.9, '71 Reviews', 'https://www.naukri.com/ue-autotech-jobs-careers-3931082')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'UE Autotech (i)', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Providing technical expertise in data storage structures, data mining, and data cleansi...
Experience: 2-6 Yrs
Skills: Data management, Data Visualization, SQL, Data analysis, Quality, Configuration, Reporting, Data mining
Source: https://www.naukri.com/job-listings-data-analyst-ue-autotech-new-delhi-2-to-6-years-291025500975', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Task Tracker', '0-2 Yrs', NULL, 'Noida(Sector 4)', '1 week ago', 'Marketing, Presales, SQL, Cloud, Digital marketing, Cloud Applications, Sales support, Analysis', 'We are looking for a detail-oriented and analytical Data Analyst with 1–3 years of expe...', 'https://www.naukri.com/job-listings-data-analyst-task-tracker-noida-0-to-2-years-201126017108', 4.3, '48 Reviews', 'https://www.naukri.com/task-tracker-jobs-careers-970902')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Task Tracker', 'Noida(Sector 4)', 'full_time', 'onsite', NULL, NULL, 'We are looking for a detail-oriented and analytical Data Analyst with 1–3 years of expe...
Experience: 0-2 Yrs
Skills: Marketing, Presales, SQL, Cloud, Digital marketing, Cloud Applications, Sales support, Analysis
Source: https://www.naukri.com/job-listings-data-analyst-task-tracker-noida-0-to-2-years-201126017108', '2026-11-21T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'DATA ANALYST', 'Training Basket', '0-1 Yrs', NULL, 'Noida', '3+ weeks ago', 'Data analysis, Analytical skills, Automation, Workflow, Usage, Analysis, Analytical Skill, Management', 'Location: Uttar Pradesh, India . Job Type: Full time', 'https://www.naukri.com/job-listings-data-analyst-training-basket-noida-0-to-1-years-261026504827', 3.7, '19 Reviews', 'https://www.naukri.com/training-basket-jobs-careers-4378958')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'DATA ANALYST', 'Training Basket', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Location: Uttar Pradesh, India . Job Type: Full time
Experience: 0-1 Yrs
Skills: Data analysis, Analytical skills, Automation, Workflow, Usage, Analysis, Analytical Skill, Management
Source: https://www.naukri.com/job-listings-data-analyst-training-basket-noida-0-to-1-years-261026504827', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'AADC-Industry & Functions-AI & Data-FS Insurance-Analyst 9', 'Accenture', '2-5 Yrs', NULL, 'Gurugram', '2 weeks ago', 'Underwriting, Artificial Intelligence, Ml, DNS, Advanced Analytics, Insurance, Analytics, Intelligence', 'Entity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceTitle: - Ind & F...', 'https://www.naukri.com/job-listings-aadc-industry-functions-ai-data-fs-insurance-analyst-9-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914948', 3.7, '84401 Reviews', 'https://www.naukri.com/accenture-jobs-careers-7682')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'AADC-Industry & Functions-AI & Data-FS Insurance-Analyst 9', 'Accenture', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Entity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceTitle: - Ind & F...
Experience: 2-5 Yrs
Skills: Underwriting, Artificial Intelligence, Ml, DNS, Advanced Analytics, Insurance, Analytics, Intelligence
Source: https://www.naukri.com/job-listings-aadc-industry-functions-ai-data-fs-insurance-analyst-9-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914948', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'EIPL', '1-3 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Stakeholder Engagement, Data analysis, Project management, Process improvement, Analytical, Customer support, Manager Quality Control, Data mining', 'We are seeking a highly motivated and detail-oriented Data Analyst / Executive Assist...', 'https://www.naukri.com/job-listings-data-analyst-eipl-projects-new-delhi-1-to-3-years-100325501235', 3.6, '50 Reviews', 'https://www.naukri.com/eipl-jobs-careers-3838586')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'EIPL', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'We are seeking a highly motivated and detail-oriented Data Analyst / Executive Assist...
Experience: 1-3 Yrs
Skills: Stakeholder Engagement, Data analysis, Project management, Process improvement, Analytical, Customer support, Manager Quality Control, Data mining
Source: https://www.naukri.com/job-listings-data-analyst-eipl-projects-new-delhi-1-to-3-years-100325501235', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'CAT Data Analyst', 'AXA Global Business Services', '0-4 Yrs', NULL, 'Gurugram', '3 weeks ago', 'Business English, Finance, Actuarial, Data, Security, Cat Modelling, Data Science, Agile', 'Signatory to the UK Women in Finance CharterYour role involves evaluating models, analy...', 'https://www.naukri.com/job-listings-cat-data-analyst-axa-global-business-services-private-limited-gurugram-0-to-4-years-051126926399', 3.5, '2106 Reviews', 'https://www.naukri.com/axa-global-business-services-jobs-careers-4404')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'CAT Data Analyst', 'AXA Global Business Services', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Signatory to the UK Women in Finance CharterYour role involves evaluating models, analy...
Experience: 0-4 Yrs
Skills: Business English, Finance, Actuarial, Data, Security, Cat Modelling, Data Science, Agile
Source: https://www.naukri.com/job-listings-cat-data-analyst-axa-global-business-services-private-limited-gurugram-0-to-4-years-051126926399', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst III', 'Ruder Finn India', '4-9 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Beverage, Healthcare, Mathematics, Counselling, Data Visualization, Data, Research, Beverage', 'Bachelors degree in business Analytics, Computer Science, Statistics, Mathematics, or r...', 'https://www.naukri.com/job-listings-data-analyst-iii-ruder-finn-gurugram-4-to-9-years-301026503887', 3.6, '20 Reviews', 'https://www.naukri.com/ruder-finn-india-jobs-careers-3300888')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst III', 'Ruder Finn India', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Bachelors degree in business Analytics, Computer Science, Statistics, Mathematics, or r...
Experience: 4-9 Yrs
Skills: Beverage, Healthcare, Mathematics, Counselling, Data Visualization, Data, Research, Beverage
Source: https://www.naukri.com/job-listings-data-analyst-iii-ruder-finn-gurugram-4-to-9-years-301026503887', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Global Enterprise Data Analytics', '2-7 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'power bi, Advanced Excel, Data Analyst, Analytics, SQL, Python, Data extraction, Data analysis', 'Work on end-to-end analytics pipelines for global clients. Own entire reporting workfl...', 'https://www.naukri.com/job-listings-data-analyst-global-enterprise-data-analytics-new-delhi-2-to-7-years-180826501028', 3.5, '5 Reviews', 'https://www.naukri.com/global-enterprise-data-analytics-jobs-careers-3660530')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Global Enterprise Data Analytics', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Work on end-to-end analytics pipelines for global clients. Own entire reporting workfl...
Experience: 2-7 Yrs
Skills: power bi, Advanced Excel, Data Analyst, Analytics, SQL, Python, Data extraction, Data analysis
Source: https://www.naukri.com/job-listings-data-analyst-global-enterprise-data-analytics-new-delhi-2-to-7-years-180826501028', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Disc Technology Services', '3-5 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'master data, metadata, python, data analysis, data management, data analytics, data validation, configuration', 'Disclaimer: This job description has been sourced from a public domain and may have bee...', 'https://www.naukri.com/job-listings-data-analyst-disc-technology-services-pvt-ltd-new-delhi-3-to-5-years-270726500197', 4.7, '5 Reviews', 'https://www.naukri.com/disc-technology-services-jobs-careers-3586734')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Disc Technology Services', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Disclaimer: This job description has been sourced from a public domain and may have bee...
Experience: 3-5 Yrs
Skills: master data, metadata, python, data analysis, data management, data analytics, data validation, configuration
Source: https://www.naukri.com/job-listings-data-analyst-disc-technology-services-pvt-ltd-new-delhi-3-to-5-years-270726500197', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Samadhaan Credit Consultancy', '4-9 Yrs', NULL, 'New Delhi', '2 weeks ago', 'Data Science, Processing, Languages, Data Visualization, Data extraction, SQL, Data analysis, Science', 'The ideal candidate is proficient in analysing complex datasets, possesses strong probl...', 'https://www.naukri.com/job-listings-data-analyst-credit-samadhaan-new-delhi-4-to-9-years-121126501152', NULL, NULL, 'https://www.naukri.com/samadhaan-credit-consultancy-jobs-careers-125337078')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Samadhaan Credit Consultancy', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'The ideal candidate is proficient in analysing complex datasets, possesses strong probl...
Experience: 4-9 Yrs
Skills: Data Science, Processing, Languages, Data Visualization, Data extraction, SQL, Data analysis, Science
Source: https://www.naukri.com/job-listings-data-analyst-credit-samadhaan-new-delhi-4-to-9-years-121126501152', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Rpa Infotech', '1-3 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Data analysis, MS SQL, Excel, Bfsi, Business analytics, Postgresql, MySQL, Predictive modeling', 'Minimum of 1 year of experience in Analytics in the Retail domain. Background in Engine...', 'https://www.naukri.com/job-listings-data-analyst-rpa-infotech-pvt-ltd-gurugram-1-to-3-years-291020500641', 2.8, '38 Reviews', 'https://www.naukri.com/rpa-infotech-jobs-careers-5754292')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Rpa Infotech', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Minimum of 1 year of experience in Analytics in the Retail domain. Background in Engine...
Experience: 1-3 Yrs
Skills: Data analysis, MS SQL, Excel, Bfsi, Business analytics, Postgresql, MySQL, Predictive modeling
Source: https://www.naukri.com/job-listings-data-analyst-rpa-infotech-pvt-ltd-gurugram-1-to-3-years-291020500641', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'AADC-Industry & Functions-AI & Data-FS Insurance-Analyst 7', 'Accenture', '2-5 Yrs', NULL, 'Gurugram', '2 weeks ago', 'Advanced Analytics, DNS, Analytics, Ml, Intelligence, Underwriting, Insurance, Artificial Intelligence', 'Entity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceTitle: - Ind & F...', 'https://www.naukri.com/job-listings-aadc-industry-functions-ai-data-fs-insurance-analyst-7-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914933', 3.7, '84401 Reviews', 'https://www.naukri.com/accenture-jobs-careers-7682')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'AADC-Industry & Functions-AI & Data-FS Insurance-Analyst 7', 'Accenture', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Entity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceTitle: - Ind & F...
Experience: 2-5 Yrs
Skills: Advanced Analytics, DNS, Analytics, Ml, Intelligence, Underwriting, Insurance, Artificial Intelligence
Source: https://www.naukri.com/job-listings-aadc-industry-functions-ai-data-fs-insurance-analyst-7-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914933', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Indian School of Business & Finance (ISBF)', '2-5 Yrs', NULL, 'Prayagraj, Varanasi, Ghaziabad, Kanpur, Lucknow, Agra', '3+ weeks ago', 'Data analysis, metadata, SAS, Data management, Compliance, Analytical, E-governance, data governance', 'The role supports the Data Governance Lead and Bharti Institute s technical advisory te...', 'https://www.naukri.com/job-listings-data-analyst-indian-school-of-business-and-finance-prayagraj-varanasi-ghaziabad-kanpur-lucknow-agra-2-to-5-years-010626503487', 4.3, '6 Reviews', 'https://www.naukri.com/indian-school-of-business-finance-isbf-jobs-careers-593909')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Indian School of Business & Finance (ISBF)', 'Prayagraj, Varanasi, Ghaziabad, Kanpur, Lucknow, Agra', 'full_time', 'onsite', NULL, NULL, 'The role supports the Data Governance Lead and Bharti Institute s technical advisory te...
Experience: 2-5 Yrs
Skills: Data analysis, metadata, SAS, Data management, Compliance, Analytical, E-governance, data governance
Source: https://www.naukri.com/job-listings-data-analyst-indian-school-of-business-and-finance-prayagraj-varanasi-ghaziabad-kanpur-lucknow-agra-2-to-5-years-010626503487', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Coforge', '3-6 Yrs', NULL, 'Noida', '2 weeks ago', 'Power Bi, Snowflake, Data warehousing, DNS, Analysis, SQL, Data, Python', 'Job Description:-Required experience: 3+ years in a data engineering / analytics role ...', 'https://www.naukri.com/job-listings-data-analyst-coforge-noida-3-to-6-years-041126029484', 3.2, '10422 Reviews', 'https://www.naukri.com/coforge-jobs-careers-24468')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Coforge', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Job Description:-Required experience: 3+ years in a data engineering / analytics role ...
Experience: 3-6 Yrs
Skills: Power Bi, Snowflake, Data warehousing, DNS, Analysis, SQL, Data, Python
Source: https://www.naukri.com/job-listings-data-analyst-coforge-noida-3-to-6-years-041126029484', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Verification Analyst', 'Foundation Ai', '0-5 Yrs', NULL, 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', '3+ weeks ago', 'metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining', 'Foundation AI is looking for Data Verification Analyst to join our dynamic team and emb...', 'https://www.naukri.com/job-listings-data-verification-analyst-foundation-ai-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-0-to-5-years-101224501433', 3.6, '54 Reviews', 'https://www.naukri.com/foundation-ai-jobs-careers-123717937')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Verification Analyst', 'Foundation Ai', 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', 'full_time', 'onsite', NULL, NULL, 'Foundation AI is looking for Data Verification Analyst to join our dynamic team and emb...
Experience: 0-5 Yrs
Skills: metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining
Source: https://www.naukri.com/job-listings-data-verification-analyst-foundation-ai-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-0-to-5-years-101224501433', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'FCE Data and Assurance Analyst (BA3)', 'Barclays', '1-8 Yrs', NULL, 'Gurugram', '2 weeks ago', 'SQL, Reporting, Finance, Bi, Tools, DBMS, Data, Data Visualization', 'Experience working with management information, reporting or data analysis . Good writt...', 'https://www.naukri.com/job-listings-fce-data-and-assurance-analyst-ba3-barclays-shared-services-gurugram-1-to-8-years-131126502445', 3.6, '1207 Reviews', 'https://www.naukri.com/barclays-jobs-careers-212359')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'FCE Data and Assurance Analyst (BA3)', 'Barclays', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Experience working with management information, reporting or data analysis . Good writt...
Experience: 1-8 Yrs
Skills: SQL, Reporting, Finance, Bi, Tools, DBMS, Data, Data Visualization
Source: https://www.naukri.com/job-listings-fce-data-and-assurance-analyst-ba3-barclays-shared-services-gurugram-1-to-8-years-131126502445', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst with Hadoop', 'Asky Services Llp', '5-7 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining', 'Asky Services is looking for Data Analyst with Hadoop to join our dynamic team and emba...', 'https://www.naukri.com/job-listings-data-analyst-with-hadoop-asky-services-gurugram-5-to-7-years-270825502639', 5, '3 Reviews', 'https://www.naukri.com/asky-services-jobs-careers-6282830')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst with Hadoop', 'Asky Services Llp', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Asky Services is looking for Data Analyst with Hadoop to join our dynamic team and emba...
Experience: 5-7 Yrs
Skills: metadata, python, data analysis, data management, data analytics, data validation, configuration, data mining
Source: https://www.naukri.com/job-listings-data-analyst-with-hadoop-asky-services-gurugram-5-to-7-years-270825502639', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Analyst Data Governance & Mgmt', 'AMERICAN EXPRESS', '0-2 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'copilot, github, data management, generative ai, mathematics, ai, downstream, express', 'Bachelor s degree in finance, Engineering, Mathematics, Statistics, Computer Science, o...', 'https://www.naukri.com/job-listings-analyst-data-governance-mgmt-american-express-india-gurugram-0-to-2-years-151026504823', 4.1, '4368 Reviews', 'https://www.naukri.com/american-express-jobs-careers-2256')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Analyst Data Governance & Mgmt', 'AMERICAN EXPRESS', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Bachelor s degree in finance, Engineering, Mathematics, Statistics, Computer Science, o...
Experience: 0-2 Yrs
Skills: copilot, github, data management, generative ai, mathematics, ai, downstream, express
Source: https://www.naukri.com/job-listings-analyst-data-governance-mgmt-american-express-india-gurugram-0-to-2-years-151026504823', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Sociomix', '0-5 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'SQL, Data Visualization, Analysis, Excel, Data analysis, Statistics, Data', 'Experience: 0-5 years .', 'https://www.naukri.com/job-listings-data-analyst-sociomix-new-delhi-0-to-5-years-240524500357', NULL, NULL, 'https://www.naukri.com/sociomix-jobs-careers-5360994')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Sociomix', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Experience: 0-5 years .
Experience: 0-5 Yrs
Skills: SQL, Data Visualization, Analysis, Excel, Data analysis, Statistics, Data
Source: https://www.naukri.com/job-listings-data-analyst-sociomix-new-delhi-0-to-5-years-240524500357', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Conlang International', '1-3 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'python, data analysis, mathematics, predictive analytics, power bi, programming languages, business intelligence, data analyst', '. Bachelors degree in Data Science, Statistics, Mathematics, Computer Science, or a rel...', 'https://www.naukri.com/job-listings-data-analyst-conlang-new-delhi-1-to-3-years-240726502781', NULL, NULL, 'https://www.naukri.com/conlang-international-jobs-careers-5622988')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Conlang International', 'New Delhi', 'full_time', 'onsite', NULL, NULL, '. Bachelors degree in Data Science, Statistics, Mathematics, Computer Science, or a rel...
Experience: 1-3 Yrs
Skills: python, data analysis, mathematics, predictive analytics, power bi, programming languages, business intelligence, data analyst
Source: https://www.naukri.com/job-listings-data-analyst-conlang-new-delhi-1-to-3-years-240726502781', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'GIG Consultants', '3-7 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Product management, Business communication, Data analysis, Google Analytics, Analytical, Digital marketing, Analytics, Secondary research', 'Familiarity with data visualization tools to create interactive and dynamic reports. Di...', 'https://www.naukri.com/job-listings-data-analyst-gig-consultants-new-delhi-3-to-7-years-081225504637', NULL, NULL, 'https://www.naukri.com/gig-consultants-jobs-careers-5756738')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'GIG Consultants', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Familiarity with data visualization tools to create interactive and dynamic reports. Di...
Experience: 3-7 Yrs
Skills: Product management, Business communication, Data analysis, Google Analytics, Analytical, Digital marketing, Analytics, Secondary research
Source: https://www.naukri.com/job-listings-data-analyst-gig-consultants-new-delhi-3-to-7-years-081225504637', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Auriga Research', '2-5 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'database management, Data Analysis, Data Analyst, process improvement, Analysis, Improvement, Process improvement, Process', 'Analyze complex data sets to identify trends and patterns, providing insights to stake...', 'https://www.naukri.com/job-listings-data-analyst-auriga-research-pvt-ltd-new-delhi-2-to-5-years-040926500965', 3.6, '166 Reviews', 'https://www.naukri.com/auriga-research-jobs-careers-818442')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Auriga Research', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Analyze complex data sets to identify trends and patterns, providing insights to stake...
Experience: 2-5 Yrs
Skills: database management, Data Analysis, Data Analyst, process improvement, Analysis, Improvement, Process improvement, Process
Source: https://www.naukri.com/job-listings-data-analyst-auriga-research-pvt-ltd-new-delhi-2-to-5-years-040926500965', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'AADC-Industry & Function-AI & Data-FS Insurance-Analyst', 'Accenture', '2-5 Yrs', NULL, 'Gurugram', '2 weeks ago', 'Artificial Intelligence, DNS, Intelligence, Advanced Analytics, Ml, Analytics, Underwriting, Insurance', 'Job DescriptionEntity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceT...', 'https://www.naukri.com/job-listings-aadc-industry-function-ai-data-fs-insurance-analyst-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914568', 3.7, '84401 Reviews', 'https://www.naukri.com/accenture-jobs-careers-7682')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'AADC-Industry & Function-AI & Data-FS Insurance-Analyst', 'Accenture', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Job DescriptionEntity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceT...
Experience: 2-5 Yrs
Skills: Artificial Intelligence, DNS, Intelligence, Advanced Analytics, Ml, Analytics, Underwriting, Insurance
Source: https://www.naukri.com/job-listings-aadc-industry-function-ai-data-fs-insurance-analyst-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914568', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Achyutam International', '1-4 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Strategic planning, SQL, Data modeling, Analytics, Data Visualization, Assessment, Risk, Finance', 'Bachelor s degree in Finance, Economics, Statistics, Data Science, or a related fieldEx...', 'https://www.naukri.com/job-listings-data-analyst-achyutam-international-audit-amp-amp-amp-financial-services-new-delhi-1-to-4-years-230226504188', 4.3, '42 Reviews', 'https://www.naukri.com/achyutam-international-jobs-careers-1450310')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Achyutam International', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Bachelor s degree in Finance, Economics, Statistics, Data Science, or a related fieldEx...
Experience: 1-4 Yrs
Skills: Strategic planning, SQL, Data modeling, Analytics, Data Visualization, Assessment, Risk, Finance
Source: https://www.naukri.com/job-listings-data-analyst-achyutam-international-audit-amp-amp-amp-financial-services-new-delhi-1-to-4-years-230226504188', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Claight Corporation Expert Market Research', '0-1 Yrs', NULL, 'Noida', '3+ weeks ago', 'Data analysis, Data Analyst, Analysis, Data', 'Claight Corporation (Expert Market Research) is looking for Data Analyst to join our dy...', 'https://www.naukri.com/job-listings-data-analyst-claight-corporation-expert-market-research-noida-0-to-1-years-190225502681', 3.7, '19 Reviews', 'https://www.naukri.com/claight-corporation-expert-market-research-jobs-careers-123532339')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Claight Corporation Expert Market Research', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Claight Corporation (Expert Market Research) is looking for Data Analyst to join our dy...
Experience: 0-1 Yrs
Skills: Data analysis, Data Analyst, Analysis, Data
Source: https://www.naukri.com/job-listings-data-analyst-claight-corporation-expert-market-research-noida-0-to-1-years-190225502681', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Auriga Research', '2-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'database management, Data Analysis, Data Analyst, process improvement, Process, Management, Process improvement, DBMS', 'Analyze complex data sets to identify trends and patterns, providing insights to stake...', 'https://www.naukri.com/job-listings-data-analyst-auriga-research-pvt-ltd-gurugram-2-to-5-years-070926503948', 3.6, '166 Reviews', 'https://www.naukri.com/auriga-research-jobs-careers-818442')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Auriga Research', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Analyze complex data sets to identify trends and patterns, providing insights to stake...
Experience: 2-5 Yrs
Skills: database management, Data Analysis, Data Analyst, process improvement, Process, Management, Process improvement, DBMS
Source: https://www.naukri.com/job-listings-data-analyst-auriga-research-pvt-ltd-gurugram-2-to-5-years-070926503948', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'AADC-Industry & Functions-AI & Data-FS Insurance-Analyst 12', 'Accenture', '2-5 Yrs', NULL, 'Gurugram', '2 weeks ago', 'Advanced Analytics, DNS, Analytics, Ml, Intelligence, Underwriting, Insurance, Artificial Intelligence', 'Entity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceTitle: - Ind & F...', 'https://www.naukri.com/job-listings-aadc-industry-functions-ai-data-fs-insurance-analyst-12-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914588', 3.7, '84401 Reviews', 'https://www.naukri.com/accenture-jobs-careers-7682')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'AADC-Industry & Functions-AI & Data-FS Insurance-Analyst 12', 'Accenture', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Entity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceTitle: - Ind & F...
Experience: 2-5 Yrs
Skills: Advanced Analytics, DNS, Analytics, Ml, Intelligence, Underwriting, Insurance, Artificial Intelligence
Source: https://www.naukri.com/job-listings-aadc-industry-functions-ai-data-fs-insurance-analyst-12-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914588', '2026-11-14T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Providentia Technologies', '1-3 Yrs', NULL, 'Noida', '3+ weeks ago', 'data quality, database management, visualization, data analysis, data systems, communication and interpersonal skills, data visualization, analytical skills', 'Analyze complex data sets to identify trends and patterns. Develop and maintain databa...', 'https://www.naukri.com/job-listings-data-analyst-providentia-technologies-noida-1-to-3-years-151026500818', NULL, NULL, 'https://www.naukri.com/providentia-technologies-jobs-careers-123622845')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Providentia Technologies', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Analyze complex data sets to identify trends and patterns. Develop and maintain databa...
Experience: 1-3 Yrs
Skills: data quality, database management, visualization, data analysis, data systems, communication and interpersonal skills, data visualization, analytical skills
Source: https://www.naukri.com/job-listings-data-analyst-providentia-technologies-noida-1-to-3-years-151026500818', '2026-11-07T10:36:52.976Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Right Step Consulting', '0-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Product management, ERP, Data analysis, PHP, Data Analyst, Open source, Data mining, SQL', 'Brief Role : Data Analyst Job Description POSITION : Data Analyst REPORTS TO : Project ...', 'https://www.naukri.com/job-listings-data-analyst-right-step-consulting-gurugram-0-to-5-years-110417500945', NULL, NULL, 'https://www.naukri.com/right-step-consulting-jobs-careers-573725')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Right Step Consulting', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Brief Role : Data Analyst Job Description POSITION : Data Analyst REPORTS TO : Project ...
Experience: 0-5 Yrs
Skills: Product management, ERP, Data analysis, PHP, Data Analyst, Open source, Data mining, SQL
Source: https://www.naukri.com/job-listings-data-analyst-right-step-consulting-gurugram-0-to-5-years-110417500945', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'AADC-Industry & Functions-AI & Data-FS Insurance-Analyst 3', 'Accenture', '2-5 Yrs', NULL, 'Gurugram', '2 weeks ago', 'Underwriting, Artificial Intelligence, Ml, DNS, Advanced Analytics, Insurance, Analytics, Intelligence', 'Job DescriptionEntity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceT...', 'https://www.naukri.com/job-listings-aadc-industry-functions-ai-data-fs-insurance-analyst-3-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914499', 3.7, '84401 Reviews', 'https://www.naukri.com/accenture-jobs-careers-7682')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'AADC-Industry & Functions-AI & Data-FS Insurance-Analyst 3', 'Accenture', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Job DescriptionEntity: - Accenture AI & DataTeam: - AI & DataPractice: - FS- InsuranceT...
Experience: 2-5 Yrs
Skills: Underwriting, Artificial Intelligence, Ml, DNS, Advanced Analytics, Insurance, Analytics, Intelligence
Source: https://www.naukri.com/job-listings-aadc-industry-functions-ai-data-fs-insurance-analyst-3-accenture-solutions-pvt-ltd-gurugram-2-to-5-years-131126914499', '2026-11-14T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'AADC-Industry & Function-AI & Data-S&P-Analyst', 'Accenture', '2-7 Yrs', NULL, 'Gurugram', '3 weeks ago', 'Computer, Data management, Microsoft Azure, Cloud, AWS, Hypothesis, Analytics, Customer relationship', 'Bachelors or masters degree in computer science, engineering, data science, or a relate...', 'https://www.naukri.com/job-listings-aadc-industry-function-ai-data-s-p-analyst-accenture-solutions-pvt-ltd-gurugram-2-to-7-years-021126921468', 3.7, '84401 Reviews', 'https://www.naukri.com/accenture-jobs-careers-7682')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'AADC-Industry & Function-AI & Data-S&P-Analyst', 'Accenture', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Bachelors or masters degree in computer science, engineering, data science, or a relate...
Experience: 2-7 Yrs
Skills: Computer, Data management, Microsoft Azure, Cloud, AWS, Hypothesis, Analytics, Customer relationship
Source: https://www.naukri.com/job-listings-aadc-industry-function-ai-data-s-p-analyst-accenture-solutions-pvt-ltd-gurugram-2-to-7-years-021126921468', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'India Expo Centre & Mart', '0-1 Yrs', NULL, 'Greater Noida', '3+ weeks ago', 'tender, industry reports, csr, compliance, investor relations, corporate social responsibility, rfp, Corporate', 'Develop new recipes and menus to enhance the dining experience', 'https://www.naukri.com/job-listings-data-analyst-india-exposition-mart-ltd-greater-noida-0-to-1-years-141026501125', 3.3, '34 Reviews', 'https://www.naukri.com/india-expo-centre-mart-jobs-careers-51865')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'India Expo Centre & Mart', 'Greater Noida', 'full_time', 'onsite', NULL, NULL, 'Develop new recipes and menus to enhance the dining experience
Experience: 0-1 Yrs
Skills: tender, industry reports, csr, compliance, investor relations, corporate social responsibility, rfp, Corporate
Source: https://www.naukri.com/job-listings-data-analyst-india-exposition-mart-ltd-greater-noida-0-to-1-years-141026501125', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Arting Digital', '2-7 Yrs', NULL, 'Noida', '3+ weeks ago', 'IT services, SQL queries, Data validation, Analytical, Data structures, Data Analyst, Data quality, SQL', 'Job Summary We are looking for a Data Analyst with strong hands-on experience in SQL an...', 'https://www.naukri.com/job-listings-data-analyst-arting-digital-noida-2-to-7-years-290926503611', 4.8, '27 Reviews', 'https://www.naukri.com/arting-digital-jobs-careers-123613543')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Arting Digital', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Job Summary We are looking for a Data Analyst with strong hands-on experience in SQL an...
Experience: 2-7 Yrs
Skills: IT services, SQL queries, Data validation, Analytical, Data structures, Data Analyst, Data quality, SQL
Source: https://www.naukri.com/job-listings-data-analyst-arting-digital-noida-2-to-7-years-290926503611', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Preferred People Partners', '2-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'emerging technologies, visualization, data analysis, data governance, process improvement, data visualization, data analyst, communication skills', 'Experience working with large datasets and performing data visualization techniques.', 'https://www.naukri.com/job-listings-data-analyst-preferred-people-partners-llp-gurugram-2-to-5-years-060826502373', NULL, NULL, 'https://www.naukri.com/preferred-people-partners-jobs-careers-6885309')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Preferred People Partners', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Experience working with large datasets and performing data visualization techniques.
Experience: 2-5 Yrs
Skills: emerging technologies, visualization, data analysis, data governance, process improvement, data visualization, data analyst, communication skills
Source: https://www.naukri.com/job-listings-data-analyst-preferred-people-partners-llp-gurugram-2-to-5-years-060826502373', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Programmer / Data Analyst', 'Indo Fuji Information Technologies', '3-6 Yrs', NULL, 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', '3+ weeks ago', 'Training, Business Analyst, Quality check, Programming, Data Analyst, Research, Troubleshooting, Testing', 'and related tools and frameworks, reviewing code . written by other programmers, requir...', 'https://www.naukri.com/job-listings-programmer-data-analyst-indo-fuji-information-technologies-pvt-ltd-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-3-to-6-years-160724500800', NULL, NULL, 'https://www.naukri.com/indo-fuji-information-technologies-jobs-careers-3500602')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Programmer / Data Analyst', 'Indo Fuji Information Technologies', 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', 'full_time', 'onsite', NULL, NULL, 'and related tools and frameworks, reviewing code . written by other programmers, requir...
Experience: 3-6 Yrs
Skills: Training, Business Analyst, Quality check, Programming, Data Analyst, Research, Troubleshooting, Testing
Source: https://www.naukri.com/job-listings-programmer-data-analyst-indo-fuji-information-technologies-pvt-ltd-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-3-to-6-years-160724500800', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Experis', '6-11 Yrs', NULL, 'Hybrid - Pune, Gurugram, Bengaluru', '2 weeks ago', 'Looker, Data Visualization, SQL, Modeling, Bi, Data analysis, Quality, Retail analytics', 'Experience: Relevant experience in Data Analytics, BigQuery & Looker', 'https://www.naukri.com/job-listings-data-analyst-experis-pune-gurugram-bengaluru-6-to-11-years-121126025409', NULL, NULL, 'https://www.naukri.com/experis-jobs-careers-659933')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Experis', 'Hybrid - Pune, Gurugram, Bengaluru', 'full_time', 'hybrid', NULL, NULL, 'Experience: Relevant experience in Data Analytics, BigQuery & Looker
Experience: 6-11 Yrs
Skills: Looker, Data Visualization, SQL, Modeling, Bi, Data analysis, Quality, Retail analytics
Source: https://www.naukri.com/job-listings-data-analyst-experis-pune-gurugram-bengaluru-6-to-11-years-121126025409', '2026-11-14T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'AADC-Industry & Function-AI & Data-FS Insurance-Analyst', 'Accenture', '10-12 Yrs', NULL, 'Gurugram', '2 weeks ago', 'Computer, Docker, Microsoft Azure, Architecture, Cloud, AWS, Cloud Platform, Vision', 'Job DescriptionEntity: - Accenture AI & DataTeam: - AI & DataPractice: - AADC- Insuranc...', 'https://www.naukri.com/job-listings-aadc-industry-function-ai-data-fs-insurance-analyst-accenture-solutions-pvt-ltd-gurugram-10-to-12-years-131126914485', 3.7, '84401 Reviews', 'https://www.naukri.com/accenture-jobs-careers-7682')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'AADC-Industry & Function-AI & Data-FS Insurance-Analyst', 'Accenture', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Job DescriptionEntity: - Accenture AI & DataTeam: - AI & DataPractice: - AADC- Insuranc...
Experience: 10-12 Yrs
Skills: Computer, Docker, Microsoft Azure, Architecture, Cloud, AWS, Cloud Platform, Vision
Source: https://www.naukri.com/job-listings-aadc-industry-function-ai-data-fs-insurance-analyst-accenture-solutions-pvt-ltd-gurugram-10-to-12-years-131126914485', '2026-11-14T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Soul Miracles', '3-6 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'visualization, data analysis, data management, dashboard creation, market research, analytical skills, data analyst, research', 'p> . Employment Type - Full time . Tools Utilization: Proficiency in using data analys...', 'https://www.naukri.com/job-listings-data-analyst-soul-miracles-gurugram-3-to-6-years-070826505079', 4.4, '19 Reviews', 'https://www.naukri.com/soul-miracles-jobs-careers-7089835')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Soul Miracles', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'p> . Employment Type - Full time . Tools Utilization: Proficiency in using data analys...
Experience: 3-6 Yrs
Skills: visualization, data analysis, data management, dashboard creation, market research, analytical skills, data analyst, research
Source: https://www.naukri.com/job-listings-data-analyst-soul-miracles-gurugram-3-to-6-years-070826505079', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analysts', 'Netision Technology', '1-5 Yrs', NULL, 'Noida', '3+ weeks ago', 'Computer science, Analytical skills, Health insurance, Data analysis, Excel, SAS, Wellness, Data Analyst', 'Proven experience as a Data Analyst or similar roleExperience with data visualisation t...', 'https://www.naukri.com/job-listings-data-analysts-netision-technology-llp-noida-1-to-5-years-161025500092', 4.6, '7 Reviews', 'https://www.naukri.com/netision-technology-jobs-careers-3377606')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analysts', 'Netision Technology', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Proven experience as a Data Analyst or similar roleExperience with data visualisation t...
Experience: 1-5 Yrs
Skills: Computer science, Analytical skills, Health insurance, Data analysis, Excel, SAS, Wellness, Data Analyst
Source: https://www.naukri.com/job-listings-data-analysts-netision-technology-llp-noida-1-to-5-years-161025500092', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst (PowerBI)', 'Pharmsight', '1-2 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Strategy consulting, Data analysis, Marketing analytics, Excel, Analytical, Pharma, Competitive intelligence, Data Analyst', 'Develop, design, and deliver client-ready visualization dashboards using tools like Po...', 'https://www.naukri.com/job-listings-data-analyst-powerbi-pharmsight-research-and-analytics-gurugram-1-to-2-years-130226503494', 4.5, '5 Reviews', 'https://www.naukri.com/pharmsight-jobs-careers-124819937')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst (PowerBI)', 'Pharmsight', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Develop, design, and deliver client-ready visualization dashboards using tools like Po...
Experience: 1-2 Yrs
Skills: Strategy consulting, Data analysis, Marketing analytics, Excel, Analytical, Pharma, Competitive intelligence, Data Analyst
Source: https://www.naukri.com/job-listings-data-analyst-powerbi-pharmsight-research-and-analytics-gurugram-1-to-2-years-130226503494', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst ( Remote )', 'Infobool', '3-8 Yrs', NULL, 'Noida', '3+ weeks ago', 'Excel, Analytical, Billing, power bi, Data Analyst, KPI analysis, Advanced Excel, data visualization', 'Required Skills . Experience: 3+ Years', 'https://www.naukri.com/job-listings-data-analyst-remote-infobool-technologies-noida-3-to-8-years-050826502416', NULL, NULL, 'https://www.naukri.com/infobool-jobs-careers-124495018')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst ( Remote )', 'Infobool', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Required Skills . Experience: 3+ Years
Experience: 3-8 Yrs
Skills: Excel, Analytical, Billing, power bi, Data Analyst, KPI analysis, Advanced Excel, data visualization
Source: https://www.naukri.com/job-listings-data-analyst-remote-infobool-technologies-noida-3-to-8-years-050826502416', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Big Boy Toyz.', '1-2 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Computer science, Data analysis, VLOOKUP, Data quality, data integrity, Data mining, CRM, SQL', 'Qualifications: - Bachelors degree in Computer Science, Statistics, Mathematics, Econom...', 'https://www.naukri.com/job-listings-data-analyst-big-boy-toyz-gurugram-1-to-2-years-230626501073', 2.6, '16 Reviews', 'https://www.naukri.com/big-boy-toyz-jobs-careers-94328')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Big Boy Toyz.', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Qualifications: - Bachelors degree in Computer Science, Statistics, Mathematics, Econom...
Experience: 1-2 Yrs
Skills: Computer science, Data analysis, VLOOKUP, Data quality, data integrity, Data mining, CRM, SQL
Source: https://www.naukri.com/job-listings-data-analyst-big-boy-toyz-gurugram-1-to-2-years-230626501073', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analysts', 'Digicommerce Solutions', '4-6 Yrs', NULL, 'Noida', '3+ weeks ago', 'Analysts, Data analysis, Data', 'Digicommerce Solution LLP is looking for Data Analysts to join our dynamic team and emb...', 'https://www.naukri.com/job-listings-data-analysts-digicommerce-solution-llp-noida-4-to-6-years-070325502495', 4.4, '146 Reviews', 'https://www.naukri.com/digicommerce-solutions-jobs-careers-2871556')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analysts', 'Digicommerce Solutions', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Digicommerce Solution LLP is looking for Data Analysts to join our dynamic team and emb...
Experience: 4-6 Yrs
Skills: Analysts, Data analysis, Data
Source: https://www.naukri.com/job-listings-data-analysts-digicommerce-solution-llp-noida-4-to-6-years-070325502495', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Bonzer Business Solutions(BBS)', '3-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Data analysis, Analytical, Finance, Retail finance, SAS R, Data Analyst, Business strategy, Statistics', 'Bachelor or Master degree in CS, Math, Statistics, Engineering . Master SQL language an...', 'https://www.naukri.com/job-listings-data-analyst-bonzer-business-solutions-pvt-ltd-gurugram-3-to-5-years-261222503520', 3.8, '6 Reviews', 'https://www.naukri.com/bonzer-business-solutions-bbs-jobs-careers-1761184')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Bonzer Business Solutions(BBS)', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Bachelor or Master degree in CS, Math, Statistics, Engineering . Master SQL language an...
Experience: 3-5 Yrs
Skills: Data analysis, Analytical, Finance, Retail finance, SAS R, Data Analyst, Business strategy, Statistics
Source: https://www.naukri.com/job-listings-data-analyst-bonzer-business-solutions-pvt-ltd-gurugram-3-to-5-years-261222503520', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'DATA ANALYST For ESG & BRSR', 'Globetrend Climate Impact', '2-3 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Analytical skills, Investment analysis, Interpersonal skills, Excel, Data management, Project management, Data collection, Data Analyst', 'A passion for ESG and a good understanding of the key scientific, regulatory, and marke...', 'https://www.naukri.com/job-listings-data-analyst-for-esg-brsr-globetrend-climate-impact-gurugram-2-to-3-years-160824500438', NULL, NULL, 'https://www.naukri.com/globetrend-climate-impact-jobs-careers-124306092')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'DATA ANALYST For ESG & BRSR', 'Globetrend Climate Impact', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'A passion for ESG and a good understanding of the key scientific, regulatory, and marke...
Experience: 2-3 Yrs
Skills: Analytical skills, Investment analysis, Interpersonal skills, Excel, Data management, Project management, Data collection, Data Analyst
Source: https://www.naukri.com/job-listings-data-analyst-for-esg-brsr-globetrend-climate-impact-gurugram-2-to-3-years-160824500438', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Payoneer', '1-3 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'python, data analysis, sql queries, data validation, bi, data processing, power bi, business analysis', 'Proficient in BI and visualization tools such as Looker, Power BI, or Tableau, and buil...', 'https://www.naukri.com/job-listings-data-analyst-payoneer-gurugram-1-to-3-years-130326500049', 3.2, '19 Reviews', 'https://www.naukri.com/payoneer-jobs-careers-5295710')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Payoneer', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Proficient in BI and visualization tools such as Looker, Power BI, or Tableau, and buil...
Experience: 1-3 Yrs
Skills: python, data analysis, sql queries, data validation, bi, data processing, power bi, business analysis
Source: https://www.naukri.com/job-listings-data-analyst-payoneer-gurugram-1-to-3-years-130326500049', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Aryavart Institute Of Technology', '1-3 Yrs', NULL, 'Noida', '3+ weeks ago', 'data cleansing, Data analysis, Analytical, Data collection, Data quality, HTTP, Data mining, Operations', 'Qualifications . bachelors degree in Data Science, Statistics, Mathematics, Computer Sc...', 'https://www.naukri.com/job-listings-data-analyst-aryavart-institute-of-technology-noida-1-to-3-years-100826501308', 2, '2 Reviews', 'https://www.naukri.com/aryavart-institute-of-technology-jobs-careers-124066718')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Aryavart Institute Of Technology', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Qualifications . bachelors degree in Data Science, Statistics, Mathematics, Computer Sc...
Experience: 1-3 Yrs
Skills: data cleansing, Data analysis, Analytical, Data collection, Data quality, HTTP, Data mining, Operations
Source: https://www.naukri.com/job-listings-data-analyst-aryavart-institute-of-technology-noida-1-to-3-years-100826501308', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Nehire Technologies', '2-5 Yrs', NULL, 'Noida', '3+ weeks ago', 'database maintenance, python, data analysis, data validation, bi, power bi, business intelligence, sql', 'Excellent analytical and problem-solving skills are essential. . Ability to work collab...', 'https://www.naukri.com/job-listings-data-analyst-nehire-technology-noida-2-to-5-years-170626501107', NULL, NULL, 'https://www.naukri.com/nehire-technologies-jobs-careers-125670440')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Nehire Technologies', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Excellent analytical and problem-solving skills are essential. . Ability to work collab...
Experience: 2-5 Yrs
Skills: database maintenance, python, data analysis, data validation, bi, power bi, business intelligence, sql
Source: https://www.naukri.com/job-listings-data-analyst-nehire-technology-noida-2-to-5-years-170626501107', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Cloud Data Analyst', 'Jefferies Financial Group', '7-12 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Unix, Data analysis, Automation, Data modeling, Analytical, Social media, Investment banking, Business intelligence', 'Experience with dbt (data build tool) or similar transformation frameworks is highly pr...', 'https://www.naukri.com/job-listings-cloud-data-analyst-jefferies-group-llc-new-delhi-7-to-12-years-230426502340', 3.9, '13 Reviews', 'https://www.naukri.com/jefferies-financial-group-jobs-careers-2255778')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Cloud Data Analyst', 'Jefferies Financial Group', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Experience with dbt (data build tool) or similar transformation frameworks is highly pr...
Experience: 7-12 Yrs
Skills: Unix, Data analysis, Automation, Data modeling, Analytical, Social media, Investment banking, Business intelligence
Source: https://www.naukri.com/job-listings-cloud-data-analyst-jefferies-group-llc-new-delhi-7-to-12-years-230426502340', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Weather Risk Management Services', '3-4 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'matlab, project management, python, modeling, data analysis, statistical techniques, software testing, management skills', 'Skills and Experience . Strong analytical, modelling, communication, team and project m...', 'https://www.naukri.com/job-listings-data-analyst-wrms-gurugram-3-to-4-years-070126500021', 2.6, '95 Reviews', 'https://www.naukri.com/weather-risk-management-services-jobs-careers-558919')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Weather Risk Management Services', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Skills and Experience . Strong analytical, modelling, communication, team and project m...
Experience: 3-4 Yrs
Skills: matlab, project management, python, modeling, data analysis, statistical techniques, software testing, management skills
Source: https://www.naukri.com/job-listings-data-analyst-wrms-gurugram-3-to-4-years-070126500021', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'T&N Business Services', '2-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Data analysis, Coding, Database design, Report writing, Data Analyst, data visualization, Data mining, SQL', '. - Problem-solving skills . - Accuracy and attention to detail . - Adept at queries, w...', 'https://www.naukri.com/job-listings-data-analyst-tn-business-services-private-limited-gurugram-2-to-5-years-091122500524', 4.5, '178 Reviews', 'https://www.naukri.com/t-n-business-services-jobs-careers-123472137')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'T&N Business Services', 'Gurugram', 'full_time', 'onsite', NULL, NULL, '. - Problem-solving skills . - Accuracy and attention to detail . - Adept at queries, w...
Experience: 2-5 Yrs
Skills: Data analysis, Coding, Database design, Report writing, Data Analyst, data visualization, Data mining, SQL
Source: https://www.naukri.com/job-listings-data-analyst-tn-business-services-private-limited-gurugram-2-to-5-years-091122500524', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Purpos Planet', '4-5 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Business objects, SAS, Process improvement, XML, Javascript, Data collection, SPSS, Data mining', 'Brand Marketing, Digital Marketing Management, preferably in Beauty / Wellness (persona...', 'https://www.naukri.com/job-listings-data-analyst-purpos-planet-new-delhi-4-to-5-years-130325504352', 3.4, '28 Reviews', 'https://www.naukri.com/purpos-planet-jobs-careers-123707667')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Purpos Planet', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Brand Marketing, Digital Marketing Management, preferably in Beauty / Wellness (persona...
Experience: 4-5 Yrs
Skills: Business objects, SAS, Process improvement, XML, Javascript, Data collection, SPSS, Data mining
Source: https://www.naukri.com/job-listings-data-analyst-purpos-planet-new-delhi-4-to-5-years-130325504352', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Origin Hr', '3-8 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Looker, Data extraction, SQL, Bi, Extraction, Mathematics, Tools, DBMS', 'Bachelor s degree in Data Science, Statistics, Computer Science, Economics, Mathematics...', 'https://www.naukri.com/job-listings-data-analyst-origin-hr-new-delhi-3-to-8-years-090926503969', 3.5, '6 Reviews', 'https://www.naukri.com/origin-hr-jobs-careers-212713')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Origin Hr', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Bachelor s degree in Data Science, Statistics, Computer Science, Economics, Mathematics...
Experience: 3-8 Yrs
Skills: Looker, Data extraction, SQL, Bi, Extraction, Mathematics, Tools, DBMS
Source: https://www.naukri.com/job-listings-data-analyst-origin-hr-new-delhi-3-to-8-years-090926503969', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Rightwave Infosolutions', '3-8 Yrs', NULL, 'Noida', '3+ weeks ago', 'Process design, Google Analytics, Linguistics, Market research, Data quality, Data Analyst, Reporting tools, CRM', 'Not only do we provide competitive compensation, but our employees have the opportunity...', 'https://www.naukri.com/job-listings-data-analyst-rightwave-infosolutions-pvt-ltd-noida-3-to-8-years-251024501716', 2.8, '20 Reviews', 'https://www.naukri.com/rightwave-infosolutions-jobs-careers-22327')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Rightwave Infosolutions', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Not only do we provide competitive compensation, but our employees have the opportunity...
Experience: 3-8 Yrs
Skills: Process design, Google Analytics, Linguistics, Market research, Data quality, Data Analyst, Reporting tools, CRM
Source: https://www.naukri.com/job-listings-data-analyst-rightwave-infosolutions-pvt-ltd-noida-3-to-8-years-251024501716', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Qapitol Qa', '4-9 Yrs', NULL, 'Noida', '3+ weeks ago', 'Data modeling, Analytical, power bi, Data Analyst, Data quality, data visualization, Stakeholder management, SQL', 'We are looking for a detail-oriented Data Analyst with 4+ years of experience to transf...', 'https://www.naukri.com/job-listings-data-analyst-qapitol-qa-services-private-limited-noida-4-to-9-years-210726502477', 3.8, '173 Reviews', 'https://www.naukri.com/qapitol-qa-jobs-careers-2492928')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Qapitol Qa', 'Noida', 'full_time', 'onsite', NULL, NULL, 'We are looking for a detail-oriented Data Analyst with 4+ years of experience to transf...
Experience: 4-9 Yrs
Skills: Data modeling, Analytical, power bi, Data Analyst, Data quality, data visualization, Stakeholder management, SQL
Source: https://www.naukri.com/job-listings-data-analyst-qapitol-qa-services-private-limited-noida-4-to-9-years-210726502477', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Origin Hr', '4-9 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Metrics, Power Bi, Data extraction, SQL, Data modeling, Science, Analysis, Data Manipulation', 'Bachelor s degree in Data Science, Statistics, Computer Science, Economics, Mathematics...', 'https://www.naukri.com/job-listings-data-analyst-origin-hr-new-delhi-4-to-9-years-010926500803', 3.5, '6 Reviews', 'https://www.naukri.com/origin-hr-jobs-careers-212713')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Origin Hr', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Bachelor s degree in Data Science, Statistics, Computer Science, Economics, Mathematics...
Experience: 4-9 Yrs
Skills: Metrics, Power Bi, Data extraction, SQL, Data modeling, Science, Analysis, Data Manipulation
Source: https://www.naukri.com/job-listings-data-analyst-origin-hr-new-delhi-4-to-9-years-010926500803', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'ServiceNow Developer - CMDB Data Analyst', 'Shashwath Solution', '5-7 Yrs', NULL, 'Noida', '2 weeks ago', 'HTML, Process automation, Data management, Servicenow, Modeling, Data analysis, Quality, ITSM', 'Preferred Skills: ServiceNow certifications (e.g., Certified Application Developer)Requ...', 'https://www.naukri.com/job-listings-servicenow-developer-cmdb-data-analyst-shashwath-solution-noida-5-to-7-years-111126929116', NULL, NULL, 'https://www.naukri.com/shashwath-solution-jobs-careers-123596983')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'ServiceNow Developer - CMDB Data Analyst', 'Shashwath Solution', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Preferred Skills: ServiceNow certifications (e.g., Certified Application Developer)Requ...
Experience: 5-7 Yrs
Skills: HTML, Process automation, Data management, Servicenow, Modeling, Data analysis, Quality, ITSM
Source: https://www.naukri.com/job-listings-servicenow-developer-cmdb-data-analyst-shashwath-solution-noida-5-to-7-years-111126929116', '2026-11-14T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst || Age above 30yrs || Reputed Company in Gurgaon', 'Manufacturing Firm (Undisclosed)', '1-5 Yrs', '3-4 Lacs PA', 'Gurugram', '3 weeks ago', 'Data analysis, Cleansing, Data analytics, Analysis, Company, Tools, Bi Tools, Data collection', 'Collect data from multiple internal sources. Clean, validate, and standardize datasets ...', 'https://www.naukri.com/job-listings-data-analyst-age-above-30yrs-reputed-company-in-gurgaon-good-hr-services-gurugram-1-to-5-years-041126025078', NULL, NULL, 'https://www.naukri.com/manufacturing-firm-undisclosed-jobs-careers-125554562')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst || Age above 30yrs || Reputed Company in Gurgaon', 'Manufacturing Firm (Undisclosed)', 'Gurugram', 'full_time', 'onsite', 300000, 400000, 'Collect data from multiple internal sources. Clean, validate, and standardize datasets ...
Experience: 1-5 Yrs
Salary: 3-4 Lacs PA
Skills: Data analysis, Cleansing, Data analytics, Analysis, Company, Tools, Bi Tools, Data collection
Source: https://www.naukri.com/job-listings-data-analyst-age-above-30yrs-reputed-company-in-gurgaon-good-hr-services-gurugram-1-to-5-years-041126025078', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Awesome Analytics', '1-4 Yrs', NULL, 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', '3+ weeks ago', 'excel, macros, data analysis, vba, mis, advanced excel, msbi, Analysis', 'Bachelors or Masters degree in Data Analytics / Data ScienceTechnical Skills: Minimum 2...', 'https://www.naukri.com/job-listings-data-analyst-awesome-analytics-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-1-to-4-years-290425501607', 5, '6 Reviews', 'https://www.naukri.com/awesome-analytics-jobs-careers-124595242')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Awesome Analytics', 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', 'full_time', 'onsite', NULL, NULL, 'Bachelors or Masters degree in Data Analytics / Data ScienceTechnical Skills: Minimum 2...
Experience: 1-4 Yrs
Skills: excel, macros, data analysis, vba, mis, advanced excel, msbi, Analysis
Source: https://www.naukri.com/job-listings-data-analyst-awesome-analytics-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-1-to-4-years-290425501607', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Fleetx.ai', '1-3 Yrs', '4-7 Lacs PA', 'Gurugram', '3+ weeks ago', 'Management, Excel, Sales, Sales operations, Data analysis, Operations, Data', 'Role & responsibilities Build and maintain sales dashboards and reports covering pipel...', 'https://www.naukri.com/job-listings-data-analyst-fleetx-ai-gurugram-1-to-3-years-291026030398', 3.1, '347 Reviews', 'https://www.naukri.com/fleetx-jobs-careers-4750230')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Fleetx.ai', 'Gurugram', 'full_time', 'onsite', 400000, 700000, 'Role & responsibilities Build and maintain sales dashboards and reports covering pipel...
Experience: 1-3 Yrs
Salary: 4-7 Lacs PA
Skills: Management, Excel, Sales, Sales operations, Data analysis, Operations, Data
Source: https://www.naukri.com/job-listings-data-analyst-fleetx-ai-gurugram-1-to-3-years-291026030398', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Exciting Data Analyst Opportunity with Coforge', 'Coforge', '2-6 Yrs', '10-20 Lacs PA', 'Delhi / NCR', '3+ weeks ago', 'Data warehousing, SQL, Data, Data analysis, Warehouse, ETL', 'Required Skills: . Strong SQL Eligibility: . BTech / BCA / MCA only Experience: 8 - 6 Y...', 'https://www.naukri.com/job-listings-exciting-data-analyst-opportunity-with-coforge-coforge-delhi-ncr-2-to-6-years-301026020846', 3.2, '10422 Reviews', 'https://www.naukri.com/coforge-jobs-careers-24468')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Exciting Data Analyst Opportunity with Coforge', 'Coforge', 'Delhi / NCR', 'full_time', 'onsite', 1000000, 2000000, 'Required Skills: . Strong SQL Eligibility: . BTech / BCA / MCA only Experience: 8 - 6 Y...
Experience: 2-6 Yrs
Salary: 10-20 Lacs PA
Skills: Data warehousing, SQL, Data, Data analysis, Warehouse, ETL
Source: https://www.naukri.com/job-listings-exciting-data-analyst-opportunity-with-coforge-coforge-delhi-ncr-2-to-6-years-301026020846', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'MS Guide World', '1-3 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Data extraction, Machine learning, Machine, SQL, Talent acquisition, Analysis, Intelligence, Data processing', 'A leading organization is seeking a skilled Data Analyst to join their team. The ideal...', 'https://www.naukri.com/job-listings-data-analyst-ms-guide-world-new-delhi-1-to-3-years-260225502831', NULL, NULL, 'https://www.naukri.com/ms-guide-world-jobs-careers-124651410')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'MS Guide World', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'A leading organization is seeking a skilled Data Analyst to join their team. The ideal...
Experience: 1-3 Yrs
Skills: Data extraction, Machine learning, Machine, SQL, Talent acquisition, Analysis, Intelligence, Data processing
Source: https://www.naukri.com/job-listings-data-analyst-ms-guide-world-new-delhi-1-to-3-years-260225502831', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Right Step Consulting', '2-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Tracking, Policies, Analytical, Market research, Data Analyst, Data mining, Real estate, Forecasting', 'Brief Role : Data Analyst - Bangalore- Real Estate Company Job Description Role and Res...', 'https://www.naukri.com/job-listings-data-analyst-right-step-consulting-gurugram-2-to-5-years-110417501439', NULL, NULL, 'https://www.naukri.com/right-step-consulting-jobs-careers-573725')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Right Step Consulting', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Brief Role : Data Analyst - Bangalore- Real Estate Company Job Description Role and Res...
Experience: 2-5 Yrs
Skills: Tracking, Policies, Analytical, Market research, Data Analyst, Data mining, Real estate, Forecasting
Source: https://www.naukri.com/job-listings-data-analyst-right-step-consulting-gurugram-2-to-5-years-110417501439', '2026-11-07T10:36:52.977Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'RIGHT STEP CONSULTING PRIVATE LIMITED', '3-6 Yrs', NULL, 'New Delhi, Gurugram', '3+ weeks ago', 'Visual Basic, MySQL, Data Analyst, KPO, Business Objects, Oracle, Business intelligence, Macros', 'Education-UG: Any Graduate - Any Specialization PG:Any Postgraduate, Post Graduation No...', 'https://www.naukri.com/job-listings-data-analyst-right-step-consulting-private-limited-delhi-gurgaon-3-to-6-years-110417501247', NULL, NULL, 'https://www.naukri.com/right-step-consulting-jobs-careers-573725')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'RIGHT STEP CONSULTING PRIVATE LIMITED', 'New Delhi, Gurugram', 'full_time', 'onsite', NULL, NULL, 'Education-UG: Any Graduate - Any Specialization PG:Any Postgraduate, Post Graduation No...
Experience: 3-6 Yrs
Skills: Visual Basic, MySQL, Data Analyst, KPO, Business Objects, Oracle, Business intelligence, Macros
Source: https://www.naukri.com/job-listings-data-analyst-right-step-consulting-private-limited-delhi-gurgaon-3-to-6-years-110417501247', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Exciting Data Analyst Opportunity with Coforge', 'Coforge', '2-6 Yrs', NULL, 'Delhi / NCR', '3+ weeks ago', 'SQL, Data warehousing, ETL, Data analysis, Data, Warehouse', 'Required Skills: . Strong SQL Experience: 8 - 6 YearsWillingness to work from Noida', 'https://www.naukri.com/job-listings-exciting-data-analyst-opportunity-with-coforge-coforge-delhi-ncr-2-to-6-years-301026012834', 3.2, '10422 Reviews', 'https://www.naukri.com/coforge-jobs-careers-24468')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Exciting Data Analyst Opportunity with Coforge', 'Coforge', 'Delhi / NCR', 'full_time', 'onsite', NULL, NULL, 'Required Skills: . Strong SQL Experience: 8 - 6 YearsWillingness to work from Noida
Experience: 2-6 Yrs
Skills: SQL, Data warehousing, ETL, Data analysis, Data, Warehouse
Source: https://www.naukri.com/job-listings-exciting-data-analyst-opportunity-with-coforge-coforge-delhi-ncr-2-to-6-years-301026012834', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'PB Partners', '2-3 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Data Analyst, Data analysis, Data', 'PB Partners is looking for Data Analyst to join our dynamic team and embark on a reward...', 'https://www.naukri.com/job-listings-data-analyst-pb-partners-gurugram-2-to-3-years-180325507362', 3.3, '160 Reviews', 'https://www.naukri.com/pb-partners-jobs-careers-124504116')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'PB Partners', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'PB Partners is looking for Data Analyst to join our dynamic team and embark on a reward...
Experience: 2-3 Yrs
Skills: Data Analyst, Data analysis, Data
Source: https://www.naukri.com/job-listings-data-analyst-pb-partners-gurugram-2-to-3-years-180325507362', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Techplus Media', '2-3 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Data Analyst, Data analysis, Data', 'TECHPLUS MEDIA PRIVATE LIMITED is looking for Data Analyst to join our dynamic team and...', 'https://www.naukri.com/job-listings-data-analyst-techplus-media-private-limited-new-delhi-2-to-3-years-010724501510', 4, '13 Reviews', 'https://www.naukri.com/techplus-media-jobs-careers-747003')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Techplus Media', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'TECHPLUS MEDIA PRIVATE LIMITED is looking for Data Analyst to join our dynamic team and...
Experience: 2-3 Yrs
Skills: Data Analyst, Data analysis, Data
Source: https://www.naukri.com/job-listings-data-analyst-techplus-media-private-limited-new-delhi-2-to-3-years-010724501510', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Logic Planet', '3-6 Yrs', NULL, 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', '3+ weeks ago', 'llm, data analyst, finance, healthcare, Data analysis, Data', 'Data Analyst profiles (around 3 years of experience) who have strong experience in Data...', 'https://www.naukri.com/job-listings-data-analyst-logicplanet-it-services-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-3-to-6-years-200226504752', 2.7, '70 Reviews', 'https://www.naukri.com/logic-planet-jobs-careers-278247')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Logic Planet', 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', 'full_time', 'onsite', NULL, NULL, 'Data Analyst profiles (around 3 years of experience) who have strong experience in Data...
Experience: 3-6 Yrs
Skills: llm, data analyst, finance, healthcare, Data analysis, Data
Source: https://www.naukri.com/job-listings-data-analyst-logicplanet-it-services-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-3-to-6-years-200226504752', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'STP Research', '1-4 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Data Analyst, Data, Data analysis', 'STP Research is looking for Data Analyst to join our dynamic team and embark on a rewar...', 'https://www.naukri.com/job-listings-data-analyst-stp-research-new-delhi-1-to-4-years-300524501466', NULL, NULL, 'https://www.naukri.com/stp-research-jobs-careers-124231254')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'STP Research', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'STP Research is looking for Data Analyst to join our dynamic team and embark on a rewar...
Experience: 1-4 Yrs
Skills: Data Analyst, Data, Data analysis
Source: https://www.naukri.com/job-listings-data-analyst-stp-research-new-delhi-1-to-4-years-300524501466', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Econometric Data Analyst', 'Micro1', '2-7 Yrs', NULL, 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', '3+ weeks ago', 'python, r, economics, data analysis, econometrics, automation, c, data science', 'Masters or PhD in Economics, Statistics, Data Science, or related field is preferredExp...', 'https://www.naukri.com/job-listings-econometric-data-analyst-micro1-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-2-to-7-years-100826500875', NULL, NULL, 'https://www.naukri.com/micro1-jobs-careers-124223370')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Econometric Data Analyst', 'Micro1', 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', 'full_time', 'onsite', NULL, NULL, 'Masters or PhD in Economics, Statistics, Data Science, or related field is preferredExp...
Experience: 2-7 Yrs
Skills: python, r, economics, data analysis, econometrics, automation, c, data science
Source: https://www.naukri.com/job-listings-econometric-data-analyst-micro1-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-2-to-7-years-100826500875', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Sustainability Data Analyst', 'BSI Group', '4-5 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Data analysis, Automation, ISO, Aerospace, Analytical, Reconciliation, Data collection, Healthcare', 'Desirable Criteria: Experience working with ESG / GHG reporting platforms (e.g', 'https://www.naukri.com/job-listings-sustainability-data-analyst-bsi-new-delhi-4-to-5-years-180526503671', 3.8, '76 Reviews', 'https://www.naukri.com/bsi-group-jobs-careers-145749')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Sustainability Data Analyst', 'BSI Group', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Desirable Criteria: Experience working with ESG / GHG reporting platforms (e.g
Experience: 4-5 Yrs
Skills: Data analysis, Automation, ISO, Aerospace, Analytical, Reconciliation, Data collection, Healthcare
Source: https://www.naukri.com/job-listings-sustainability-data-analyst-bsi-new-delhi-4-to-5-years-180526503671', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Squircle IT', '3-8 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Data analysis, Excel, query, Data collection, Data Analyst, Management, Powerpoint, Collections', 'Required to work in Overlapping EST shift. Need a 3 years Graduate candidate in Gurgaon...', 'https://www.naukri.com/job-listings-data-analyst-squircle-it-consulting-services-pvt-ltd-gurugram-3-to-8-years-290526508099', NULL, NULL, 'https://www.naukri.com/squircle-it-jobs-careers-1845860')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Squircle IT', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Required to work in Overlapping EST shift. Need a 3 years Graduate candidate in Gurgaon...
Experience: 3-8 Yrs
Skills: Data analysis, Excel, query, Data collection, Data Analyst, Management, Powerpoint, Collections
Source: https://www.naukri.com/job-listings-data-analyst-squircle-it-consulting-services-pvt-ltd-gurugram-3-to-8-years-290526508099', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Gyantu', '2-7 Yrs', NULL, 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', '3+ weeks ago', 'Training, E-learning, Database design, Analytical, Database, Data Analyst, Troubleshooting, Data mining', 'Good written and verbal communication skills. Education: . Bachelors degree in Computer...', 'https://www.naukri.com/job-listings-data-analyst-gyantu-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-2-to-7-years-150424501151', NULL, NULL, 'https://www.naukri.com/gyantu-jobs-careers-6797715')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Gyantu', 'New Delhi, Kolkata, Mumbai, Hyderabad, Pune, Chennai, Bengaluru', 'full_time', 'onsite', NULL, NULL, 'Good written and verbal communication skills. Education: . Bachelors degree in Computer...
Experience: 2-7 Yrs
Skills: Training, E-learning, Database design, Analytical, Database, Data Analyst, Troubleshooting, Data mining
Source: https://www.naukri.com/job-listings-data-analyst-gyantu-kolkata-mumbai-new-delhi-hyderabad-pune-chennai-bengaluru-2-to-7-years-150424501151', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'TMD - The Modern Dimension', '3-8 Yrs', NULL, 'New Delhi', '3+ weeks ago', 'Business Intelligence, R, Power Bi, Sql Server, Tableau, Oracle, Intelligence, Data analysis', 'Responsibilities . Building advanced workflows using Alteryx . 3 years- experience in a...', 'https://www.naukri.com/job-listings-data-analyst-tmd-the-modern-dimension-new-delhi-3-to-8-years-300821501009', NULL, NULL, 'https://www.naukri.com/tmd-the-modern-dimension-jobs-careers-3825170')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'TMD - The Modern Dimension', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Responsibilities . Building advanced workflows using Alteryx . 3 years- experience in a...
Experience: 3-8 Yrs
Skills: Business Intelligence, R, Power Bi, Sql Server, Tableau, Oracle, Intelligence, Data analysis
Source: https://www.naukri.com/job-listings-data-analyst-tmd-the-modern-dimension-new-delhi-3-to-8-years-300821501009', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'RIGHT STEP CONSULTING PRIVATE LIMITED', '2-5 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'BPO, ERP, Data analysis, Business Analyst, Data collection, System design, Data Analyst, Data quality', 'Brief Role : Job Description We are looking for a Data Analyst who will be responsible ...', 'https://www.naukri.com/job-listings-data-analyst-right-step-consulting-private-limited-gurgaon-2-to-5-years-090617500171', NULL, NULL, 'https://www.naukri.com/right-step-consulting-jobs-careers-573725')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'RIGHT STEP CONSULTING PRIVATE LIMITED', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Brief Role : Job Description We are looking for a Data Analyst who will be responsible ...
Experience: 2-5 Yrs
Skills: BPO, ERP, Data analysis, Business Analyst, Data collection, System design, Data Analyst, Data quality
Source: https://www.naukri.com/job-listings-data-analyst-right-step-consulting-private-limited-gurgaon-2-to-5-years-090617500171', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Object Technology Solutions', '5-8 Yrs', '2-7 Lacs PA', 'Noida, Indore, Bina', '3+ weeks ago', 'Power Bi, ETL, Machine Learning, Python, SQL, Data Visualization, Data Modeling, Machine', 'Certification in Machine learning-based courses through certified agencies Machine Lear...', 'https://www.naukri.com/job-listings-data-analyst-object-technology-solutions-noida-indore-bina-5-to-8-years-300926009911', 4, '225 Reviews', 'https://www.naukri.com/object-technology-solutions-jobs-careers-656281')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Object Technology Solutions', 'Noida, Indore, Bina', 'full_time', 'onsite', 200000, 700000, 'Certification in Machine learning-based courses through certified agencies Machine Lear...
Experience: 5-8 Yrs
Salary: 2-7 Lacs PA
Skills: Power Bi, ETL, Machine Learning, Python, SQL, Data Visualization, Data Modeling, Machine
Source: https://www.naukri.com/job-listings-data-analyst-object-technology-solutions-noida-indore-bina-5-to-8-years-300926009911', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'ServiceNow Developer - CMDB Data Analyst', 'Shashwath Solution', '5-7 Yrs', NULL, 'Noida', '2 weeks ago', 'Data modeling, Servicenow, Data management, Modeling, Development, Incident management, Incident, Data analysis', 'Preferred Skills: . ServiceNow certifications (e.g., Certified Application Developer) ...', 'https://www.naukri.com/job-listings-servicenow-developer-cmdb-data-analyst-shashwath-solution-noida-5-to-7-years-111126927133', NULL, NULL, 'https://www.naukri.com/shashwath-solution-jobs-careers-123596983')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'ServiceNow Developer - CMDB Data Analyst', 'Shashwath Solution', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Preferred Skills: . ServiceNow certifications (e.g., Certified Application Developer) ...
Experience: 5-7 Yrs
Skills: Data modeling, Servicenow, Data management, Modeling, Development, Incident management, Incident, Data analysis
Source: https://www.naukri.com/job-listings-servicenow-developer-cmdb-data-analyst-shashwath-solution-noida-5-to-7-years-111126927133', '2026-11-14T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Intern - Data Analyst', 'Visint Health Care', 'No fixed duration', 'Unpaid', 'Gurugram', 'Starts in 1-3 months', NULL, NULL, 'https://www.naukri.com/job-listings-intern-data-analyst-visint-health-care-gurugram-0-to-1-years-271126505839', NULL, NULL, 'https://www.naukri.com/visint-health-care-jobs-careers-125962322')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Intern - Data Analyst', 'Visint Health Care', 'Gurugram', 'internship', 'onsite', NULL, NULL, 'Experience: No fixed duration
Salary: Unpaid
Source: https://www.naukri.com/job-listings-intern-data-analyst-visint-health-care-gurugram-0-to-1-years-271126505839', '2026-08-30T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Intern - Data Analyst', 'Visit Health', '0-1 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'Data analysis, Intern, Nutrition, Analytical, Healthcare, Data Analyst, Analytics, SQL', '. Visit Health Empowering workplaces with accessible, affordable, and impactful healthc...', 'https://www.naukri.com/job-listings-intern-data-analyst-visit-health-gurugram-0-to-1-years-290126506895', 2.7, '202 Reviews', 'https://www.naukri.com/visit-health-jobs-careers-3069438')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Intern - Data Analyst', 'Visit Health', 'Gurugram', 'internship', 'onsite', NULL, NULL, '. Visit Health Empowering workplaces with accessible, affordable, and impactful healthc...
Experience: 0-1 Yrs
Skills: Data analysis, Intern, Nutrition, Analytical, Healthcare, Data Analyst, Analytics, SQL
Source: https://www.naukri.com/job-listings-intern-data-analyst-visit-health-gurugram-0-to-1-years-290126506895', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analysts', 'Patio Digital', '3-6 Yrs', NULL, 'Faridabad', '3+ weeks ago', 'Excel, Data entry, Data analysis, Analysts, Data', 'Desirable candidates must be proficient in data entry, MS excel and must be detail orie...', 'https://www.naukri.com/job-listings-data-analysts-patio-digital-faridabad-3-to-6-years-251119500170', 3.7, '6 Reviews', 'https://www.naukri.com/patio-digital-jobs-careers-5252042')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analysts', 'Patio Digital', 'Faridabad', 'full_time', 'onsite', NULL, NULL, 'Desirable candidates must be proficient in data entry, MS excel and must be detail orie...
Experience: 3-6 Yrs
Skills: Excel, Data entry, Data analysis, Analysts, Data
Source: https://www.naukri.com/job-listings-data-analysts-patio-digital-faridabad-3-to-6-years-251119500170', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Analyst, Data', 'Arise Virtual Solutions', '4-5 Yrs', NULL, 'New Delhi', '2 weeks ago', 'Customer satisfaction, Data Visualization, SQL, Business Requirements, Data analysis, Communication skills, Equity, Requirements', 'Maintain publish comprehensive reports at day level, week level, month quarter level in...', 'https://www.naukri.com/job-listings-analyst-data-arise-virtual-solutions-new-delhi-4-to-5-years-121126502448', 3.2, '21 Reviews', 'https://www.naukri.com/arise-virtual-solutions-jobs-careers-2249722')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Analyst, Data', 'Arise Virtual Solutions', 'New Delhi', 'full_time', 'onsite', NULL, NULL, 'Maintain publish comprehensive reports at day level, week level, month quarter level in...
Experience: 4-5 Yrs
Skills: Customer satisfaction, Data Visualization, SQL, Business Requirements, Data analysis, Communication skills, Equity, Requirements
Source: https://www.naukri.com/job-listings-analyst-data-arise-virtual-solutions-new-delhi-4-to-5-years-121126502448', '2026-11-14T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Bhago Mobility Solutions', '2-3 Yrs', NULL, 'Gurugram', '3+ weeks ago', 'data analysis, modeling, data validation, bi, documentation, power bi, problem solving, machine learning', 'Strong understanding of data analysis principles, including statistical modeling and ma...', 'https://www.naukri.com/job-listings-data-analyst-bhago-mobility-gurugram-2-to-3-years-110626500883', NULL, NULL, 'https://www.naukri.com/bhago-mobility-solutions-jobs-careers-123886455')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Bhago Mobility Solutions', 'Gurugram', 'full_time', 'onsite', NULL, NULL, 'Strong understanding of data analysis principles, including statistical modeling and ma...
Experience: 2-3 Yrs
Skills: data analysis, modeling, data validation, bi, documentation, power bi, problem solving, machine learning
Source: https://www.naukri.com/job-listings-data-analyst-bhago-mobility-gurugram-2-to-3-years-110626500883', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'Han Digital Solution', '1-2 Yrs', NULL, 'New Delhi, Lakshadweep, Panaji, Dadra & Nagar Haveli, Nagar, North & Middle Andaman, Daman & Diu, Jammu', '3+ weeks ago', 'Analytical skills, Data analysis, Sales, Data collection, Programming, Healthcare, data visualization, Public health', '. Technical Skills: Proficiency in data analysis tools and programming languages like S...', 'https://www.naukri.com/job-listings-data-analyst-han-digital-solution-lakshadweep-panaji-dadra-nagar-haveli-nagar-north-middle-andaman-daman-diu-new-delhi-jammu-1-to-2-years-241125506140', NULL, NULL, 'https://www.naukri.com/han-digital-solution-jobs-careers-6576')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'Han Digital Solution', 'New Delhi, Lakshadweep, Panaji, Dadra & Nagar Haveli, Nagar, North & Middle Andaman, Daman & Diu, Jammu', 'full_time', 'onsite', NULL, NULL, '. Technical Skills: Proficiency in data analysis tools and programming languages like S...
Experience: 1-2 Yrs
Skills: Analytical skills, Data analysis, Sales, Data collection, Programming, Healthcare, data visualization, Public health
Source: https://www.naukri.com/job-listings-data-analyst-han-digital-solution-lakshadweep-panaji-dadra-nagar-haveli-nagar-north-middle-andaman-daman-diu-new-delhi-jammu-1-to-2-years-241125506140', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analysts', 'Pratyaksha Medi Care', '1-2 Yrs', NULL, 'Noida', '3+ weeks ago', 'data science, SPSS, WinCross, Data analysis, Analysts, Science, Data', 'Pratyaksh Medical Care is looking for Data Analysts to join our dynamic team and embark...', 'https://www.naukri.com/job-listings-data-analysts-pratyaksh-medical-care-noida-1-to-2-years-020524501260', NULL, NULL, 'https://www.naukri.com/pratyaksha-medi-care-jobs-careers-124188626')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analysts', 'Pratyaksha Medi Care', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Pratyaksh Medical Care is looking for Data Analysts to join our dynamic team and embark...
Experience: 1-2 Yrs
Skills: data science, SPSS, WinCross, Data analysis, Analysts, Science, Data
Source: https://www.naukri.com/job-listings-data-analysts-pratyaksh-medical-care-noida-1-to-2-years-020524501260', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst - Intern', 'Claight Corporation Expert Market Research', '0-1 Yrs', NULL, 'Noida', '3+ weeks ago', 'Data analysis, Intern, Data Analyst, Analytics, Analysis, Data', 'LOOKING FOR SOMEONE WITH Educational Background: . Enrolled in or recently graduated fr...', 'https://www.naukri.com/job-listings-data-analyst-intern-claight-corporation-expert-market-research-noida-0-to-1-years-100325502618', 3.7, '19 Reviews', 'https://www.naukri.com/claight-corporation-expert-market-research-jobs-careers-123532339')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst - Intern', 'Claight Corporation Expert Market Research', 'Noida', 'internship', 'onsite', NULL, NULL, 'LOOKING FOR SOMEONE WITH Educational Background: . Enrolled in or recently graduated fr...
Experience: 0-1 Yrs
Skills: Data analysis, Intern, Data Analyst, Analytics, Analysis, Data
Source: https://www.naukri.com/job-listings-data-analyst-intern-claight-corporation-expert-market-research-noida-0-to-1-years-100325502618', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'COMPETENT SOFTWARE (CS)', '1-3 Yrs', NULL, 'Noida', '3+ weeks ago', 'Data Analyst, Data analysis, Data', 'Providing technical expertise in data storage structures, data mining, and data cleansi...', 'https://www.naukri.com/job-listings-data-analyst-competent-software-noida-1-to-3-years-170925501984', 3.2, '328 Reviews', 'https://www.naukri.com/competent-cs-jobs-careers-108899')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'COMPETENT SOFTWARE (CS)', 'Noida', 'full_time', 'onsite', NULL, NULL, 'Providing technical expertise in data storage structures, data mining, and data cleansi...
Experience: 1-3 Yrs
Skills: Data Analyst, Data analysis, Data
Source: https://www.naukri.com/job-listings-data-analyst-competent-software-noida-1-to-3-years-170925501984', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
WITH r AS (
  INSERT INTO scraped_jobs (source, title, company, experience, salary, location, posted, skills, job_description, link, company_rating, company_reviews, company_page)
  VALUES ('naukri', 'Data Analyst', 'BYR Insurance Brokers Pvt. Ltd.', '3-8 Yrs', '3-6 Lacs PA', 'New Delhi(Peeragarhi)', '3 weeks ago', 'Bi, Data analysis, MIS reporting, Analysis, Macros, Excel, Advanced Excel, MIS', 'Roles and ResponsibilitiesDevelop and maintain databases using advanced Excel technique...', 'https://www.naukri.com/job-listings-data-analyst-byr-insurance-brokers-pvt-ltd-new-delhi-3-to-8-years-021126009714', 2.9, '29 Reviews', 'https://www.naukri.com/byr-insurance-brokers-jobs-careers-124825407')
  ON CONFLICT (link) WHERE link IS NOT NULL DO NOTHING RETURNING id
), jb AS (
  INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max, description, created_at)
  SELECT (SELECT id FROM users WHERE email = 'scraped-jobs@role.local' AND is_deleted = 0), 'Data Analyst', 'BYR Insurance Brokers Pvt. Ltd.', 'New Delhi(Peeragarhi)', 'full_time', 'onsite', 300000, 600000, 'Roles and ResponsibilitiesDevelop and maintain databases using advanced Excel technique...
Experience: 3-8 Yrs
Salary: 3-6 Lacs PA
Skills: Bi, Data analysis, MIS reporting, Analysis, Macros, Excel, Advanced Excel, MIS
Source: https://www.naukri.com/job-listings-data-analyst-byr-insurance-brokers-pvt-ltd-new-delhi-3-to-8-years-021126009714', '2026-11-07T10:36:52.978Z'
  FROM r RETURNING id
)
UPDATE scraped_jobs SET job_id = (SELECT id FROM jb) WHERE id = (SELECT id FROM r);
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'Weblink.In', '₹3,00,000 - ₹3,75,000 a year', 'Delhi', NULL, '₹3,00,000 - ₹3,75,000 a year'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'Weblink.In' AND location IS NOT DISTINCT FROM 'Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'WinZO', NULL, 'Delhi, Delhi', NULL, NULL
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'WinZO' AND location IS NOT DISTINCT FROM 'Delhi, Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'gHRig People Solutions', '₹4,50,000 a year', 'Delhi', NULL, '₹4,50,000 a year'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'gHRig People Solutions' AND location IS NOT DISTINCT FROM 'Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'Deloitte', NULL, 'Delhi', NULL, NULL
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'Deloitte' AND location IS NOT DISTINCT FROM 'Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'HCLTech', NULL, 'Delhi, Delhi', NULL, NULL
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'HCLTech' AND location IS NOT DISTINCT FROM 'Delhi, Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'Riskbirbal Insurance Brokers Pvt Ltd', 'Up to ₹30,000 a month', 'Delhi, Delhi', NULL, 'Up to ₹30,000 a month'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'Riskbirbal Insurance Brokers Pvt Ltd' AND location IS NOT DISTINCT FROM 'Delhi, Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'KHP REMOTE FTE PVT LTD', '₹4,00,000 - ₹7,00,000 a year', 'Patparganj, Delhi, Delhi', NULL, '₹4,00,000 - ₹7,00,000 a year'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'KHP REMOTE FTE PVT LTD' AND location IS NOT DISTINCT FROM 'Patparganj, Delhi, Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'Monga''s', '₹25,000 - ₹45,000 a month', 'Delhi', NULL, '₹25,000 - ₹45,000 a month'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'Monga''s' AND location IS NOT DISTINCT FROM 'Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'Kerner Norland', '₹60,000 - ₹1,00,000 a month', 'Delhi', 'Full-time +1', '₹60,000 - ₹1,00,000 a month
Full-time +1'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'Kerner Norland' AND location IS NOT DISTINCT FROM 'Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'IMMUNOSCIENCES', '₹30,000 - ₹50,000 a month', 'Delhi', NULL, '₹30,000 - ₹50,000 a month'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'IMMUNOSCIENCES' AND location IS NOT DISTINCT FROM 'Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'Sysnet Global Technologies Pvt.Ltd', NULL, 'Unknown, Delhi', NULL, NULL
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'Sysnet Global Technologies Pvt.Ltd' AND location IS NOT DISTINCT FROM 'Unknown, Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'Darkroom', 'Full-time', 'Remote in Delhi, Delhi', 'Full-time', 'Full-time'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'Darkroom' AND location IS NOT DISTINCT FROM 'Remote in Delhi, Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'Five Feed Learning Solutions Pvt. Ltd.', '₹2,50,000 - ₹3,50,000 a year', 'Delhi', NULL, '₹2,50,000 - ₹3,50,000 a year'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'Five Feed Learning Solutions Pvt. Ltd.' AND location IS NOT DISTINCT FROM 'Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'NetCreativeMind Solution Pvt Ltd.', '₹3,00,000 - ₹3,50,000 a year', 'Okhla, Delhi, Delhi', NULL, '₹3,00,000 - ₹3,50,000 a year'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'NetCreativeMind Solution Pvt Ltd.' AND location IS NOT DISTINCT FROM 'Okhla, Delhi, Delhi');
INSERT INTO scraped_jobs (source, title, company, salary, location, job_type, job_description)
SELECT 'indeed', NULL, 'Digitide Solutions Limited', 'Full-time', 'Delhi', 'Full-time', 'Full-time'
WHERE NOT EXISTS (SELECT 1 FROM scraped_jobs WHERE source = 'indeed' AND company IS NOT DISTINCT FROM 'Digitide Solutions Limited' AND location IS NOT DISTINCT FROM 'Delhi');

COMMIT;
