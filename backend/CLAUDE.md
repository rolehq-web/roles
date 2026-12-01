# CLAUDE.md

Backend of **rôle.**, a verified hiring app with two account types: job seekers (`candidate`) and recruiters (`employer`).
Node.js + Express 5 + PostgreSQL REST API, written as ES modules (`"type": "module"`). It is a real product going to production, so every API must be safe against data leaks and abuse.

Design mockup (the source of truth for screens and fields): https://classy-cranachan-4ca2b3.netlify.app/

Built so far: sign-up (`/auth/send-otp`, `/auth/signup`), login (`/auth/login`), the verification flows of job seekers and recruiters (`/onboarding/*`), jobs (`/jobs/*`: guest listing, apply, post a job) and the job seeker's profile card (`/profile/*`, built from their resume by text-extraction libraries in the background). Logout and the rest of the app (discover, chat, managing jobs and applicants…) come later.

**No waitlist, but a check after Submit:** when a user presses Submit with every step done, they go straight into the app while their documents are checked within `constant.VERIFICATION_REVIEW_DAYS` (7) days (`users.verification_status = pending`, `verification_due_at`; the app shows a banner). The decision is made with `npm run verification:review -- <user id> verified | failed "reason"` (`scripts/reviewVerification.js`) until an admin panel exists. **verified** → the submitted steps become `verified` and profile entries that come from the documents show the Verified badge. **failed** → the user is logged out everywhere, login answers `rest_verification_failed` with the reason, and every API except `GET /onboarding/status` (`constant.FAILED_VERIFICATION_ALLOWED_ROUTES`) answers 403 `rest_verification_failed` with `data.verification_failed`.

## Commands

```bash
npm install
npm run dev      # nodemon server.js (port 5020 by default)
npm start        # node server.js
npm run verification:review -- pending                      # who is waiting for the check
npm run verification:review -- <user id> verified           # or: failed "reason shown at login"
```

There are no tests or linter yet. The server stops at startup if it can't reach the database.

## Folder structure

```
backend/
├── server.js                    Creates the Express app, runs the middleware in order, mounts routes, handles errors
├── config/
│   ├── constant.js              App settings: ROLES, BYPASS_ROUTES, languages, auth / OTP / upload limits, page sizes
│   ├── db.js                    PostgreSQL connection pool (the `pg` package)
│   ├── dbHelper.js              insertQuery, updateQuery
│   ├── common.js                Shared helpers: email / mobile checkers, OTP, JWT, mail, uploaded files
│   ├── mail.js                  createOtpMailTemplate (OTP email HTML), escapeHtml
│   ├── multer.js                Image upload to uploads/
│   ├── documentUpload.js        Verification document upload (in memory, per-step limits)
│   ├── otp.js                   One-time codes (SMS + email): create with limits, check, mark used
│   ├── profileExtractor.js      Resume text (unpdf, mammoth, word-extractor, tesseract.js OCR) → profile card fields, cleanProfile
│   ├── profileBuilder.js        startProfileBuild: background build of the card (one at a time, never twice for the same documents)
│   ├── cron.js                  Scheduled jobs (none yet; OTP cleanup comes after deployment)
│   └── status_codes.js          HTTP statuses and the response `code` values
├── middleware/middleware.js     Response senders and request middleware (see below)
├── languages/                   Response messages: en.js, hn.js (hi), guj.js (gu)
├── modules/v1/
│   ├── routes/                  <area>Route.js: URLs and the middleware for each one
│   ├── controllers/             <area>Controller.js: passes the request to the module
│   ├── module/                  <area>Module.js: business logic and SQL, sends the response
│   └── validation_rules/        <area>Validation.js: Joi schemas; commonValidation.js holds the shared rules
├── database/schema.sql          All tables; new tables are added here
├── uploads/                     Public uploaded files, served at /uploads/<file> (git-ignored)
├── storage/documents/           Private verification documents, encrypted (git-ignored, never served)
├── enc_dec.html + crypto-js.js  Browser tool to encrypt / decrypt request bodies (has the AES key, git-ignored)
├── .env / .env.example          Secrets and connection settings
└── README.md                    Short run guide
```

## How a request flows

`server.js` runs this middleware on every request, in this order:

1. Startup check: the server refuses to start if `API_KEY`, `JWT_WEB_TOKEN`, `OTP_SECRET`, `FILE_ENCRYPTION_KEY`, `KEY` or `IV` is missing.
2. `helmet`: security headers.
3. `GET /health`: answered first, with no API key, token or database.
4. `cors`: allows only `constant.ADMIN_PANEL_URL`.
5. Body parsers: JSON, form-urlencoded, and `text/plain` (encrypted bodies), max 100 KB each.
6. `middleware.extractHeaderLanguage`: `Accept-Language` → `res.locals.language` (`en` / `hi` / `gu`, default `en`).
7. `/uploads`: static files (public: never save ID documents or resumes here).
8. `middleware.checkApi`: the `api-key` header must equal `API_KEY` (else 401, code `-1`).
9. `middleware.decryption`: a `text/plain` body is AES-decrypted into `req.body`. JSON and form-data pass through.
10. `middleware.tokenMiddleware`: needs a JWT in `token` or `Authorization: Bearer <jwt>`, except for paths that start with an entry in `constant.BYPASS_ROUTES`. Checks the token against `user_devices` and the user in the database and sets `req.loginUser = { id, role, device_id }`.
11. Routes (`app.use("/api/v1/<area>/", routes)`), then a JSON 404 for unknown routes.
12. Error handler: file too big → `rest_file_too_large`, too many files → `rest_too_many_files`, other rejected upload → `rest_invalid_file`, bad JSON / body too large → `rest_invalid_request_payload`, anything else → 500.

Inside a route, the usual order is: `rateLimiter` (public routes and uploads) → `allowedRoles` (protected routes) → `upload.single(...)` / `documentUpload` (file uploads) → `validateJoi(schema)` → controller.

## Response format

Every API answers with `middleware.sendSuccess`, `sendError`, `sendServerError` or `sendApiResponse`:

```json
{ "code": 1, "message": "Login successful", "data": { } }
```

| `code` | HTTP | Meaning | Sent by |
| --- | --- | --- | --- |
| `1` | 200 | Success | `sendSuccess(res, msgKey, data)` |
| `0` | 200 | Expected failure (e.g. email already exists) | `sendError(res, msgKey, data)` |
| `2` | 200 | Validation failed, `data` = `{ field: "message" }` | `validateJoi` |
| `3` | 200 | No data found | `sendApiResponse(res, Codes.SUCCESS, Codes.NO_DATA_FOUND, "rest_no_data_found")` |
| `-1` | 401 | Missing / wrong API key or token | `checkApi`, `tokenMiddleware` |
| `0` | 403 | Logged in but this role is not allowed | `allowedRoles` |
| `0` | 429 | Too many requests | `rateLimiter` |
| `0` | 500 | Unexpected error (logged) | `sendServerError(res, "where", error)` |

`message` is always a **language key** (e.g. `"rest_email_already_exists"`), translated to the request's language. A new key must be added to all three files in `languages/` (`en.js`, `hn.js`, `guj.js`).

## Middleware (`middleware/middleware.js`)

| Function | Use |
| --- | --- |
| `sendSuccess(res, msgKey, data?)` | Success response (code 1) |
| `sendError(res, msgKey, data?)` | Expected failure (code 0) |
| `sendServerError(res, where, error)` | In a `catch`: logs the error and answers 500 |
| `sendApiResponse(res, httpStatus, code, msgKey, data?)` | Any other status / code |
| `validateJoi(schema)` | Checks `req.query` (GET) or `req.body` (others). On success **`req.body` holds the cleaned values, for GET too** |
| `allowedRoles(...roles)` | Only these `req.loginUser.role` values may continue (403 otherwise) |
| `rateLimiter(max, minutes)` | At most `max` requests per IP in `minutes` (429 after that). Use on login, sign-up and OTP routes |
| `extractHeaderLanguage`, `checkApi`, `decryption`, `tokenMiddleware` | Already used by `server.js` for every request |

`tokenMiddleware` accepts only HS256 tokens made by `common.saveDeviceLogin`. On every request it checks that the token's SHA-256 matches `user_devices.token_hash` of an active device (`is_active = 1`, `is_deleted = 0`), that the user is not deleted and has `is_active = 1`, and reads the role from the database.

- **Logout (one device):** `token_hash = NULL, is_active = 0` on that `user_devices` row.
- **Logout everywhere:** the same for all the user's rows.
- **Block a user:** `users.is_active = 0`.

All of them take effect on the next request.

## Helpers (`config/common.js`)

| Function | Returns |
| --- | --- |
| `checkunique(table, { column: value }, excludeId?)` | `true` when no row in `table` has these values (all columns must match). `excludeId` skips one row (the user's own when editing). The one function for every unique check: email, mobile number, username… |
| `generateOtp()` | 6-digit string. `"123456"` when `NODE_ENV` is not `production` |
| `hashOtp(otp)` / `otpMatches(otp, savedHash)` | Keyed hash (`OTP_SECRET`) for saving a code; constant-time comparison for checking it |
| `hashTarget(text)` / `hashPhone(country_code, mobile_number)` | Keyed hash of where a code goes (email / mobile number): what `otp_codes.target_hash` holds, so unverified numbers and emails are never stored |
| `encryptFile(buffer)` / `decryptFile(buffer)` | AES-256-GCM with `FILE_ENCRYPTION_KEY`, for private documents on disk |
| `saveDeviceLogin(userId, device, client?)` | Logs the user in on one device and returns `{ token, device_uid }`. `device` = the `deviceFields` plus `ip` and `user_agent`. Same `device_uid` again → that device's row gets the new token (the old one stops working). Pass the transaction's `client` inside a transaction |
| `hashToken(token)` | SHA-256 of a login token (what `user_devices.token_hash` holds) |
| `sendSms(phone, message)` | Not sent outside production. **In production it throws until an SMS provider is connected** (TODO in `common.js`) |
| `sendMail({ to, subject, html })` | Sends an email over SMTP (`SMTP_*` in `.env`) |
| `imageUrl(file)` | Full link for a file in `uploads/` (`null` when empty) |
| `deleteUpload(filename)` | Deletes a file from `uploads/`. A missing file is not an error |

```js
await common.checkunique("users", { email });                        // email free?
await common.checkunique("users", { country_code, mobile_number });  // mobile number free?
await common.checkunique("users", { email }, userId);                // free, ignoring the user's own row
```

`checkunique` ignores deleted rows (`is_deleted = 1`), so the table needs `id` and `is_deleted` columns, which every main table has.

`config/otp.js`: `otp.create({ target_hash, purpose, user_id?, ip })` → `{ code, otpId }` or `{ errorKey, data }` (one code per 60 s, 5 an hour per target), `otp.check({ target_hash, purpose, code, user_id? })` → `{ otpId }` or `{ errorKey }` (5 guesses, expiry, newest code only), `otp.markUsed(otpId, client)` inside the save's transaction, `otp.remove(otpId)` when sending failed. Use it for every new code (login with OTP, password reset…).

`config/mail.js`: `createOtpMailTemplate({ userName, otp, otpType })` (`otpType`: `signup`, `login`, `forgot_password`, `email_change`, `work_email`) and `escapeHtml(text)` for user text inside email HTML.

`config/multer.js`: `upload.single("field_name")` in a route saves a JPG / PNG (max 2 MB) to the **public** `uploads/` folder (profile photos only). The saved name is `req.file.filename`. Store that name in the database and send `common.imageUrl(name)` to the client.

`config/documentUpload.js`: for a route with `:step`, reads that step's files (field `files`) into memory with the step's limits from `constant.UPLOAD_STEPS`. The module checks each file's real type from its first bytes (`constant.FILE_SIGNATURES`), then saves it encrypted under `storage/documents/<user_id>/<random>.bin`.

## Database (`config/db.js`, `config/dbHelper.js`)

`db` is a plain `pg` Pool. It uses `DATABASE_URL` when set, otherwise `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME`. Every connection runs in `Asia/Kolkata` time, and `COUNT(*)` / BIGINT come back as numbers.

```js
import db from "../../../config/db.js";
import query from "../../../config/dbHelper.js";

const result = await db.query("SELECT id, email FROM users WHERE id = $1", [userId]);
const user = result.rows[0];                       // undefined when not found

const newUser = await query.insertQuery("users", { email, mobile_number });  // → the new row
const updated = await query.updateQuery("users", { full_name }, userId);       // → the updated row or undefined
```

When several writes must all succeed or all be undone, use a transaction:

```js
const client = await db.connect();
try {
    await client.query("BEGIN");
    await client.query("INSERT INTO ...", [...]);
    await client.query("UPDATE ...", [...]);
    await client.query("COMMIT");
} catch (error) {
    await client.query("ROLLBACK");
    throw error;
} finally {
    client.release();
}
```

All tables are in `database/schema.sql`: run it once on an empty database (`psql "<DATABASE_URL>" -f database/schema.sql`). When an API needs a new table or column, add it there **and** give the change as a separate `ALTER TABLE` / `CREATE TABLE` script to run on the existing database.

| Table | Holds |
| --- | --- |
| `users` | Every account. `role` = `candidate` / `employer`. Unique `email` (always lowercase, index `uq_users_email`) and unique `country_code + mobile_number` (`uq_users_mobile`), among rows that are not deleted. `password_hash` is bcrypt. `is_active = 0` blocks the account |
| `user_devices` | One row per device / browser the user is logged in on (several at once). `device_uid`, `device_type` (`web` / `android` / `ios`), device details, `push_token`, `token_hash` (SHA-256 of the current login token; `NULL` = logged out), IP, user agent, `last_login_at` |
| `otp_codes` | One-time codes (`purpose`: `signup` SMS, `work_email` email), a table of their own. **No mobile number or email is stored here**, only `target_hash` (keyed hash of it), `user_id` (when asked for while logged in), a keyed hash of the code, `attempts`, `expires_at`, `used_at`. Only the newest code for a number is accepted. Old rows will be deleted by a cron job added after deployment |
| `user_consents` | What each user agreed to (`age_18_plus`, `terms_privacy`, `reference_check` at sign-up; `face_match` at the identity step), with `version`, IP, user agent and `created_at` (when accepted) |
| `verification_steps` | One row per verification step a user did: `step_key`, `status` (`submitted` / `verified` / `rejected`), `doc_type` (institution), `business_type` (company registration), `client_name` / `client_email` (client attestation), `domain`, `work_email` (unique across accounts), `provider` (identity), Doing a step again updates its row. `verified` / `rejected` are set by automatic checks (identity provider, domain, work email), and all submitted steps become `verified` when the document check after Submit passes (`scripts/reviewVerification.js`) |
| `jobs` | Job listings posted by recruiters (`employer_id`): `title`, `company_name`, `location`, `job_type`, `work_mode`, `salary_min` / `salary_max` (₹ per year, optional), `description`. `is_active = 0` = closed (not listed, no applications). Trigram (`pg_trgm`) GIN indexes on `title`, `company_name`, `location` for the "contains" search |
| `job_applications` | A job seeker (`candidate_id`) applied for a job: `status` (`applied` / `shortlisted` / `rejected` / `hired`; only `applied` used so far). One per job per job seeker (unique `job_id + candidate_id`) |
| `candidate_profiles` | A job seeker's profile card (one per user): `full_name`, `headline`, `city`, `experience` / `education` / `skills` (JSONB), `strengths`, `growth_areas`, `source` (`auto` / `manual`), `status` (`draft` / `published`), `about`, `certifications` / `projects` (JSONB), `disability` (written by the job seeker only), `date_of_birth` / `gender` (DigiLocker only, never written by the API), `extracted` (the last build's result), `build_status` (`building` / `done` / `failed`), `build_error`, `build_started_at`, `docs_hash`, `published_at`. Experience / education / certification entries carry `from_documents` (set by the server only). Migrations: `002`, `003`, `004` |
| `verification_documents` | The files of a step: `original_name`, `stored_name` (encrypted file in `storage/documents`), `file_type`, `size_bytes`, `sha256`. The same file can't be used twice by one user (unique `user_id + sha256`). Replacing a step's files marks the old rows deleted and removes the old files |

`users` also holds `onboarding_step` (where the user is; the app opens that screen after login), `candidate_type` (job seekers), `company_type` (recruiters), `verification_completed_at` (when the user pressed Submit), the check after Submit (`verification_status` `pending` / `verified` / `failed`, `verification_due_at`, `verification_decided_at`, `verification_failed_reason`; migration `004_verification_review_and_profile_details.sql`), and the login lock (`failed_login_count`, `login_locked_until`).

**Database rules for every new table:**

- **Ids:** `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`.
- **Main (parent) tables** have `is_active SMALLINT DEFAULT 1`, `is_deleted SMALLINT DEFAULT 0` (both `CHECK (… IN (0, 1))`), `created_at` and `updated_at`. Child / log tables (e.g. `otp_codes`, `user_consents`) have `created_at` and `updated_at`.
- **`updated_at`** is kept current by a `set_updated_at` trigger on every table.
- **Text columns are `VARCHAR` with a length in steps of 8** (8, 16, 32, 64, 128, 256, 512), the smallest that fits what the column holds. Times are `TIMESTAMPTZ`.
- **Deletes are soft deletes** (`is_deleted = 1`). Every query on a main table filters `is_deleted = 0`. Unique values use a partial unique index `… WHERE is_deleted = 0`, so a deleted row frees its email / number.
- **Fixed value lists** use a `CHECK (col IN (…))`. Unique indexes are named `uq_<table>_<column>` so errors can be mapped to messages.

A duplicate on a unique index throws an error with `error.code === constant.DB_ERROR.UNIQUE_VIOLATION` and `error.constraint` = the index name.

Local database: `role_app` on the local PostgreSQL 18 (`psql` is at `C:\Program Files\PostgreSQL\18\bin\psql.exe`).

## Validation rules (`modules/v1/validation_rules/commonValidation.js`)

Build each API's Joi schema from these instead of writing the rule again:

`email` (trimmed, lowercase, max 254), `countryCode` (only `constant.ALLOWED_COUNTRY_CODES`, `+91` by default), `mobileNumber` (7–15 digits), `indianMobileNumber` (10 digits starting 6–9), `newPassword` (8–64, a letter and a number, max 72 bytes), `confirmPassword("password")`, `username`, `fullName` (letters, spaces, `.` `'` `-`), `mustAccept` (a checkbox that must be ticked), `address`, `language`, `otp` (6-digit string), `deviceFields` (an object to spread in), `pagination` (`page`, `limit`), `dateRange` (`search`, `from_date`, `to_date`), `id`.

Add `.required()` where a field must be sent: `email: email.required()`.

## Adding an API

The sign-up APIs are the reference implementation. Copy their style:

| Step | File | What goes there |
| --- | --- | --- |
| 1. Validation | `modules/v1/validation_rules/<area>Validation.js` | Joi schemas built from `commonValidation.js`; `export default { schemaA, schemaB }` |
| 2. Module | `modules/v1/module/<area>Module.js` | Small private helpers at the top (e.g. `checkOtp`, `sendSaveError`), then `const <area>Module = { async doThing(request, res) { try { … } catch (error) { … } } }` |
| 3. Controller | `modules/v1/controllers/<area>Controller.js` | Thin `async` methods. **Public API:** pass `{ ...request.body, ip: request.ip }`. **Logged-in API:** pass the whole `request` (the module needs `request.loginUser` / `request.file`) |
| 4. Route | `modules/v1/routes/<area>Route.js` | One `<area>Routes.post(...)` per API: `rateLimiter` → `allowedRoles` → `upload.single` → `validateJoi` → controller |
| 5. Wire up | `server.js`, `constant.js`, `languages/` | `app.use("/api/v1/<area>/", <area>Routes)`; public paths in `BYPASS_ROUTES`; new message keys in all three language files |
| 6. Database | `database/schema.sql` | New tables / columns, plus the `ALTER` script for the existing database |

A protected route:

```js
jobRoutes.put("/:id", middleware.allowedRoles(constant.ROLES.EMPLOYER), middleware.validateJoi(editJobSchema), jobController.editJob);
```

## Auth APIs (`/api/v1/auth`)

Sign-up matches the mockup's "Create your account" screen: Name, Email, Password, Phone + "Send code", SMS code, and the checkboxes.

| Method | Path | Access | Body |
| --- | --- | --- | --- |
| POST | `/send-otp` | Public, 20 / 15 min per IP | `mobile_number` (10 digits, 6–9 first), `country_code` (`+91`), `purpose` (`signup`) |
| POST | `/login` | Public, 30 / 15 min per IP | `email`, `password`, optional device fields |
| POST | `/signup` | Public, 20 / 15 min per IP | `role` (`candidate` / `employer`), `full_name`, `email`, `password`, `country_code`, `mobile_number`, `otp`, `is_adult` (true), `accept_terms` (true), `accept_reference_check` (true, `candidate` only), optional device fields: `device_uid`, `device_type` (`web` default), `device_name`, `device_model`, `os_version`, `app_version`, `push_token` |

**send-otp:** refuses a number that already has an account. Per number: one code every 60 s (`rest_otp_wait_before_resend`, `data.retry_after_seconds`) and 5 an hour (`rest_otp_limit_reached`). The code is valid 5 minutes. Success: `data = { expires_in_seconds, resend_after_seconds }`.

**signup:** if both the email and the mobile already have an account → `rest_account_exists_login` (the person is coming back: log in). Otherwise checks email and mobile are free, then the newest code for that number (5 guesses, single use, expiry). Then in **one transaction**: the code is marked used, and the `users` row, the `user_consents` rows and the `user_devices` login are saved. Success: `data = { token, device_uid, is_steps, next_step, current_step, user }` (the app / browser keeps `device_uid` and sends it with every login), where `next_step` is `institution_verification` (job seeker) or `company_type` (recruiter), the next screen in the mockup. A sign-up racing another with the same email / mobile gets the friendly "already exists" message (from the unique constraint). The mobile number is saved only here, after the code proved it.

**login:** returns the same as signup: `data = { token, device_uid, is_steps, next_step, current_step, user }`, so a user who closed the app mid-verification continues where they left off (see "Where the app opens" below). A wrong email and a wrong password get the same message (and take the same time). 5 wrong passwords in a row lock the account for 15 minutes (`rest_login_locked`).

**Where the app opens** (`resumePoint` in `onboardingModule.js`; sent by signup, login and every onboarding response). Worked out from what is saved, not stored in a column of its own, so it can't get out of sync: each step is saved the moment its API succeeds, so closing the app loses nothing.

| Field | Meaning |
| --- | --- |
| `is_steps` | `1` = still on the verification screens, `0` = in the app (`build_profile`, `active`, or a founder in `limited_access`). The list is `constant.VERIFYING_STEPS` |
| `next_step` | The screen: `users.onboarding_step` |
| `current_step` | The first step of the user's flow not done yet (e.g. `employment`); `null` on a pick-the-type screen, when every step is done (show Submit) or after Submit |

## Verification APIs (`/api/v1/onboarding`)

One engine runs both roles' flows. Each user's steps, in order, come from their role and type (`flowOf` in `onboardingModule.js`, `constant.TYPE_STEPS`): a step opens when the one before it is done. `users.onboarding_step` moves along the flow and is what login returns as `next_step`.

**Job seekers:**
1. `institution_verification`: upload the institution document (`doc_type`: `id_card` / `bonafide_letter` / `graduation_certificate`) → `candidate_type`
2. `candidate_type`: pick `full_time` / `freelancer` / `intern` → `candidate_verification`
3. `candidate_verification`: the type's steps:
   - full_time: `identity` → `employment` → `resume_docs`
   - freelancer: `identity` → `client_attestation` → `case_studies`
   - intern: `identity` → `resume`
4. Submit → `build_profile` (straight into the app: build the profile card), documents checked within 7 days.

**Recruiters:**
1. `company_type`: pick `registered_company` / `founder` → `company_verification`
2. `company_verification`: the type's steps:
   - registered_company: `company_registration` (`business_type` `opc` → 1 document, `pvt_ltd` / `llp` → 2) → `identity`
   - founder, 4 stages: `identity` → `company_registration` (1 document) → `domain` (live, not free mail) → `work_email` (a mailbox on that domain, confirmed with an emailed code)
3. A founder may **enter the app after any stage** (`/enter-app` → `limited_access`) with the limits of the stage reached (`constant.FOUNDER_STAGE_LIMITS`: 5 swipes/day + 1 job listing → 10 + 3 → 20 + 5 → no limit; in `/status` as `founder.limits`, for the swipe / job APIs to enforce) and keep verifying from the app.
4. Submit → `active` (straight into the app, full access), documents checked within 7 days.

Until Submit the user may go back: redo a step (re-uploading replaces its files) or change the type (all steps except institution and identity are removed with their files; a founder who entered the app can't change type). After Submit everything is locked (`rest_verification_locked`). Every successful call returns the same data as `/status`.

| Method | Path | Who | Body |
| --- | --- | --- | --- |
| GET | `/status` | both | – : `is_steps`, `next_step`, `current_step`, `role`, `onboarding_step`, `candidate_type`, `company_type`, `steps` (in order; each: `key`, `status`, `done`, `locked`, `files`, `doc_type`, `business_type`, `domain`, `work_email`…), `face_match_accepted`, `can_submit`, `founder` (`stage`, `limits`, `can_enter_app`) |
| POST | `/documents/:step` | both | multipart: `files`, plus `doc_type` (institution) or `business_type` (registered company). `:step` = `institution`, `employment`, `resume_docs`, `case_studies`, `resume`, `company_registration` |
| POST | `/identity` | both | `accept_face_match` (true) |
| POST | `/submit` | both | – |
| POST | `/candidate-type` | job seekers | `candidate_type` |
| POST | `/client-attestation` | job seekers | `client_name`, `client_email` (not the user's own) |
| POST | `/company-type` | recruiters | `company_type` |
| POST | `/domain` | recruiters | `domain` (e.g. `yourcompany.com`; `www.` is dropped) |
| POST | `/work-email/send-code` | recruiters | `work_email` |
| POST | `/work-email/verify` | recruiters | `work_email`, `otp` |
| POST | `/enter-app` | recruiters (founder) | – |

Upload limits (`constant.UPLOAD_STEPS`): institution 1 file, PDF/JPG/PNG, 10 MB · employment 6, PDF/JPG/PNG, 10 MB each · resume_docs 6, PDF/DOC/DOCX/JPG/PNG, 5 MB each · case_studies 6, PDF/JPG/PNG, 10 MB each · resume 1, PDF/DOC/DOCX, 5 MB · company_registration 1–2, PDF/JPG/PNG, 10 MB each.

Each file must really be the type its name says (first bytes checked), and the same file can't be uploaded twice or for another step. Writes run in a transaction with the user's row locked (`FOR UPDATE`), so two requests at once can't skip a step or submit twice.

**Domain live** asks DNS only (the system resolver, 4 s timeout) and needs at least one public address: `localhost`-style domains (127.0.0.1, 10.x, 192.168.x…) are refused. The server never connects to a domain the user typed. **Work email**: must be on the verified domain or a subdomain, can't be used by another account, the code is limited like the SMS code (`config/otp.js`); changing the domain removes a work email confirmed on the old one.

**Not connected yet (TODO):**
- **Identity:** DigiLocker + face match. In development `/identity` passes at once (`provider = dev_stub`); in production it answers `rest_identity_unavailable`. Aadhaar numbers must never be sent to or stored by this server.
- **Emails:** the client attestation email; in production the work email code is sent with `common.sendMail` (SMTP), in development it is not sent (code `123456`).
- **Documents:** virus scanning / OCR (to check a file really is the document asked for), and a download API if documents are ever needed again (`common.decryptFile`).

## Job APIs (`/api/v1/jobs`)

Visitors see jobs on the home page and the jobs page without signing up. **Apply** flow in the app: no token → the API answers 401 → open Sign up (keep the job id to come back to). Logged in but not verified (`users.verification_completed_at` empty) → `rest_verification_required` with `data = { is_steps, next_step, current_step }` → open that verification screen. Verified → the application is saved.

| Method | Path | Who | Body / query |
| --- | --- | --- | --- |
| GET | `/guest` | anyone (in `BYPASS_ROUTES`), 300 / 15 min per IP | query: `page`, `limit`, `search` (title / company / location), `location`, `company`, `job_type`, `exclude_job_type`, `work_mode`, `salary_min`, `salary_max`, `ids`, `sort` → `{ jobs, pagination: { page, limit, total } }` |
| GET | `/guest/facets` | anyone, same limit | → `{ total, locations, companies: [{ name, jobs, job_types, cities }] }` |
| GET | `/guest/:id` | anyone, same limit | → `{ job }`, or code 3 when the job isn't listed |
| POST | `/:id/apply` | job seekers, verified | – → `{ application: { id, job_id, status, applied_at } }`; again → `rest_already_applied` |
| POST | `/` | recruiters, verified | `title`, `company_name`, `location`, `job_type` (`full_time` / `part_time` / `freelance` / `internship`), `work_mode` (`onsite` / `remote` / `hybrid`), optional `salary_min`, `salary_max` (≥ min), `description` → `{ job }` |

Listed jobs are open, not deleted, and posted by a recruiter who isn't blocked or deleted. Job fields never include the recruiter's contact details. A recruiter may post with full access (`active`), or as a founder in `limited_access` up to `FOUNDER_STAGE_LIMITS[stage - 1].job_listings` open jobs (`rest_job_limit_reached`); the user row is locked while posting, so two posts at once can't pass the limit.

`GET /jobs/guest` takes more filters (`location`, `company`, `exclude_job_type`, `salary_min` / `salary_max`, `ids`, `sort`), returns the page and the total from one query (`COUNT(*) OVER()`), and `GET /jobs/guest/facets` returns the total, the cities and the companies for the filters and the companies page. Both answers are cached in memory for `constant.JOB_LIST_CACHE_SECONDS` (per server process); posting a job clears the cache.

Database changes for an existing database: `database/migrations/001_jobs.sql`, `002_candidate_profiles.sql`, `003_profile_build_and_job_search.sql` (all already in `schema.sql`).

## Profile card APIs (`/api/v1/profile`)

After Submit a job seeker is on `build_profile`, and Submit starts building their card in the background (`startProfileBuild` in `config/profileBuilder.js`, not awaited, so Submit stays fast). The builder reads the files of the steps in `constant.PROFILE_BUILD.DOC_STEPS` (resume steps only, never identity / institution documents): PDF text through `unpdf`, DOCX through `mammoth`, DOC through `word-extractor`, JPG / PNG through `tesseract.js` OCR (English data from `@tesseract.js-data/eng`, nothing downloaded). Scanned PDFs have no text and are skipped. `parseResume` splits the text at its headings (Experience, Education, Skills…) and copies only lines it understands: dated jobs, degrees, listed skills, the name and headline at the top. A document without two resume sections or a dated job / degree is not a resume (a quotation, an ID card). The best document wins, the result is cut to `constant.PROFILE_LIMITS` (`cleanProfile`) and saved as a **draft** with `build_status = done`. `docs_hash` (SHA-256 of the documents' `sha256` values) means the same documents are never read twice; the row is claimed with one UPDATE so only one build runs per user (a build stuck in `building` for `PROFILE_BUILD.STALE_MINUTES` may start again). Strengths and growth areas are never extracted. `PUT /` saves and publishes the card; the first save moves the user to `active`. A published card is never overwritten by a build.

| Method | Path | Who | Body |
| --- | --- | --- | --- |
| GET | `/me` | job seekers | – : `{ build: { status, message, can_retry }, can_auto_build, profile }` |
| POST | `/auto-build` | job seekers on `build_profile`, 20 / 15 min per IP | – : same as `/me` (starts the build, answers at once) |
| PUT | `/` | job seekers on `build_profile` / `active` | `full_name`, `headline`, `city`, `about`, `experience`, `education` (with `start_year`), `skills`, `certifications`, `projects` (`link`: http(s) only), `strengths`, `growth_areas`, `disability` |

**Verified badge:** an entry gets `verified: true` only when it comes from the documents (`from_documents`) **and** `users.verification_status` is `verified`. The server decides `from_documents` on every save by comparing each entry with `extracted` (what the resume said): an entry changed or added by hand is self-declared. Whatever `from_documents` / `verified` the app sends is stripped (`validateJoi` `stripUnknown`).

Nothing leaves the server. Never read identity or institution documents for the card, and never save or log the extracted text.

## Coding rules for this backend

- **Keep code simple and readable.** Prefer plain, step-by-step code over clever one-liners or extra layers. Add a helper to `common.js` only when two or more APIs need it.
- **SQL uses PostgreSQL placeholders** `$1, $2…` with a values array. Never put request values into the SQL text. Table and column names come from code only.
- **Never send the raw database row** to the client. List the columns in `RETURNING` / `SELECT` (never `password_hash`, OTP hashes or other users' contact details).
- **Private files** (ID cards, certificates, resumes, payslips) must never go in the public `uploads/` folder: they go through `documentUpload` and are saved encrypted in `storage/documents`. Check the real file type from its bytes, never trust the name or the browser's MIME type.
- **Never store a mobile number before it is verified** (use `common.hashPhone` for anything keyed by an unverified number). **Never store Aadhaar numbers.**
- **Several writes that belong together** (e.g. user + consents + device login) go in one transaction.
- **Limits on everything a stranger can trigger** (SMS, email, login guesses): a per-IP `rateLimiter` in the route plus a per-account / per-number limit in the module.
- **Every module function has `try / catch`** and answers with `middleware.sendServerError(res, "<module>.<function>", error)` in the `catch`.
- **Messages are language keys** in all three language files. Never send a hard-coded English message.
- **Limits and fixed values live in `constant.js`.** Don't put bare numbers in modules.
- **Imports are ES modules** with the `.js` extension (`import db from "../../../config/db.js"`).
- **Passwords:** hash with `bcryptjs` (`constant.BCRYPT_ROUNDS`) and check with `bcrypt.compare`.
- **Files:** `<area>Route.js`, `<area>Controller.js`, `<area>Module.js`, `<area>Validation.js`, all in camelCase.

## Environment (`.env`, see `.env.example`)

| Key | Purpose |
| --- | --- |
| `NODE_ENV` | `production` turns on real SMS codes. Anything else uses `123456` and sends no SMS |
| `PORT` | Server port (default 5020) |
| `BASE_URL` | Public address of the API, used for image links |
| `ADMIN_PANEL_URL` | Frontend address allowed by CORS |
| `API_KEY` | Value every client sends in the `api-key` header |
| `JWT_WEB_TOKEN` | JWT signing secret (long random string, 32+ bytes) |
| `OTP_SECRET` | Key for hashing SMS codes and unverified mobile numbers (long random string) |
| `FILE_ENCRYPTION_KEY` | 64 hex characters: encrypts verification documents. **Never change it once files exist** (they could no longer be opened); back it up safely |
| `KEY`, `IV` | AES key (32 characters) and IV (16 characters) for encrypted bodies. Must match `enc_dec.html` |
| `DATABASE_URL` or `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL connection |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Email sending |
| `APP_NAME` | Name shown in the OTP email |

Never commit `.env` or `enc_dec.html`. Both are in `.gitignore`.
