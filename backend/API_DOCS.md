# Roles Onboarding – API Docs (Frontend)

Base URL: `http://localhost:5020/api/v1`

## Common

### Headers
| Header | When | Value |
|---|---|---|
| `api-key` | Every request | `API_KEY` from `.env` (wrong → HTTP 401, `code: -1`) |
| `token` (or `Authorization: Bearer <jwt>`) | Every API except auth + `/jobs/guest` | Token from login / signup |
| `Accept-Language` | Optional | `en` / `hi` / `gu` (language of `message`) |
| `Content-Type` | | `application/json` (`multipart/form-data` for uploads) |

### Response shape
```json
{ "code": 1, "message": "...", "data": { } }
```
| code | Meaning |
|---|---|
| `1` | Success |
| `0` | Error (HTTP 200 – show `message`) |
| `2` | Validation error – `data` = `{ "field": "error message" }` |
| `3` | No data found |
| `-1` | Invalid / expired token or api-key (HTTP 401) → send user to login |

Other HTTP statuses: `403` role not allowed, `429` too many requests (`rest_too_many_requests`; every answer carries `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`. Limits: 3000 requests / 15 min per IP on every API, 1500 / 15 min per logged-in account, plus each route's own, e.g. apply 60, save / unsave 120, post / edit / delete a job 30, other writes 120 per account), `404` unknown route, `500` server error.

Optional: body can be sent AES-encrypted as `text/plain` (KEY/IV from `.env`). Plain JSON also works.

---

## 1. Auth (no token)

### POST `/auth/send-otp`
Sign-up SMS code ("Send code" next to Phone).
```json
{ "country_code": "+91", "mobile_number": "9876543210", "purpose": "signup" }
```
- `purpose`: only `signup` (may be left out).
- `country_code`: one of the codes in `config/countries.js` (same list as the frontend's picker). `+91` numbers:
  10 digits starting 6–9. Other countries: 6–14 digits, at most 15 digits with the country code.

Response `data`:
```json
{ "expires_in_seconds": 300, "resend_after_seconds": 60 }
```
Dev mode: every code (SMS and email) is `123456` and nothing is sent. The answer then has `data.demo_code` (the app shows it to testers); it is never sent in production or for a code that is really emailed.
Limits per number / email: one code every 60 s (`data.retry_after_seconds`), 5 an hour. The 60 s count every code
sent to that number / email, whatever it was for.

### POST `/auth/send-email-otp`
Sign-up email code ("Send code" next to Email). Refused when the email already has an account.
```json
{ "email": "rahul@gmail.com" }
```
Response `data`: `{ "expires_in_seconds": 300, "resend_after_seconds": 60 }`

### POST `/auth/verify-otp`
"Verify" next to a sign-up code. One API for both: send the email **or** the number, with its code.
```json
{ "email": "rahul@gmail.com", "otp": "123456" }
{ "country_code": "+91", "mobile_number": "9876543210", "otp": "123456" }
```
Response `data`:
```json
{ "type": "email", "verified_token": "812.1797000000.Xk…", "expires_in_seconds": 1800 }
```
- Keep `verified_token` for `/auth/signup` (`email_token` / `mobile_token`). It works 30 minutes and only for that
  email / number. The code is used up by sign-up, not here.
- Wrong / expired code → `code: 0` (`rest_invalid_otp`, `rest_expired_otp`, `rest_otp_attempts_exceeded`),
  `data: { "field": "email" }` or `{ "field": "mobile" }`. Taken since the code was sent → `rest_email_already_exists`
  / `rest_user_mobile_already_exists`.
- 40 / 15 min per IP, plus 5 guesses per code.

### POST `/auth/signup`
```json
{
  "role": "candidate",
  "full_name": "Rahul Sharma",
  "email": "rahul@gmail.com",
  "password": "abc12345",
  "country_code": "+91",
  "mobile_number": "9876543210",
  "email_token": "<verified_token from /auth/verify-otp with the email>",
  "mobile_token": "<verified_token from /auth/verify-otp with the number>",
  "is_adult": true,
  "accept_terms": true,
  "accept_reference_check": true,
  "device_uid": "abc-123",
  "device_type": "web"
}
```
- `role`: `candidate` | `employer`
- `password`: min 1 letter + 1 number
- `accept_reference_check`: candidate only
- **While `PHONE_OTP` is off (now):** `mobile_token` is not needed (ignored if sent); the number is saved unverified.
- `email_token`, `mobile_token`: both required, so the account is created only when the email and the number are
  both verified. Missing, wrong, expired or already used → `code: 0`, `rest_email_not_verified` with
  `data: { "field": "email" }` or `rest_mobile_not_verified` with `{ "field": "mobile" }` (send a new code, verify again).
- Optional device fields: `device_uid`, `device_type` (`web`|`android`|`ios`), `device_name`, `device_model`, `os_version`, `app_version`, `push_token`

### POST `/auth/login`
```json
{ "email": "rahul@gmail.com", "password": "abc12345", "device_uid": "abc-123", "device_type": "web" }
```
- Verification failed → `code: 0`, `data: { "verification_failed": true, "reason": "..." }`. Every other API (except
  `GET /onboarding/status`) then answers HTTP 403, `data: { "verification_failed": true }` → log out and say why.

### POST `/auth/forgot-password`
```json
{ "email": "rahul@gmail.com" }
```
Emails a 6-digit reset code. The answer is the same whether or not an account uses the email.
Response `data`: `{ "expires_in_seconds": 300, "resend_after_seconds": 60 }`

### POST `/auth/reset-password`
```json
{ "email": "rahul@gmail.com", "otp": "123456", "password": "newPass123" }
```
Sets the new password, lifts the login lock and logs the user out on every device (log in again).

### Signup / Login response `data`
```json
{
  "token": "eyJ...",
  "device_uid": "abc-123",
  "is_steps": 1,
  "next_step": "institution_verification",
  "current_step": "institution",
  "user": {
    "id": 1,
    "role": "candidate",
    "full_name": "Rahul Sharma",
    "email": "rahul@gmail.com",
    "email_verified": true,
    "country_code": "+91",
    "mobile_number": "9876543210",
    "onboarding_step": "institution_verification",
    "candidate_type": null,
    "company_type": null,
    "created_at": "..."
  }
}
```
- Save `token` and `device_uid`.
- Open the screen given by `next_step`:
  `institution_verification`, `candidate_type`, `candidate_verification`, `company_type`, `company_verification`, `limited_access`, `build_profile`, `active`.
- Login locked → `code: 0`, `data: { "retry_after_minutes": N }`.

---

## 2. Onboarding (token required)

### Status object (success `data` of most onboarding APIs)
```json
{
  "is_steps": 1,
  "next_step": "candidate_verification",
  "current_step": "employment",
  "role": "candidate",
  "onboarding_step": "candidate_verification",
  "candidate_type": "full_time",
  "company_type": null,
  "steps": [
    {
      "key": "institution",
      "status": "not_started",
      "done": false,
      "locked": false,
      "doc_type": null,
      "business_type": null,
      "client_name": null,
      "client_email": null,
      "domain": null,
      "work_email": null,
      "files": [
        { "id": 1, "name": "id.pdf", "file_type": "pdf", "size_bytes": 12345, "uploaded_at": "..." }
      ]
    }
  ],
  "can_submit": false,
  "founder": null,
  "verification_completed_at": null,
  "verification": { "status": "pending", "due_at": "...", "decided_at": null, "failed_reason": null }
}
```
- `verification.status`: `null` (not submitted) | `pending` (documents being checked, up to 7 days: show a banner;
  the app is usable) | `verified` | `failed` (the account can no longer use the app).
- `status`: `not_started` | `submitted` | `verified` | `rejected`
- `founder` (founders only): `{ "stage": 1, "limits": {...}, "can_enter_app": true }`

### Endpoints
| Method & URL | Role | Body | Response `data` |
|---|---|---|---|
| GET `/onboarding/status` | both | – | Status |
| POST `/onboarding/candidate-type` | candidate | `{ "candidate_type": "full_time" }` (`full_time`/`freelancer`/`intern`) | Status |
| POST `/onboarding/company-type` | employer | `{ "company_type": "registered_company" }` (or `founder`) | Status |
| POST `/onboarding/documents/:step` | both | multipart: `files`, + `doc_type` or `business_type` | Status |
| POST `/onboarding/identity/start` | both, 5 a day | – | `{ "url", "session", "expires_in_seconds": 600 }`: keep `session`, send the user to `url` (DigiLocker). Already verified: `{ "url": null, "status": <Status> }`; no `SUREPASS_API_TOKEN`: `rest_identity_unavailable` |
| POST `/onboarding/identity/complete` | both | `{ "session": "..." }`, when DigiLocker sent the user back to `/onboarding/identity` | Status. Not finished → `rest_identity_not_completed`; no Aadhaar in that DigiLocker → `rest_identity_not_aadhaar`; older than an hour or of another user → `rest_identity_session_expired` |
| POST `/onboarding/client-attestation` | candidate (freelancer), 5 a day | `{ "client_name": "...", "client_email": "..." }` | Status. The client is emailed a link to `/attest?token=…` |
| GET `/onboarding/client-attestation/answer` | public (the client) | `?token=` | `{ "freelancer", "client_name", "status", "answered" }`; bad / expired link → `rest_attestation_link_invalid` |
| POST `/onboarding/client-attestation/answer` | public (the client) | `{ "token": "...", "answer": "yes" \| "no" }` | The same; the step becomes `verified` / `rejected`. Answered already → `code: 0`, `rest_attestation_answered` |
| POST `/onboarding/domain` | employer (founder) | `{ "domain": "yourcompany.com" }` | Status |
| POST `/onboarding/work-email/send-code` | employer | `{ "work_email": "a@yourcompany.com" }` | `{ "expires_in_seconds": 300, "resend_after_seconds": 60 }` |
| POST `/onboarding/work-email/verify` | employer | `{ "work_email": "...", "otp": "123456" }` | Status |
| POST `/onboarding/enter-app` | employer (founder) | – | Status |
| POST `/onboarding/submit` | both | – | Status (error: `{ "missing_steps": [...] }`) |

### Upload steps (`:step`)
| step | Max files | Max size | Types | Extra field |
|---|---|---|---|---|
| `institution` | 1 | 10 MB | pdf, jpg, png | `doc_type`: `id_card` / `bonafide_letter` / `graduation_certificate` (required) |
| `employment` | 6 | 10 MB | pdf, jpg, png | – |
| `resume_docs` | 6 | 5 MB | pdf, doc, docx, jpg, png | – |
| `case_studies` | 6 | 10 MB | pdf, jpg, png | – |
| `resume` | 1 | 5 MB | pdf, doc, docx | – |
| `company_registration` | 2 | 10 MB | pdf, jpg, png | `business_type`: `opc` (1 file) / `pvt_ltd` / `llp` (2 files) |

Upload errors may return `data: { "file": "...", "allowed_types": [...] }`.

---

## 3. Account (token required, both roles)

Each change asks for the current password. Wrong passwords count towards the login lock (5 → 15 minutes).

| Method & URL | Body | Response `data` |
|---|---|---|
| POST `/account/email/send-code` | `{ "email": "new@mail.com" }` | `{ "expires_in_seconds": 300, "resend_after_seconds": 60 }` |
| POST `/account/email/verify` | `{ "email": "new@mail.com", "otp": "123456", "password": "..." }` | `{ "user": {...} }` |
| POST `/account/phone/send-code` | `{ "country_code": "+91", "mobile_number": "9876543210" }` | `{ "expires_in_seconds": 300, "resend_after_seconds": 60 }` |
| POST `/account/phone/verify` | `{ "country_code": "+91", "mobile_number": "...", "otp": "123456", "password": "..." }` (no `otp` while `PHONE_OTP` is off) | `{ "user": {...} }` |
| DELETE `/account` | `{ "password": "..." }` | – |
| GET `/account/settings` | – | `{ "ghost_mode": false, "candidate_type": "full_time", "company_type": null, "verification": { "status": "pending", "due_at": "..." }, "profile": { "status": "published", "headline": "...", "city": "Pune" }, "resumes": { "count": 2, "default_name": "My CV" } }` (`profile` / `resumes` null for recruiters) |
| PUT `/account/ghost-mode` | `{ "on": true }` | `{ "ghost_mode": true }` |
| GET `/account/company` | recruiters only | `{ "company": { "name": "Studio Meraki", "industry": "Brand and digital agency", "team_size": 15, "company_type": "registered_company", "registration": { "status": "submitted", "business_type": "opc" }, "domain": null | { "status", "domain" }, "work_email": null | { "status" }, "verification_status": "pending" } }` |

- The new email / number must not belong to another account (`rest_email_already_exists`,
  `rest_user_mobile_already_exists`) or be the current one (`rest_email_same`, `rest_mobile_same`).
- Delete: logs out every device, removes the verification documents (files erased), steps, profile card and job
  applications, and closes the recruiter's jobs. The email and number can sign up again.
- Company (recruiters, Account → Edit profile): nothing is stored for it. `name`, `industry`, `team_size` come from
  their newest job (open ones first; `null` before the first job), `registration` / `domain` / `work_email` from their
  verification steps (`status`: `submitted` = being checked, `verified`, `rejected`; `null` = not done).

---

## 4. Jobs

### GET `/jobs/guest` (no token)
Query (all optional, combined with AND): `page`, `limit` (max 50), `search` (title / company / location contains),
`location` (contains), `company` (exact name), `job_type`, `exclude_job_type`, `work_mode`,
`salary_min` / `salary_max` (₹ per year: jobs whose range reaches into it; jobs without a salary are left out),
`experience_min` / `experience_max` (years, 0–50: same rule; jobs that don't state experience are left out),
`ids` (up to 100 comma-separated job ids, e.g. the visitor's saved jobs), `sort` (`new` default | `salary` highest first | `experience` least first).
- `job_type` / `exclude_job_type`: `full_time` | `part_time` | `freelance` | `internship`
- `work_mode`: `onsite` | `remote` | `hybrid`
- `sector`: `media_creative` | `marketing` | `finance` | `technology`: the job's title, company industry or skills has one of the sector's words (`constant.JOB_SECTORS`; descriptions are not read). A job can be in more than one sector

Response `data`:
```json
{
  "jobs": [
    {
      "id": 1, "title": "...", "company_name": "...", "location": "...",
      "job_type": "full_time", "work_mode": "remote",
      "salary_min": 300000, "salary_max": 600000,
      "experience_min": 2, "experience_max": 5,
      "description": "...", "posted_at": "..."
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 25 }
}
```
Answers are cached on the server for 30 s (posting a job clears the cache).

### GET `/jobs/guest/facets` (no token)
What the filters and the companies page need, from every listed job (cached 30 s). The Filters pop-up of the jobs page builds its choices from it: only values that have jobs are listed, with their counts.
```json
{
  "total": 150,
  "locations": ["Gurugram", "Mumbai"],
  "cities": [{ "value": "Mumbai", "jobs": 120 }, { "value": "Gurugram", "jobs": 30 }],
  "job_types": [{ "value": "full_time", "jobs": 140 }, { "value": "internship", "jobs": 10 }],
  "work_modes": [{ "value": "onsite", "jobs": 100 }, { "value": "remote", "jobs": 50 }],
  "sectors": [{ "value": "technology", "jobs": 120 }, { "value": "marketing", "jobs": 6 }],
  "salary_max": 2400000,
  "experience_max": 12,
  "companies": [{ "name": "Accenture", "jobs": 8, "job_types": ["full_time"], "cities": ["Gurugram"] }]
}
```
- `locations`: A to Z. `cities`, `job_types`, `work_modes`, `sectors`: most jobs first; a sector with no job is left out (`sector` keys as in GET `/jobs/guest`).
- `salary_max` (₹ per year) / `experience_max` (years): the highest any job states, `null` when none does.

### GET `/jobs/guest/:id` (no token)
Response `data`: `{ "job": { ...same fields } }`. Not found → `code: 3`.

### POST `/jobs/:id/apply` (candidate)
No body.
Success `data`:
```json
{ "application": { "id": 1, "job_id": 5, "status": "applied", "applied_at": "..." } }
```
- Not verified → `code: 0`, `data: { "is_steps", "next_step", "current_step" }` → open verification screen.
- Profile card not published yet (after Submit, still on `build_profile`) → `code: 0`, `rest_apply_profile_required`,
  `data: { "profile_required": true, "is_steps", "next_step": "build_profile", "current_step" }` → open the build-profile screen.
- Already applied → `code: 0`.

### POST `/jobs` (employer)
```json
{
  "title": "Node Developer",
  "company_name": "ABC",
  "location": "Ahmedabad",
  "job_type": "full_time",
  "work_mode": "hybrid",
  "salary_min": 300000,
  "salary_max": 600000,
  "experience_min": 2,
  "experience_max": 5,
  "description": "At least 10 characters"
}
```
- Salary = ₹ per year, optional; `salary_max` ≥ `salary_min`.
- Experience = years (0–50), optional; `experience_max` ≥ `experience_min`.
- Success `data`: `{ "job": {...} }`
- Founder limit reached → `code: 0`, `data: { "job_listings": N }`.

---

## 5. Profile card (candidate, token required)

Shown after verification (`next_step: build_profile`). The card holds `full_name`, `headline`, `city`, `about`,
`experience: [{ title, company, start, end, is_current }]` (dates `"YYYY-MM"` or `"YYYY"`),
`education: [{ degree, field, institution, start_year, year }]`, `skills: ["..."]`,
`certifications: [{ name, issuer, year }]`, `projects: [{ title, description, link }]` (link http(s) only),
`strengths`, `growth_areas`, `disability` (optional), `gender` (optional), and read-only `date_of_birth`
(`"YYYY-MM-DD"` from DigiLocker, or null). `GET /profile/me` also answers `date_of_birth` next to `profile`, for when there is no card yet.

Experience, education and certification entries also come back with `from_documents` (exactly what the resume says)
and `verified` (from the documents **and** the documents passed the check) → show "Verified", else "Add proof".
`needs_proof` = how many entries are self-declared. The server decides both; whatever the app sends is ignored.

**Built in the background.** Submit starts reading the job seeker's resume (steps `resume`, `resume_docs`,
`case_studies`; never identity or institution documents) with text-extraction libraries: PDF, DOCX, DOC, and
JPG / PNG through OCR. Scanned PDFs can't be read. Only lines the resume has are copied. The same documents are
never read twice. The app polls `GET /profile/me` every ~2.5 s while `build.status` is `building`.

Response `data` of `GET /profile/me` and `POST /profile/auto-build`:
```json
{
  "build": { "status": "done", "message": null, "can_retry": false },
  "can_auto_build": true,
  "profile": { "...": "the card, or null" }
}
```
- `build.status`: `null` (never built) | `building` (poll again) | `done` | `failed` (`message` says why, in the
  request's language; `can_retry` = true only for an unexpected error, otherwise offer "Fill it in myself").
- `verification`: `{ status, due_at }` (see the status object).
- `profile`: the fields above plus `source` (`auto` / `manual`), `status` (`draft` / `published`),
  `experience_months` (overlapping jobs counted once, `null` without dates), `name_matches_account` (false → warn:
  maybe someone else's documents), `published_at`, `updated_at`.

### GET `/profile/me`
The card and the state of its build (above). Always `code: 1`.

### POST `/profile/auto-build`
No body. Starts the build (for "Try again", or when it never ran) and answers at once with the state above.
Only while `next_step` is `build_profile` (else `code: 0`); 20 per 15 min per IP.

### PUT `/profile`
```json
{
  "full_name": "Ishaan Verma",
  "headline": "Product Designer",
  "city": "Mumbai",
  "experience": [{ "title": "Product Designer", "company": "Inkline", "start": "2023-04", "end": null, "is_current": true }],
  "education": [{ "degree": "B.Des", "field": "Visual Communication", "institution": null, "year": 2020 }],
  "skills": ["Figma", "Prototyping"],
  "strengths": "Ships fast, writes clearly",
  "growth_areas": "New to managing teams"
}
```
- `full_name`, `strengths`, `growth_areas` required. Saves and publishes the card.
- The first save moves the user to `next_step: active` (into the app). Success `data`: `{ "profile", "is_steps", "next_step", "current_step" }`.
- Also used later to edit the card (`next_step` `active`).

---

## 6. Resumes (candidate, token required)

Every answer: `{ "resumes": [{ "id": 4, "name": "My CV", "tags": ["Figma"], "file_name": "My CV.pdf", "file_type": "pdf",
"size_bytes": 240000, "is_default": true, "from_verification": false, "uploaded_at": "..." }], "limits": { "max": 10, "max_mb": 5, "types": ["pdf", "doc", "docx"] } }`.
The resume files uploaded during verification (`resume`, `resume_docs` steps) appear here the first time the list is read.

| Method & URL | Body | Notes |
|---|---|---|
| GET `/resumes` | – | default first, then newest |
| POST `/resumes/upload-signature` | `{ "file_type": "pdf" }` | `{ "upload_url", "api_key", "signature", "folder": "resumes/6", "public_id": "<uuid>.pdf", "timestamp", "type": "authenticated", "max_mb": 5 }`: post the file plus every field except `upload_url` / `max_mb` to `upload_url` (Cloudinary) |
| POST `/resumes` | `{ "public_id", "version", "signature" }` from Cloudinary's answer, plus `file_name`, `name` (optional, ≤ 64), `tags` (optional, "Product Design, Figma") | checked and saved; becomes the default; `rest_resume_upload_invalid`, `rest_resume_duplicate`, `rest_resume_limit`, `rest_file_type_not_allowed` |
| PUT `/resumes/:id/default` | – | |
| DELETE `/resumes/:id` | – | deleting the default makes the newest one left the default |
| GET `/resumes/:id/link` | – | `{ "url": "https://api.cloudinary.com/...", "expires_in_seconds": 300 }`: open the resume from Cloudinary (`url` null while it is still on our server) |
| GET `/resumes/:id/file` | – | the file itself (not JSON), `Content-Disposition: inline` |

---

## 7. Matching (token required, both roles, in the app)

Job seekers swipe on jobs; recruiters swipe on job seekers for one of their jobs. Right = request, left = pass.
A request accepted by the other side (or both sides asking for the same job) = a match: names, contact details and the
resume open up only then.

| Method & URL | Body / query | Response `data` |
|---|---|---|
| GET `/matching/deck` | recruiters: `?job_id=` (optional) | `{ "cards": [card], "job_id": 166, "can_request": true }` best fit first; job seekers also get `credits`; recruiters get `swipes_today` (founders in limited access, else `null`) |
| POST `/matching/swipe` | `{ "job_id": 166, "candidate_id": 44 (recruiters), "action": "pass" \| "request" }` | `{ "passed": true }`, `{ "request": { "id", "expires_at", "days_left" } }` or `{ "match": match }`; job seekers' request / match answers also carry `credits`; founders in limited access get `swipes_today` (after this swipe) |
| GET `/matching/credits` | job seekers | `{ "credits": { "plan": "free", "weekly": 10, "used": 3, "left": 7, "resets_at": "2026-12-13T18:30:00.000Z" } }` |
| GET `/matching/requests` | `?box=received\|sent` | `{ "requests": [{ "id", "source", "status", "created_at", "expires_at", "days_left", "card" }] }`. `source`: `request` (a swipe) or, in a recruiter's received box, `application` (the job seeker pressed Apply; `id` = the application id, `expires_at` / `days_left` null) |
| POST `/matching/requests/:id/accept` | – | `{ "match": { "id", "matched_at", "card" } }` |
| POST `/matching/requests/:id/decline` | – | `{ "declined": true }` |
| POST `/matching/applications/:id/accept` | recruiters | `{ "match": { "id", "matched_at", "card" } }`: the application becomes `shortlisted`; `rest_application_not_found` when it isn't theirs or was answered already |
| POST `/matching/applications/:id/decline` | recruiters | `{ "declined": true }`: the application becomes `rejected` |
| GET `/matching/matches` | – | `{ "matches": [{ "id", "matched_at", "card" }] }` (cards with names and contact details) |
| GET `/matching/matches/:id/resume` | recruiters | `{ "url", "file_name" }` (Cloudinary) or the file itself |
| GET `/matching/passes` | – | `{ "passes": [{ "id", "card" }] }` |
| DELETE `/matching/passes/:id` | – | `{ "restored": true }` |
| GET `/jobs/mine` | recruiters | `{ "jobs": [{ ...job, "pending_requests": 2 }] }` |

Job card: `{ "card_id": "job-166", "kind": "job", "job": {...}, "company_verified": false, "fit": { "score": 72, "parts": [{ "key", "label", "got", "max" }] }, "recruiter": null | { "full_name", "email", "phone" } }`.
Job seeker card: `{ "card_id": "c44-j166", "kind": "candidate", "candidate_id": 44, "job": { "id", "title", "company_name" }, "fit", "person": { "headline", "city", "about", "skills", "experience", "education", "certifications", "projects", "strengths", "growth_areas", "experience_months", "verified" } }`, plus `full_name`, `email`, `phone`, `date_of_birth`, `gender`, `disability` after a match.
Requests expire after 15 days.

**Credits (job seekers, free plan):** each new request costs 1 Credit; 10 a week, reset every Monday 00:00 India time.
Passes are free, and so is a match with a recruiter who asked first. None left → `POST /matching/swipe` answers
`code: 0`, `message: rest_credits_used_up`, `data: { "credits": {...} }`.

---

## 8. Chat (token required, both roles; one thread per match)

| Method & URL | Body / query | Response `data` |
|---|---|---|
| GET `/chats` | – | `{ "chats": [{ "match_id", "card_id", "status", "unread", "last_message": { "id", "kind", "preview", "mine", "created_at" } \| null, "updated_at" }], "unread_total" }` |
| GET `/chats/:matchId/messages` | `?before=<id>` or `?after=<id>` (optional) | `{ "match_id", "status", "messages": [message], "has_more", "seen_up_to" }` (oldest → newest, 50 a page) |
| POST `/chats/:matchId/messages` | `{ "text": "..." }` or `{ "resume": true }` (job seekers) | `{ "message": message }` |
| POST `/chats/:matchId/files` | form-data `file` (PDF, JPG, PNG, DOC, DOCX, 10 MB) | `{ "message": message }` |
| GET `/chats/:matchId/messages/:messageId/file` | – | `{ "url", "file_name" }` (Cloudinary) or the file itself |
| POST `/chats/:matchId/read` | `{ "message_id": 42 }` | `{ "read_id": 42 }` |
| POST `/chats/realtime-ticket` | – | `{ "ticket", "url": "wss://…/ws", "expires_in_seconds": 60 }` |

Message: `{ "id", "kind": "text" | "file" | "resume", "text", "file": { "name", "type", "size" } | null, "mine", "created_at" }`.
**Real time:** open a WebSocket at `url + "?ticket=" + ticket` within 60 s (from the frontend's origin). The server sends JSON events (the app sends only "typing", below):
- `{ "type": "ready" }`: connected (catch up: reload the list and `?after=<last id>` of the open chat)
- `{ "type": "message:new", "chat_id", "message": message }`: a new message in that chat (yours from another tab too: `mine: true`)
- `{ "type": "chat:read", "chat_id", "seen_up_to" }`: the other side has read up to that id ("Seen")
- `{ "type": "matching:changed", "lists": ["received" | "sent" | "matches" | "applied"] }`: a request, match or application changed: load only those lists again (`/matching/requests?box=received|sent`, `/matching/matches`, `/jobs/applications`), never the deck. Wait ~2 s to merge several events

The app may send `{ "type": "typing", "chat_id" }` while writing (at most every 2.5 s; the server handles one per second per socket): the other side gets `{ "type": "typing", "chat_id" }` (show "typing…" ~4 s). Nothing else sent is read.

Closed with code 4001 when the device logs out or the account can no longer use the app. Reconnect with a new ticket (wait 1, 2, 4… s). While the socket is down, poll `?after=<last id>` every few seconds.

---

## 9. Card files and reports (token required)

| Method & URL | Body | Response `data` |
|---|---|---|
| POST `/profile/files` | form-data `file` (PDF, JPG, PNG, DOC, DOCX, 10 MB) + `purpose`: `proof` \| `project` | `{ "file": { "id", "name", "type", "size" } }`: put `proof_file_id` on an entry or `file_id` on a project, then `PUT /profile` |
| GET `/profile/files/:id` | – | `{ "url", "file_name" }` (Cloudinary) or the file; for the owner or a matched recruiter |
| POST `/reports` | `{ "job_id": 12 }` or `{ "candidate_id": 44 }` (or neither), `"reason": "fee" \| "fake" \| "abuse" \| "other"`, `"note"` (optional) | `{ "report_id" }` |
