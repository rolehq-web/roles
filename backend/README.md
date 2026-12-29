# Backend API

Backend of **rôle.**, a verified hiring app with two account types: job seekers (`candidate`) and recruiters (`employer`).
Node.js + Express 5 + PostgreSQL, ES modules.

## Run

```bash
npm install
npm run dev        # nodemon server.js, default port 5020
npm run verification:review -- pending                 # users waiting for the document check
npm run verification:review -- <user id> verified      # or: failed "reason"
```

Copy `.env.example` to `.env` and fill it in. The server won't start without `API_KEY`, `JWT_WEB_TOKEN`, `OTP_SECRET`,
`FILE_ENCRYPTION_KEY`, `KEY` and `IV`, plus either `DATABASE_URL` or the `DB_*` values.

New database: `psql -U postgres -d role_app -f database/schema.sql`. Existing database: run the scripts in
`database/migrations/` that haven't been run yet.

See [CLAUDE.md](CLAUDE.md) for the helpers, the coding rules and how to add an API, and [API_DOCS.md](API_DOCS.md) for
request and response details.

## How it works

Each feature is split into four files:

```
Route  →  Controller  →  Module  →  Database
(URL +     (passes the     (business logic +
 checks)    request on)     SQL, sends the response)
```

Plus `validation_rules/` (Joi schemas for request bodies).

Every request passes these steps in order ([server.js](server.js)):

1. `helmet`: security headers.
2. `cors`: only the frontend (`ADMIN_PANEL_URL`) is allowed.
3. Body parsers: JSON / text, max 100 KB.
4. Language: `Accept-Language` → `en` / `hi` / `gu`.
5. `checkApi`: the `api-key` header must match, else 401.
6. `decryption`: an encrypted (`text/plain`) body is decrypted into `req.body`.
7. `tokenMiddleware`: checks the JWT and sets `req.loginUser = { id, role }`. Public routes skip this.
8. The route's own checks: `rateLimiter` → `allowedRoles` → file upload → `validateJoi` → controller.

Every response has the same shape:

```json
{ "code": 1, "message": "...", "data": { } }
```

| `code` | Meaning |
| --- | --- |
| `1` | Success |
| `0` | Expected failure (e.g. email already exists) |
| `2` | Validation failed, `data` = `{ field: "message" }` |
| `3` | No data found |
| `-1` | Wrong or missing API key / token (HTTP 401) |

The frontend never calls the backend directly: it goes through the Next.js proxy (`frontend/src/app/api/v1/[...path]/route.ts`),
which adds the `api-key` on the server so the key never reaches the browser.

## Database (16 tables)

Main tables also have `id`, `is_active`, `is_deleted` (soft delete), `created_at` and `updated_at`.

| Table | Holds | Main fields |
| --- | --- | --- |
| `users` | Every account | `role` (candidate / employer), `full_name`, `email`, `country_code`, `mobile_number`, `password_hash`, `mobile_verified_at`, `email_verified_at`, `onboarding_step`, `candidate_type`, `company_type`, `verification_completed_at`, `verification_status` (pending / verified / failed), `verification_due_at`, `verification_decided_at`, `verification_failed_reason`, `failed_login_count`, `login_locked_until`, `last_login_at`, `ghost_mode` |
| `user_devices` | One login per device | `user_id`, `device_uid`, `device_type` (web / android / ios), `device_name`, `device_model`, `os_version`, `app_version`, `push_token`, `token_hash` (NULL = logged out), `ip_address`, `user_agent`, `last_login_at` |
| `otp_codes` | SMS / email codes | `target_hash` (hash of the number / email, never the number itself), `purpose` (signup / signup_email / work_email / forgot_password / email_change / phone_change), `user_id`, `otp_hash`, `attempts`, `expires_at`, `used_at`, `request_ip` |
| `user_consents` | What each user agreed to | `user_id`, `consent_type` (age_18_plus, terms_privacy, reference_check; face_match only on old rows), `version`, `ip_address`, `user_agent` |
| `verification_steps` | One row per verification step | `user_id`, `step_key`, `status` (submitted / verified / rejected), `doc_type`, `business_type`, `client_name`, `client_email`, `domain`, `work_email`, `provider` |
| `verification_documents` | Uploaded files | `user_id`, `step_id`, `original_name`, `stored_name` (path of the encrypted file), `file_type`, `size_bytes`, `sha256` (the same file can't be uploaded twice) |
| `jobs` | Job listings posted by recruiters | `employer_id`, `title`, `company_name`, `location`, `job_type`, `work_mode`, `salary_min`, `salary_max`, `description` |
| `job_applications` | Who applied for which job | `job_id`, `candidate_id`, `status` (applied / shortlisted / rejected / hired) |
| `candidate_profiles` | A job seeker's profile card | `user_id`, `full_name`, `headline`, `city`, `experience` / `education` / `skills` (JSONB), `strengths`, `growth_areas`, `about`, `certifications` / `projects` (JSONB), `disability`, `date_of_birth` / `gender` (DigiLocker), `extracted`, `source` (auto / manual), `status` (draft / published), `build_status` (building / done / failed), `build_error`, `docs_hash`, `published_at` |
| `swipes` | Cards passed on Discover | `candidate_id`, `job_id`, `by_role` |
| `match_requests` | Requests (right swipes) | `candidate_id`, `employer_id`, `job_id`, `from_role`, `status` (pending / accepted / declined / expired), `fit_score`, `expires_at` |
| `matches` | Accepted requests | `candidate_id`, `employer_id`, `job_id`, `request_id`, `fit_score`, `status` |
| `chat_messages` | Chat messages (one thread per match) | `match_id`, `sender_id`, `kind` (text / file / resume), `body`, `file_name`, `file_type`, `file_size`, `storage`; `matches` keeps `last_message_id`, `last_message_at` and each side's read id |
| `profile_files` | Files on the card: proof for an entry, or a case study / project | `user_id`, `purpose` (proof / project), `original_name`, `file_type`, `size_bytes`, `storage`, `cloudinary_public_id` |
| `reports` | "Report this account" | `reporter_id`, `reported_user_id`, `job_id`, `reason` (fee / fake / abuse / other), `note`, `status` |
| `candidate_resumes` | A job seeker's saved resumes | `user_id`, `name`, `tags` (JSONB), `original_name`, `stored_name` (encrypted file), `file_type`, `size_bytes`, `sha256`, `storage` (local / cloudinary), `cloudinary_public_id`, `file_url`, `document_id` (copied from verification), `is_default` (one per job seeker) |

Everything hangs off `users.id`: a user has many `verification_steps`, each step has many `verification_documents`, and
each job has many `job_applications`.

## APIs (58, plus `GET /health`)

All paths start with `/api/v1`.

### Auth (6, no login)

| API | What it does |
| --- | --- |
| `POST /auth/send-otp` | Sends the sign-up SMS code to the mobile number (outside production every code is `123456`) |
| `POST /auth/send-email-otp` | Sends the sign-up code to the email |
| `POST /auth/signup` | Checks both codes, then saves the user, consents and device login in one transaction |
| `POST /auth/login` | Email + password. 5 wrong passwords lock the account for 15 minutes |
| `POST /auth/forgot-password` | Emails a reset code (same answer whether or not the email has an account) |
| `POST /auth/reset-password` | Code + new password; logs out every device |

### Account (7, login required)

| API | What it does |
| --- | --- |
| `POST /account/email/send-code`, `POST /account/email/verify` | Change email: code to the new address, then code + current password |
| `POST /account/phone/send-code`, `POST /account/phone/verify` | Change phone: SMS code to the new number, then code + current password |
| `DELETE /account` | Current password; deletes the account and its documents, resumes, profile and applications, closes its jobs |
| `GET /account/settings` | What the Account page shows: ghost mode, verification, and for job seekers their card and resumes |
| `PUT /account/ghost-mode` | Ghost mode on / off |

### Onboarding (11, login required)

| API | Who | What it does |
| --- | --- | --- |
| `GET /onboarding/status` | both | Where the user is and which steps are left |
| `POST /onboarding/documents/:step` | both | Uploads files, saved encrypted |
| `POST /onboarding/identity/start` | both | Starts Aadhaar through DigiLocker (Surepass, `SUREPASS_*` in `.env`; without a token it answers `rest_identity_unavailable`): answers the link to open and a `session` |
| `POST /onboarding/identity/complete` | both | `session`, once the user is back from DigiLocker: verifies the step. No face match |
| `POST /onboarding/submit` | both | All steps done → verification complete |
| `POST /onboarding/candidate-type` | job seekers | Picks full_time / freelancer / intern |
| `POST /onboarding/client-attestation` | freelancers | Client's name and email |
| `POST /onboarding/company-type` | recruiters | Picks registered_company / founder |
| `POST /onboarding/domain` | recruiters | Checks the company domain is live (DNS) |
| `POST /onboarding/work-email/send-code` | recruiters | Sends a code to the work email |
| `POST /onboarding/work-email/verify` | recruiters | Checks the work email code |
| `POST /onboarding/enter-app` | founders | Enters the app with limited access before finishing verification |

### Jobs (5)

| API | What it does |
| --- | --- |
| `GET /jobs/guest` | Job list without login: search, filters, sort and paging on the server (cached 30 s) |
| `GET /jobs/guest/facets` | Total, cities and companies for the filters and the companies page (cached 30 s) |
| `GET /jobs/guest/:id` | One job's details |
| `POST /jobs/:id/apply` | A verified job seeker applies |
| `POST /jobs` | A recruiter posts a job (founders: limit by stage) |

### Profile (3, job seekers)

| API | What it does |
| --- | --- |
| `GET /profile/me` | The card and the state of its background build (the app polls it) |
| `POST /profile/auto-build` | Starts the build again ("Try again"); Submit already starts it |
| `PUT /profile` | Saves and publishes the card → the user becomes `active` |
| `POST /profile/files`, `GET /profile/files/:id` | Upload / open proof for an entry or a case study file |
| `POST /reports` | Report an account (a job's recruiter or a job seeker) |

### Matching (9, both roles; plus `GET /jobs/mine` for recruiters)

| API | What it does |
| --- | --- |
| `GET /matching/deck` | Discover: jobs for job seekers, job seekers for a recruiter's job, best fit first |
| `POST /matching/swipe` | Pass or request; both sides asking = a match at once |
| `GET /matching/requests` | Received / sent requests (15 days to answer) |
| `POST /matching/requests/:id/accept`, `/decline` | Answer a request; accept = a match |
| `GET /matching/matches` | Matches, with names and contact details |
| `GET /matching/matches/:id/resume` | A matched job seeker's default resume (recruiters) |
| `GET /matching/passes`, `DELETE /matching/passes/:id` | Passed cards and undo |

### Chat (6, both roles)

| API | What it does |
| --- | --- |
| `GET /chats` | Your chats with the last message and unread count (one query) |
| `GET /chats/:id/messages` | A page of a thread; `?before=` older, `?after=` newer (polling) |
| `POST /chats/:id/messages` | Send a text, or (job seekers) share your resume |
| `POST /chats/:id/files` | Send a file (PDF / image / Word, 10 MB) |
| `GET /chats/:id/messages/:messageId/file` | Open a file or shared resume |
| `POST /chats/:id/read` | Mark the thread read |

### Resumes (7, job seekers)

| API | What it does |
| --- | --- |
| `GET /resumes` | Saved resumes (the resume from verification is copied in the first time) |
| `POST /resumes/upload-signature` | Signs an upload: the browser sends the file straight to Cloudinary (`resumes/<user id>`, private) |
| `POST /resumes` | Checks Cloudinary's answer and saves the resume (PDF / DOC / DOCX, 5 MB); it becomes the default |
| `PUT /resumes/:id/default` | Makes one the default |
| `DELETE /resumes/:id` | Deletes one (the file is erased) |
| `GET /resumes/:id/link` | A Cloudinary link to open the resume (works for 5 minutes) |
| `GET /resumes/:id/file` | The file itself (resumes still on this server) |

## Flow

`users.onboarding_step` says which screen the user is on. After login the app opens that screen, so closing the app
midway loses nothing.

**Job seeker (candidate):**

```
signup (send-otp + send-email-otp → signup)
  → institution_verification : upload the institution document
  → candidate_type           : pick full_time / freelancer / intern
  → candidate_verification   : the steps of the picked type
        full_time  : identity → employment → resume_docs
        freelancer : identity → client_attestation → case_studies
        intern     : identity → resume
  → submit
  → build_profile            : card built in the background from the resume (or by hand) → PUT /profile
  → active                   : apply for jobs
```

**Recruiter (employer):**

```
signup
  → company_type         : registered_company / founder
  → company_verification
        registered_company : company_registration → identity
        founder            : identity → company_registration → domain → work_email
                             (after any stage: enter-app → limited_access)
  → submit
  → active               : post jobs
```

**Rules:**

- Steps open in order: the next one opens when the one before it is done.
- Until Submit any step can be redone. After Submit everything is locked.
- No waitlist: after Submit the user goes straight into the app, and the documents are checked within 7 days
  (`verification_status` pending → verified / failed, decided with `npm run verification:review`). Verified →
  entries from the documents get the Verified badge. Failed → the user can no longer log in or use any API.
- Documents are saved encrypted (AES-256-GCM) in `storage/documents/`, never in the public `uploads/` folder.
- Writes that belong together (sign-up, submit, profile save) run in one transaction with the user's row locked, so two
  requests at once can't skip a step or submit twice.
- Founder limits grow with each stage: 5 swipes a day + 1 job → 10 + 3 → 20 + 5 → no limit.
- The profile card is built from the resume by libraries on this server (PDF / DOCX / DOC text, OCR for images):
  no paid API, nothing leaves the server, and the same documents are never read twice.

**Not connected yet:** an SMS provider in production, logout, and discover / chat / managing
applicants.
