# CLAUDE.md

Backend of **rôle.**, a verified hiring app with two account types: job seekers (`candidate`) and recruiters (`employer`).
Node.js + Express 5 + PostgreSQL REST API, written as ES modules (`"type": "module"`). It is a real product going to production, so every API must be safe against data leaks and abuse.

Design mockup (the source of truth for screens and fields): https://classy-cranachan-4ca2b3.netlify.app/

Built so far: sign-up with an email code (the SMS code is off for now: `PHONE_OTP`) (`/auth/send-otp`, `/auth/send-email-otp`, `/auth/verify-otp`, `/auth/signup`), login (`/auth/login`), forgot / reset password (`/auth/forgot-password`, `/auth/reset-password`), the account (`/account/*`: change email, change phone, delete account), the verification flows of job seekers and recruiters (`/onboarding/*`), jobs (`/jobs/*`: guest listing, apply, post a job) and the job seeker's profile card (`/profile/*`, built from their resume by text-extraction libraries in the background). Logout and the rest of the app (discover, chat, managing jobs and applicants…) come later.

**No waitlist, but a check after Submit:** when a user presses Submit with every step done, they go straight into the app while their documents are checked within `constant.VERIFICATION_REVIEW_DAYS` (7) days (`users.verification_status = pending`, `verification_due_at`; the app shows a banner). The decision is made with `npm run verification:review -- <user id> verified | failed "reason"` (`scripts/reviewVerification.js`) until an admin panel exists. **First look at the documents:** `npm run verification:review -- <user id> documents` prints the user, their steps (business type, domain…) and the company name on their newest job, and writes their documents decrypted to `storage/review/<user id>/` on this computer; check a company's certificate on the MCA register (CIN / LLPIN) before marking it verified. `verified` / `failed` (or `-- <user id> clean`) delete that folder. A recruiter's Verified badge (`company_verified` on job cards, Account) shows only once `verification_status = verified`. **verified** → the submitted steps become `verified` and profile entries that come from the documents show the Verified badge. **failed** → the user is logged out everywhere, login answers `rest_verification_failed` with the reason, and every API except `GET /onboarding/status` (`constant.FAILED_VERIFICATION_ALLOWED_ROUTES`) answers 403 `rest_verification_failed` with `data.verification_failed`.

## Commands

```bash
npm install
npm run dev      # nodemon server.js (port 5020 by default)
npm start        # node server.js
npm run verification:review -- pending                      # who is waiting for the check
npm run verification:review -- <user id> documents          # their steps + documents decrypted into storage/review/<id>
npm run verification:review -- <user id> verified           # or: failed "reason shown at login" (both delete storage/review/<id>)
npm run mail:test -- preview | verify | send you@example.com  # try the emails (see "Emails")
npm run seed:demo        # local only: jobseeker@example.com / recruiter@example.com (Demo@12345)
npm run seed:companies   # local database only (already on Neon): the mockup's companies (Studio Meraki, Supari, Kaleido, Northline) with open jobs
```

There are no tests or linter yet. The server stops at startup if it can't reach the database.

## Folder structure

```
backend/
├── server.js                    Creates the Express app, runs the middleware in order, mounts routes, handles errors
├── config/
│   ├── constant.js              App settings: ROLES, BYPASS_ROUTES, languages, auth / OTP / upload limits, page sizes
│   ├── countries.js             Countries whose phone numbers can sign up (same list as frontend/src/constants/countries.ts)
│   ├── db.js                    PostgreSQL connection pool (the `pg` package)
│   ├── dbHelper.js              insertQuery, updateQuery
│   ├── common.js                Shared helpers: email / mobile checkers, OTP, JWT, mail, uploaded files
│   ├── mail.js                  sendEmail / sendEmailLater: every email (Brevo API or SMTP + one branded layout)
│   ├── mailTemplates.js         What each email says (otp, password_changed, email_changed, account_deleted, message)
│   ├── surepass.js              Identity step: Aadhaar through DigiLocker (Surepass): startDigilocker, checkDigilocker
│   ├── multer.js                Image upload to uploads/
│   ├── documentUpload.js        Verification document upload (in memory, per-step limits)
│   ├── otp.js                   One-time codes (SMS + email): create with limits, check, mark used
│   ├── profileExtractor.js      Resume text (unpdf, mammoth, word-extractor, tesseract.js OCR) → profile card fields, cleanProfile
│   ├── profileBuilder.js        startProfileBuild: background build of the card (one at a time, never twice for the same documents)
│   ├── realtime.js              Real-time chat: WebSocket at /ws (ws package), tickets, sendTo(userId, event)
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
├── storage/documents/           Private files kept on this server, encrypted: older verification documents, resumes before
│                                they move to Cloudinary (git-ignored, never served)
├── storage/review/              Decrypted copies written by `verification:review -- <id> documents` (git-ignored, delete after)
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
7a. `middleware.clientIp`: the frontend's proxy calls the API from its own server, so every visitor would have its IP; it sends the visitor's address in `x-client-ip` (from Cloudflare's `cf-connecting-ip` on Render), and that header becomes `req.ip` only when the request has the right `api-key` and the value is an IP. Every per-IP limit and saved IP then counts the visitor.
7b. Per-IP limit on every request after this point: `constant.RATE_LIMITS.API_PER_IP` (3000 / 15 min), before the api-key and token checks reach the database.
8. `middleware.checkApi`: the `api-key` header must equal `API_KEY` (else 401, code `-1`).
9. `middleware.decryption`: a `text/plain` body is AES-decrypted into `req.body`. JSON and form-data pass through.
10. `middleware.tokenMiddleware`: needs a JWT in `token` or `Authorization: Bearer <jwt>`, except for paths that start with an entry in `constant.BYPASS_ROUTES`. Checks the token against `user_devices` and the user in the database and sets `req.loginUser = { id, role, device_id }`.
10b. `middleware.apiRateLimiter`: every API of a logged-in account together, `RATE_LIMITS.API` (1500 / 15 min per account, so an office sharing one IP doesn't share it). Public routes skip it.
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
| `accountRateLimiter(max, minutes)` | The same per logged-in account (after `allowedRoles`), for paid calls such as DigiLocker sessions, and per-account write limits: `RATE_LIMITS.APPLY` (60), `SAVE_JOB` (120), `JOB_WRITE` (30: post / edit / delete a job) per 15 min |
| `writeRateLimiter` | One shared per-account counter (`RATE_LIMITS.WRITE`, 120 / 15 min) for the small writes: accept / decline a request, undo a pass, save the card, resume default / delete, ghost mode, onboarding type picks, work-email verify, enter app, submit |
| `apiRateLimiter` | Used by `server.js` only: the overall per-account limit (`RATE_LIMITS.API`) |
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
| `fileTypeOf(file)` / `cleanFileName(name)` | The real type of an uploaded file from its first bytes (`constant.FILE_SIGNATURES`; `null` when the name and the bytes disagree); the uploaded name made safe to show back |
| `saveEncryptedFile(userId, buffer)` / `copyEncryptedFile(userId, storedName)` / `readEncryptedFile(storedName)` / `removeFiles(storedNames)` | Private files under `DOCUMENT_DIR/<user id>/<random>.bin` (verification documents and resumes). A missing file is fine for `removeFiles` |
| `saveDeviceLogin(userId, device, client?)` | Logs the user in on one device and returns `{ token, device_uid }`. `device` = the `deviceFields` plus `ip` and `user_agent`. Same `device_uid` again → that device's row gets the new token (the old one stops working). Pass the transaction's `client` inside a transaction |
| `hashToken(token)` | SHA-256 of a login token (what `user_devices.token_hash` holds) |
| `sendSms(phone, message)` | Not sent outside production. **In production it throws until an SMS provider is connected** (TODO in `common.js`) |
| `imageUrl(file)` | Full link for a file in `uploads/` (`null` when empty) |
| `deleteUpload(filename)` | Deletes a file from `uploads/`. A missing file is not an error |

```js
await common.checkunique("users", { email });                        // email free?
await common.checkunique("users", { country_code, mobile_number });  // mobile number free?
await common.checkunique("users", { email }, userId);                // free, ignoring the user's own row
```

`checkunique` ignores deleted rows (`is_deleted = 1`), so the table needs `id` and `is_deleted` columns, which every main table has.

`config/otp.js`: `otp.create({ target_hash, purpose, user_id?, ip })` → `{ code, otpId }` or `{ errorKey, data }` (one code per 60 s, 5 an hour per target), `otp.check({ target_hash, purpose, code, user_id? })` → `{ otpId }` or `{ errorKey }` (5 guesses, expiry, newest code only), `otp.markUsed(otpId, client)` inside the save's transaction, `otp.remove(otpId)` when sending failed. Use it for every new code. Purposes (`constant.OTP_PURPOSE`): `signup` (sign-up SMS), `signup_email` (sign-up email), `work_email`, `forgot_password`, `email_change`, `phone_change`. The 60 s wait counts every code sent to the same number / email, whatever its purpose.

`authModule.js` also exports `checkPassword(userId, password)` (for logged-in APIs that ask for the password again; wrong guesses count towards the login lock), `logoutEverywhere(userId, client?)` and `userResponse(user)`.

## Emails (`config/mail.js`, `config/mailTemplates.js`)

**Every email goes through one function**, never `nodemailer` directly:

```js
import mail from "../../../config/mail.js";
await mail.sendEmail({ to: email, template: "otp", data: { code, purpose: "signup", name } }); // throws if SMTP fails → rest_mail_failed
mail.sendEmailLater({ to: email, template: "password_changed", data: { name } });             // background, errors only logged
```

- `config/mailTemplates.js` holds what each email says. A template gets `data` and returns `{ subject, preheader, title, greeting, paragraphs, code, codeNote, button: { label, url }, note }`; `config/mail.js` draws every one with the same branded layout (HTML + plain-text copy, all text escaped, `**bold**` allowed, only http(s) button links). **A new email = a new entry in `mailTemplates.js`**; a one-off can use the `message` template.
- Templates now: `otp` (`purpose`: `signup`, `forgot_password`, `email_change`, `work_email`), `password_changed` (after a reset), `email_changed` (to the old address, new one masked), `account_deleted`, `client_attestation` (to a freelancer's client, with the answer link), `message`.
- Sent in production, or with `MAIL_ENABLED=true` in `.env` (local testing; email codes are then random instead of `123456`). Otherwise only logged.
- **Provider:** with `BREVO_API_KEY` set, through **Brevo's transactional API** (`POST https://api.brevo.com/v3/smtp/email`, `constant.MAIL`: 10 s timeout, the template name as Brevo tag), over HTTPS because Render's free plan blocks SMTP ports. `MAIL_FROM` must be a sender verified in Brevo: **Brevo accepts an email from an unknown sender (201) and rejects it a moment later**, visible only in its logs (`GET /smtp/statistics/events`), so `brevoKnowsSender` first checks (`GET /senders`, `/senders/domains`, kept `MAIL.SENDER_CHECK_MINUTES` 60) that `MAIL_FROM` is an active sender or on an authenticated domain; if not, the email goes straight over SMTP. On 12 Dec 2026 the only verified Brevo sender is `admin@rolehq.co` (no authenticated domain) and `MAIL_FROM` is a Gmail address, so local emails go over Gmail SMTP. **SMTP fallback:** when Brevo refuses or can't be reached (daily limit, down, IP not authorised…) the same email is sent with nodemailer over SMTP, if `SMTP_USER` and `SMTP_PASSWORD` are set (`SMTP_HOST`, `SMTP_PORT` 465 = TLS / 587 = STARTTLS; same 10 s timeouts, so a host that blocks SMTP ports fails fast). Without `BREVO_API_KEY` only SMTP is used. `sendEmail` answers `{ sent, via: brevo | smtp }` and throws only when every way failed. `MAIL_FROM` (`a@b.com` or `Name <a@b.com>`) and `APP_NAME` for both. Each failed try is logged as `mail.sendEmail: <template> → ra…@gmail.com failed (brevo | smtp): …` (the address masked, never the content).
- `npm run mail:test -- preview` (HTML files in `storage/mail-previews/`), `-- verify` (the Brevo API key and the SMTP login, each; sends nothing), `-- send you@example.com [template]` (real samples).
- Emails are in English for now (the request language isn't used yet).

`config/multer.js`: `upload.single("field_name")` in a route saves a JPG / PNG (max 2 MB) to the **public** `uploads/` folder (profile photos only). The saved name is `req.file.filename`. Store that name in the database and send `common.imageUrl(name)` to the client.

`config/documentUpload.js`: for a route with `:step`, reads that step's files (field `files`) into memory with the step's limits from `constant.UPLOAD_STEPS`. The module checks each file's real type from its first bytes (`constant.FILE_SIGNATURES`), then saves it with `common.saveDocument`: **encrypted here (AES-256-GCM, `FILE_ENCRYPTION_KEY`), then uploaded to Cloudinary** as a private raw file `verification/<user id>/<uuid>` (no extension: Cloudinary refuses `.bin`), so local and Render read the same files and a redeploy loses nothing. `stored_name` = `cld:<public_id>`. Without Cloudinary set up it goes to `storage/documents/<user_id>/<random>.bin` as before (no `cld:` prefix). `common.readEncryptedFile`, `copyEncryptedFile` and `removeFiles` handle both kinds.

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
| `otp_codes` | One-time codes (`purpose`: `signup` / `phone_change` SMS; `signup_email` / `work_email` / `forgot_password` / `email_change` email), a table of their own. **No mobile number or email is stored here**, only `target_hash` (keyed hash of it), `user_id` (when asked for while logged in), a keyed hash of the code, `attempts`, `expires_at`, `used_at`. Only the newest code for a number is accepted. Old rows will be deleted by a cron job added after deployment |
| `user_consents` | What each user agreed to (`age_18_plus`, `terms_privacy`, `reference_check` at sign-up; `face_match` only on rows saved before the face match was dropped), with `version`, IP, user agent and `created_at` (when accepted) |
| `verification_steps` | One row per verification step a user did: `step_key`, `status` (`submitted` / `verified` / `rejected`), `doc_type` (institution), `business_type` (company registration), `client_name` / `client_email` (client attestation), `domain`, `work_email` (unique across accounts), `provider` (identity), Doing a step again updates its row. `verified` / `rejected` are set by automatic checks (identity provider, domain, work email), and all submitted steps become `verified` when the document check after Submit passes (`scripts/reviewVerification.js`) |
| `jobs` | Job listings posted by recruiters (`employer_id`): `title`, `company_name`, `location`, `job_type`, `work_mode`, `salary_min` / `salary_max` (₹ per year, optional), `experience_min` / `experience_max` (years, optional; imported jobs filled from "Experience: 2-5 Yrs"), `description`, and for the Discover card (optional, migration `013`): `company_industry` ("Brand and digital agency"), `team_size`, `skills` (JSONB tags), `strengths`, `growth_areas`. `is_active = 0` = closed (not listed, no applications). Trigram (`pg_trgm`) GIN indexes on `title`, `company_name`, `location` for the "contains" search |
| `job_applications` | A job seeker (`candidate_id`) applied for a job: `status` (`applied` / `shortlisted` / `rejected` / `hired`; only `applied` used so far). One per job per job seeker (unique `job_id + candidate_id`) |
| `candidate_profiles` | A job seeker's profile card (one per user): `full_name`, `headline`, `city`, `experience` / `education` / `skills` (JSONB), `strengths`, `growth_areas`, `source` (`auto` / `manual`), `status` (`draft` / `published`), `about`, `certifications` / `projects` (JSONB), `disability` (written by the job seeker only), `date_of_birth` (`YYYY-MM-DD`, from DigiLocker in the identity step only, never by `PUT /profile`), `gender` (`constant.PROFILE_GENDERS`: `female` / `male` / `non_binary` / `not_said` = Prefer not to say; picked by the job seeker on their card, `PUT /profile`), `extracted` (the last build's result), `build_status` (`building` / `done` / `failed`), `build_error`, `build_started_at`, `docs_hash`, `published_at`. Experience / education / certification entries carry `from_documents` (set by the server only). Migrations: `002`, `003`, `004` |
| `verification_documents` | The files of a step: `original_name`, `stored_name` (`cld:<public_id>` = encrypted file on Cloudinary; otherwise a file in `storage/documents`), `file_type`, `size_bytes`, `sha256`. The same file can't be used twice by one user (unique `user_id + sha256`). Replacing a step's files marks the old rows deleted and removes the old files |

`users` also holds `mobile_verified_at` / `email_verified_at` (set at sign-up by the two codes, and when the number / email changes; older accounts may have no `email_verified_at` until a password reset), `onboarding_step` (where the user is; the app opens that screen after login), `candidate_type` (job seekers), `company_type` (recruiters), `verification_completed_at` (when the user pressed Submit), the check after Submit (`verification_status` `pending` / `verified` / `failed`, `verification_due_at`, `verification_decided_at`, `verification_failed_reason`; migration `004_verification_review_and_profile_details.sql`), and the login lock (`failed_login_count`, `login_locked_until`).

**Database rules for every new table:**

- **Ids:** `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`.
- **Main (parent) tables** have `is_active SMALLINT DEFAULT 1`, `is_deleted SMALLINT DEFAULT 0` (both `CHECK (… IN (0, 1))`), `created_at` and `updated_at`. Child / log tables (e.g. `otp_codes`, `user_consents`) have `created_at` and `updated_at`.
- **`updated_at`** is kept current by a `set_updated_at` trigger on every table.
- **Text columns are `VARCHAR` with a length in steps of 8** (8, 16, 32, 64, 128, 256, 512), the smallest that fits what the column holds. Times are `TIMESTAMPTZ`.
- **Deletes are soft deletes** (`is_deleted = 1`). Every query on a main table filters `is_deleted = 0`. Unique values use a partial unique index `… WHERE is_deleted = 0`, so a deleted row frees its email / number.
- **Fixed value lists** use a `CHECK (col IN (…))`. Unique indexes are named `uq_<table>_<column>` so errors can be mapped to messages.

A duplicate on a unique index throws an error with `error.code === constant.DB_ERROR.UNIQUE_VIOLATION` and `error.constraint` = the index name.

**One database for local and live (since 5 Dec 2026):** the local backend (`.env`) and Render both use the same Neon database (`DATABASE_URL`), so everything done locally is live data: test with temporary accounts and delete them afterwards, and run every new migration on Neon before deploying code that needs it. The old local database (`role_app` on PostgreSQL 18, `psql` at `C:\Program Files\PostgreSQL\18\bin\psql.exe`) is only used again if `DATABASE_URL` is emptied. Backups taken before the switch: `storage/db-backups/` (git-ignored).

## Validation rules (`modules/v1/validation_rules/commonValidation.js`)

Build each API's Joi schema from these instead of writing the rule again:

`email` (trimmed, lowercase, max 254), `countryCode` (only `constant.ALLOWED_COUNTRY_CODES`, from `config/countries.js`, `+91` by default), `phoneNumber` (the number for the `country_code` next to it: `+91` → `indianMobileNumber`, others 6–14 digits and at most 15 with the code; use it for every phone field), `mobileNumber` (7–15 digits), `indianMobileNumber` (10 digits starting 6–9), `newPassword` (8–64, a letter and a number, max 72 bytes), `confirmPassword("password")`, `username`, `fullName` (letters, spaces, `.` `'` `-`), `mustAccept` (a checkbox that must be ticked), `address`, `language`, `otp` (6-digit string), `deviceFields` (an object to spread in), `pagination` (`page`, `limit`), `dateRange` (`search`, `from_date`, `to_date`), `id`.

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

Sign-up matches the mockup's "Create your account" screen: Name, Email + "Send code", email code, Password, Phone (country picker) + "Send code", SMS code, and the checkboxes. Both roles prove their email and their phone with a code before the account exists.

**Phone codes are off (`constant.PHONE_OTP = false`, 12 Dec 2026, until an SMS provider with DLT registration is set up; frontend: `PHONE_OTP` in `frontend/src/constants/features.ts`, keep both the same):** sign-up takes the number without a code (`mobile_token` is ignored, the number must still be free and valid), and Account → Change phone needs only the new number and the password. The number is saved **unverified** (`mobile_verified_at` stays empty). `/auth/send-otp`, `/account/phone/send-code` and the SMS side of `/auth/verify-otp` still work but the app doesn't call them. Set both flags to `true` to bring the SMS codes back.

| Method | Path | Access | Body |
| --- | --- | --- | --- |
| POST | `/send-otp` | Public, 20 / 15 min per IP | `country_code` (any code in `config/countries.js`, `+91` default), `mobile_number` (`phoneNumber` rule), `purpose` (only `signup`, may be left out) |
| POST | `/send-email-otp` | Public, 20 / 15 min per IP | `email` |
| POST | `/verify-otp` | Public, 40 / 15 min per IP | `email` + `otp` (the email code), **or** `country_code` + `mobile_number` + `otp` (the SMS code) → `{ type, verified_token, expires_in_seconds }` |
| POST | `/login` | Public, 30 / 15 min per IP | `email`, `password`, optional device fields |
| POST | `/signup` | Public, 20 / 15 min per IP | `role` (`candidate` / `employer`), `full_name`, `email`, `email_token`, `password`, `country_code`, `mobile_number`, `mobile_token`, `is_adult` (true), `accept_terms` (true), `accept_reference_check` (true, `candidate` only), optional device fields: `device_uid`, `device_type` (`web` default), `device_name`, `device_model`, `os_version`, `app_version`, `push_token` |
| POST | `/forgot-password` | Public, 20 / 15 min per IP (shared with reset) | `email` |
| POST | `/reset-password` | Public, same limit | `email`, `otp`, `password` |

**Phone numbers from other countries:** any country in `config/countries.js` can sign up (Cuba, Iran, North Korea and Syria are left out; the frontend's picker has the same list). Before going live, limit the SMS provider to these countries and watch for SMS pumping (fake sign-ups that run up the SMS bill); the per-number limits still apply.

**send-email-otp:** refuses an email that already has an account; same limits as the SMS code.

**verify-otp** ("Verify" next to each code on the sign-up screen): one API for both. With `email` it checks the email code, with `mobile_number` the SMS code (`otp.check`: counts as one of the code's 5 guesses, does not use it up). A right code answers `verified_token` = `<code id>.<expiry>.<HMAC>` signed with `OTP_SECRET` over the code id, the expiry (`constant.SIGNUP_VERIFIED_MINUTES`, 30), the purpose and the email's / number's hash, so **nothing is stored** for it and it works only for that email / number. A wrong code answers `data.field` = `email` or `mobile`. **signup** needs both tokens (`email_token`, `mobile_token`): the account is created only when the email and the number are both verified. A missing, wrong or expired token answers `rest_email_not_verified` / `rest_mobile_not_verified` with `data.field`. Both codes are used up (`otp.markUsed`) in the sign-up transaction, so a token makes one account, and `email_verified_at` / `mobile_verified_at` are set.

**forgot-password:** makes a code (keyed by the email's hash) whether or not an account uses the email, emails it only when one does (in the background), and always answers `rest_reset_code_sent`, so it can't be used to find accounts. **reset-password:** checks the code, saves the new password, lifts the login lock, sets `email_verified_at` if empty, and logs the user out on every device.

**send-otp:** refuses a number that already has an account. Per number: one code every 60 s (`rest_otp_wait_before_resend`, `data.retry_after_seconds`) and 5 an hour (`rest_otp_limit_reached`). The code is valid 5 minutes. Success: `data = { expires_in_seconds, resend_after_seconds }`.

**signup:** if both the email and the mobile already have an account → `rest_account_exists_login` (the person is coming back: log in). Otherwise checks email and mobile are free, then the two `verify-otp` tokens (signature, expiry, made for this email / number). Then in **one transaction**: both codes are marked used (a code already used → not verified), and the `users` row, the `user_consents` rows and the `user_devices` login are saved. Success: `data = { token, device_uid, is_steps, next_step, current_step, user }` (the app / browser keeps `device_uid` and sends it with every login), where `next_step` is `institution_verification` (job seeker) or `company_type` (recruiter), the next screen in the mockup. A sign-up racing another with the same email / mobile gets the friendly "already exists" message (from the unique constraint). The mobile number and the email are saved only here, after the codes proved them.

## Account APIs (`/api/v1/account`, both roles, logged in)

**Settings** (Account page): `GET /settings` → `{ ghost_mode, candidate_type, company_type, verification: { status, due_at }, profile, resumes }`; `profile` (`{ status: null | draft | published, headline, city }`) and `resumes` (`{ count, default_name }`) are for job seekers only, `null` for recruiters. `PUT /ghost-mode` `{ on: boolean }` saves `users.ghost_mode` (job seekers hidden from every deck, recruiters not hiring; nothing reads it on the server yet). Migration: `006_resumes_and_ghost_mode.sql`.

**Company** (recruiters, Account → Edit profile): `GET /company` → `{ company: { name, industry, team_size, company_type, registration, domain, work_email, verification_status } }`. Nothing is stored for it (no table or column): name / industry / team size come from the recruiter's newest job (open ones first), `registration` (`{ status, business_type }`), `domain` (`{ status, domain }`) and `work_email` (`{ status }`) from their `verification_steps` (`null` = not done). They change it by editing a job (`PUT /jobs/:id`).

Each change below asks for the current password (`checkPassword`: wrong guesses count towards the login lock). All five share one per-IP limit (`constant.RATE_LIMITS.ACCOUNT`, 20 / 15 min); the codes also have the per-number / per-email limits of `config/otp.js`.

| Method | Path | Body |
| --- | --- | --- |
| POST | `/email/send-code` | `email` (new; not the current one `rest_email_same`, not another account's) → code to the new address |
| POST | `/email/verify` | `email`, `otp`, `password` → `{ user }`; the login email changes, `email_verified_at` set |
| POST | `/phone/send-code` | `country_code`, `mobile_number` (new; `rest_mobile_same`, not another account's) → SMS code |
| POST | `/phone/verify` | `country_code`, `mobile_number`, `otp`, `password` → `{ user }` (no `otp` while `PHONE_OTP` is off: the number is saved unverified) |
| DELETE | `/` | `password` → deletes the account |

**Delete account** (one transaction): `users.is_deleted = 1` (the email and number can sign up again), every device logged out, the user's `verification_steps`, `verification_documents`, `candidate_resumes` and `candidate_profiles` soft-deleted (`extracted` cleared), their `job_applications` and `saved_jobs` deleted, their open `jobs` closed (job list cache cleared). After the commit the folder `storage/documents/<user id>` is erased from disk, and the Cloudinary folders `resumes/<user id>/`, `profiles/<user id>/` and `verification/<user id>/`. Migration: `005_email_codes_and_account.sql`.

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
3. A founder may **enter the app after any stage** (`/enter-app` → `limited_access`) with the limits of the stage reached (`constant.FOUNDER_STAGE_LIMITS`: 5 swipes/day + 1 job listing → 10 + 3 → 20 + 5 → no limit; in `/status` as `founder.limits`; enforced on the server: `POST /matching/swipe` counts the day's swipes (India time) and answers `rest_swipe_limit_reached`, and the deck / swipe answers carry `swipes_today` for the Discover banner; `POST /jobs` answers `rest_job_limit_reached`) and keep verifying from the app.
4. Submit → `active` (straight into the app, full access), documents checked within 7 days.

Until Submit the user may go back: redo a step (re-uploading replaces its files) or change the type (all steps except institution and identity are removed with their files; a founder who entered the app can't change type). After Submit everything is locked (`rest_verification_locked`), with one exception (`canReplaceAfterSubmit`): a job seeker still on `build_profile` (card not published) whose check is still `pending` may replace the files of a resume step of their flow (`PROFILE_BUILD.DOC_STEPS`: `resume`, `resume_docs`, `case_studies`) with `POST /documents/:step`, reached from Back on "Build your profile"; the draft card is then built again from the new files in the background (`startProfileBuild`). `/status` marks those steps `replaceable: true`. Every successful call returns the same data as `/status`.

| Method | Path | Who | Body |
| --- | --- | --- | --- |
| GET | `/status` | both | – : `is_steps`, `next_step`, `current_step`, `role`, `onboarding_step`, `candidate_type`, `company_type`, `steps` (in order; each: `key`, `status`, `done`, `locked`, `files`, `doc_type`, `business_type`, `domain`, `work_email`…), `can_submit`, `founder` (`stage`, `limits`, `can_enter_app`) |
| POST | `/documents/:step` | both | multipart: `files`, plus `doc_type` (institution) or `business_type` (registered company). `:step` = `institution`, `employment`, `resume_docs`, `case_studies`, `resume`, `company_registration` |
| POST | `/identity/start` | both | no body → `{ "url", "session", "expires_in_seconds": 600 }`: keep `session`, send the user to `url` (DigiLocker). Already verified: `{ "url": null, "status": <Status> }`; no `SUREPASS_API_TOKEN`: `rest_identity_unavailable`. Per IP `RATE_LIMITS.IDENTITY`, per account `IDENTITY.PER_ACCOUNT` (5 a day: paid calls) |
| POST | `/identity/complete` | both | `{ session }`, when the user is back from DigiLocker: verifies the step, answers the status. `rest_identity_not_completed`, `rest_identity_not_aadhaar`, `rest_identity_session_expired`, `rest_identity_unavailable`. Per account `IDENTITY.COMPLETE_PER_ACCOUNT` |
| POST | `/submit` | both | – |
| POST | `/candidate-type` | job seekers | `candidate_type` |
| POST | `/client-attestation` | job seekers, `CLIENT_ATTESTATION.PER_ACCOUNT` (5 a day) | `client_name`, `client_email` (not the user's own) → saved as `submitted` and the client is emailed a link |
| GET | `/client-attestation/answer` | public (the client), `RATE_LIMITS.ATTESTATION` | `?token=` → `{ freelancer, client_name, status, answered }` |
| POST | `/client-attestation/answer` | public (the client), same limit | `token`, `answer` (`yes` / `no`) → the step becomes `verified` / `rejected`, once |
| POST | `/company-type` | recruiters | `company_type` |
| POST | `/domain` | recruiters | `domain` (e.g. `yourcompany.com`; `www.` is dropped) |
| POST | `/work-email/send-code` | recruiters | `work_email` |
| POST | `/work-email/verify` | recruiters | `work_email`, `otp` |
| POST | `/enter-app` | recruiters (founder) | – |

Upload limits (`constant.UPLOAD_STEPS`): institution 1 file, PDF/JPG/PNG, 10 MB · employment 6, PDF/JPG/PNG, 10 MB each · resume_docs 6, PDF/DOC/DOCX/JPG/PNG, 5 MB each · case_studies 6, PDF/JPG/PNG, 10 MB each · resume 1, PDF/DOC/DOCX, 5 MB · company_registration 1–2, PDF/JPG/PNG, 10 MB each.

Each file must really be the type its name says (first bytes checked), and the same file can't be uploaded twice or for another step. Writes run in a transaction with the user's row locked (`FOR UPDATE`), so two requests at once can't skip a step or submit twice.

**Client attestation** (freelancers): saving the step emails the client (`client_attestation` template) a link to the frontend's `/attest?token=…` page. The token is `<user id>.<expiry>.<HMAC>` signed with `OTP_SECRET` over the user id, the expiry (`CLIENT_ATTESTATION.LINK_DAYS`, 30) and the client's email, so nothing is stored for it and naming another client makes the old link stop working. The client answers once: yes → `verified`, no → `rejected` (a rejected step is not done: before Submit the freelancer names another client; after Submit the team sees it in the document check). The page shows only the freelancer's name, never their contact details.

**Domain live** asks DNS only (the system resolver, 4 s timeout) and needs at least one public address: `localhost`-style domains (127.0.0.1, 10.x, 192.168.x…) are refused. The server never connects to a domain the user typed. **Work email**: must be on the verified domain or a subdomain, can't be used by another account, the code is limited like the SMS code (`config/otp.js`); changing the domain removes a work email confirmed on the old one.

**Not connected yet (TODO):**
- **Identity: Aadhaar through DigiLocker, by Surepass** (`config/surepass.js`, `SUREPASS_*` in `.env`). `/identity/start` calls Surepass's `POST /api/v1/digilocker/initialize` (Bearer token, `IDENTITY.DIGILOCKER_OPTIONS`, link valid `LINK_MINUTES`) and answers the link plus a `session`. Nothing is stored for it: `session` = `<user id>.<expiry>.<client_id>.<HMAC with OTP_SECRET>`, valid `SESSION_MINUTES` and only for that user, so nobody can use another account's DigiLocker session. DigiLocker sends the user back to `ADMIN_PANEL_URL` + `IDENTITY.RETURN_PATH` (the app's `/onboarding/identity` page), which calls `/identity/complete`: it asks `GET /digilocker/status/<client_id>`, then `GET /digilocker/download-aadhaar/<client_id>`, and verifies the step (`provider = digilocker`) only when real Aadhaar data comes back. Coming back alone proves nothing. The download may work only once per session, so `/identity/complete` on a verified step answers success without calling Surepass. **Only a job seeker's date of birth is kept** (product decision, 21 Dec 2026), in `candidate_profiles.date_of_birth`, written in the same transaction as the step: this makes the empty draft row Submit would make anyway, no extra Surepass call. `NULL` when the Aadhaar has only a year, for recruiters, and for accounts verified before. Deleting the account clears it. **The name, number, address, photo and XML link are never saved, logged or returned**; only Surepass's `message_code` or the key names of an unexpected answer are logged. The account's `full_name` is **not** compared (product decision, 7 Dec 2026), so the step proves that a real Aadhaar was shared, not that it is the account holder's. Surepass's docs need a password. Confirmed on the sandbox (21 Dec 2026): `initialize` (`client_id`, `token`, `url`, `expiry_seconds`), `status` (`status`, `completed`, `failed`, `aadhaar_linked`…) and `download-aadhaar` of an unfinished session (422); the finished `download-aadhaar` answer (`aadhaar_xml_data`) still follows its public SDK README. **Local:** Surepass allows https return addresses only and its firewall answers 403 for `localhost` / `127.0.0.1`, so set `SUREPASS_RETURN_URL` to another https page; after DigiLocker open `http://localhost:3000/onboarding/identity`, or open the identity step again and press "Check now". **The API token expires after 30 days** (the current one on 6 Jan 2027): then every start answers `rest_identity_unavailable` until a new one is set. Without `SUREPASS_API_TOKEN` every start answers `rest_identity_unavailable`, in development too (the `dev_stub` shortcut was removed on 29 Dec 2026: local and live share one database; older rows may still have `provider = dev_stub`). **There is no face match** (dropped from the process; build it only if the product asks for it again).
- **Documents:** virus scanning / OCR (to check a file really is the document asked for), and a download API if documents are ever needed again (`common.decryptFile`).

## Job APIs (`/api/v1/jobs`)

Visitors see jobs on the home page and the jobs page without signing up. **Apply** flow in the app: no token → the API answers 401 → open Sign up (keep the job id to come back to). Logged in but not verified (`users.verification_completed_at` empty) → `rest_verification_required` with `data = { is_steps, next_step, current_step }` → open that verification screen. Submitted but the profile card isn't published yet (`build_profile`) → `rest_apply_profile_required` with `data.profile_required` → open the build-profile screen. Otherwise the application is saved.

| Method | Path | Who | Body / query |
| --- | --- | --- | --- |
| GET | `/guest` | anyone (in `BYPASS_ROUTES`), 300 / 15 min per IP | query: `page`, `limit`, `search` (title / company / location), `location`, `company`, `job_type`, `exclude_job_type`, `work_mode`, `sector`, `salary_min`, `salary_max`, `ids`, `sort` → `{ jobs, pagination: { page, limit, total } }` |
| GET | `/guest/facets` | anyone, same limit | → `{ total, locations, cities, job_types, work_modes, sectors (each [{ value, jobs }], only values with jobs; a city counted as location ILIKE finds it), salary_max, experience_max, companies: [{ name, jobs, job_types, cities }] }`: the jobs Filters pop-up builds its choices from it |
| GET | `/guest/:id` | anyone, same limit | → `{ job }`, or code 3 when the job isn't listed |
| POST | `/:id/apply` | job seekers, verified, published card | – → `{ application: { id, job_id, status, applied_at } }`; again → `rest_already_applied`; card not published (still on `build_profile`) → `rest_apply_profile_required` with `{ profile_required: true, is_steps, next_step, current_step }` |
| POST | `/` | recruiters, verified | `title`, `company_name`, `location`, `job_type` (`full_time` / `part_time` / `freelance` / `internship`), `work_mode` (`onsite` / `remote` / `hybrid`), optional `salary_min`, `salary_max` (≥ min), optional `experience_min`, `experience_max` (years, ≥ min), `description`, optional `company_industry`, `team_size`, `skills` (≤ 10, each ≤ 32), `strengths`, `growth_areas` (`constant.JOB_CARD_LIMITS`) → `{ job }` |

Listed jobs are open, not deleted, and posted by a recruiter who isn't blocked or deleted. Job fields never include the recruiter's contact details. A recruiter may post with full access (`active`), or as a founder in `limited_access` up to `FOUNDER_STAGE_LIMITS[stage - 1].job_listings` open jobs (`rest_job_limit_reached`); the user row is locked while posting, so two posts at once can't pass the limit.

`GET /jobs/guest` takes more filters (`location`, `company`, `exclude_job_type`, `sector` (`constant.JOB_SECTORS`: a word of the sector in the title, company industry or skills; the Filters pop-up of the Jobs page), `salary_min` / `salary_max`, `experience_min` / `experience_max` (years: jobs whose range reaches into it; jobs that don't state it are left out), `ids`, `sort` = `new` / `salary` / `experience`), returns the page and the total from one query (`COUNT(*) OVER()`), and `GET /jobs/guest/facets` returns the total, the cities and the companies for the filters and the companies page. Both answers are cached in memory for `constant.JOB_LIST_CACHE_SECONDS` (per server process); posting a job clears the cache.

Database changes for an existing database: `database/migrations/001_jobs.sql` … `014_saved_jobs_meetings_outcomes.sql` (all already in `schema.sql`). **On Neon only the `saved_jobs` part of `014` has been run (10 Dec 2026)**: its `meetings` table and the `matches` / `chat_messages` constraint changes are not on Neon yet; run them before deploying code that uses meetings or hired / event messages.

**Saved jobs** (`saved_jobs`): `GET /jobs/saved`, `PUT /jobs/:id/save`, `DELETE /jobs/:id/save` (job seekers, `RATE_LIMITS.SAVE_JOB` per account): Jobs → Saved, the same on every device.

## Profile card APIs (`/api/v1/profile`)

After Submit a job seeker is on `build_profile`, and Submit starts building their card in the background (`startProfileBuild` in `config/profileBuilder.js`, not awaited, so Submit stays fast). The builder reads the files of the steps in `constant.PROFILE_BUILD.DOC_STEPS` (resume steps only, never identity / institution documents): PDF text through `unpdf`, DOCX through `mammoth`, DOC through `word-extractor`, JPG / PNG through `tesseract.js` OCR (English data from `@tesseract.js-data/eng`, nothing downloaded). Scanned PDFs have no text and are skipped. `parseResume` splits the text at its headings (Experience, Education, Skills…) and copies only lines it understands: dated jobs, degrees, listed skills, the name and headline at the top. A document without two resume sections or a dated job / degree is not a resume (a quotation, an ID card). The best document wins, the result is cut to `constant.PROFILE_LIMITS` (`cleanProfile`) and saved as a **draft** with `build_status = done`. `docs_hash` (SHA-256 of the documents' `sha256` values) means the same documents are never read twice; the row is claimed with one UPDATE so only one build runs per user (a build stuck in `building` for `PROFILE_BUILD.STALE_MINUTES` may start again). Strengths and growth areas are never extracted. `PUT /` saves and publishes the card; the first save moves the user to `active`. A published card is never overwritten by a build.

| Method | Path | Who | Body |
| --- | --- | --- | --- |
| GET | `/me` | job seekers | – : `{ build: { status, message, can_retry }, can_auto_build, profile }` |
| POST | `/auto-build` | job seekers on `build_profile`, 20 / 15 min per IP | – : same as `/me` (starts the build, answers at once) |
| PUT | `/` | job seekers on `build_profile` / `active` | `full_name`, `headline`, `city`, `about`, `experience` (+ optional `employment_type` from `constant.PROFILE_WORK_TYPES`, `location`, `description`), `education` (with `start_year`, optional `grade`), `skills`, `certifications` (optional `link`), `projects` (`link`: http(s) only), `strengths`, `growth_areas`, `disability`, optional `gender` (`PROFILE_GENDERS`; left out = keep the saved value, null / "" = not given) |

The extra entry fields (`employment_type`, `location`, `description`, `grade`, certification `link`) are typed by hand on "Write your card" (Do it yourself). They live in the JSONB columns, so no migration, and they don't affect `from_documents` (only the fields in `ENTRY_KEYS` do).

**Verified badge:** an entry gets `verified: true` only when it comes from the documents (`from_documents`) **and** `users.verification_status` is `verified`. The server decides `from_documents` on every save by comparing each entry with `extracted` (what the resume said): an entry changed or added by hand is self-declared. Whatever `from_documents` / `verified` the app sends is stripped (`validateJoi` `stripUnknown`).

Nothing leaves the server. Never read identity or institution documents for the card, and never save or log the extracted text.

## Resume APIs (`/api/v1/resumes`, job seekers, logged in)

Account → Resumes. **Uploads go to Cloudinary** (`config/cloudinary.js`, `CLOUDINARY_*` in `.env`), straight from the browser:
1. `POST /upload-signature` `{ file_type }` → the server signs the upload (folder `resumes/<user id>`, a random `public_id` it picks, `type: authenticated`) and answers `{ upload_url, api_key, signature, folder, public_id, timestamp, type, max_mb }`. The API secret never leaves the server.
2. The browser posts the file and those fields to `upload_url` (Cloudinary, `raw` resource type).
3. `POST /` with Cloudinary's answer `{ public_id, version, signature }` plus `file_name`, `name`, `tags`. The server checks the signature (SHA-1 of `public_id` + `version` + secret: the answer really came from Cloudinary) and that `public_id` is in the user's folder, reads the file once to check its real type from the bytes, its size and that it isn't saved already, then saves `cloudinary_public_id` and `file_url` (`storage = cloudinary`). A refused file is removed from Cloudinary again.

Files are `authenticated`: their link doesn't open without a signature, so a resume is never public. **Open** = `GET /:id/link` → `{ url, expires_in_seconds }`: a Cloudinary download link that works for `CLOUDINARY.LINK_SECONDS` (`attachment: false`, so a PDF shows in the browser); `url` is null while the file is still on this server. Resumes copied from verification are moved to Cloudinary the next time the list is read (`moveLocalResumesToCloudinary`; a file that fails stays here and is tried again). Uploads that never reach step 3 stay on Cloudinary (no cleanup job yet).

Type `constant.RESUMES.TYPES` (PDF, DOC, DOCX, up to `MAX_MB` 5), at most `RESUMES.MAX` (10) per job seeker, the same file only once (`uq_candidate_resumes_file`). One default per job seeker (`uq_candidate_resumes_default`): a new upload becomes the default; deleting the default makes the newest one left the default. Every write locks the user's row, so two requests at once can't leave two defaults. Every answer is the whole list: `{ resumes: [{ id, name, tags, file_name, file_type, size_bytes, is_default, from_verification, uploaded_at }], limits: { max, max_mb, types } }`.

**From verification:** the PDF / Word files of the steps in `RESUMES.IMPORT_STEPS` (`resume`, `resume_docs`) are copied in on this server (a new encrypted copy under `storage/documents/<user id>/`, `storage = local`, `document_id` set) the first time the list or Settings is read (`importVerificationResumes`). A copy the job seeker deleted is never copied in again.

| Method | Path | Body |
| --- | --- | --- |
| GET | `/` | – |
| POST | `/upload-signature` | `file_type` (pdf / doc / docx) → the signed upload fields; `rest_resume_upload_unavailable` (Cloudinary not set up), `rest_resume_limit` |
| POST | `/` | `public_id`, `version`, `signature` (Cloudinary's answer), `file_name`, `name` (≤ 64, the file name when empty), `tags` ("Product Design, Figma": ≤ 5, each ≤ 32) → `rest_resume_uploaded`; `rest_resume_upload_invalid`, `rest_resume_duplicate`, `rest_resume_limit` (`{ max }`), `rest_file_type_not_allowed`, `rest_file_too_large` |
| PUT | `/:id/default` | – → `rest_resume_default_set` |
| DELETE | `/:id` | – → `rest_resume_deleted` (the file is erased, here or on Cloudinary) |
| GET | `/:id/link` | – → `{ url, expires_in_seconds }` (Cloudinary, a few minutes) |
| GET | `/:id/file` | – → the file itself (`Content-Disposition: inline`), not JSON. The frontend proxy passes `content-disposition` through |

Another user's id, or a deleted one, is `rest_resume_not_found`.

## Matching APIs (`/api/v1/matching`, both roles, in the app)

Discover → request → match (`modules/v1/module/matchingModule.js`, tables `swipes`, `match_requests`, `matches`, migration `009_matching.sql`). Job seekers swipe on **jobs**; recruiters swipe on **job seekers for one of their jobs**. Every row is about one job seeker and one job (the recruiter is the job's owner). Only jobs of real recruiters are in Discover: jobs of `MATCHING.IMPORTED_JOBS_EMAIL` (imported from job sites) stay in Jobs (Apply), since nobody would answer a request. In the app = job seekers on `build_profile` / `active`, recruiters on `active` / `limited_access` (else `rest_verification_required`).

- **Deck** (`GET /deck`, recruiters `?job_id=`, their newest open job when missing): job seekers get open requestable jobs of recruiters not in ghost mode; recruiters get published cards of job seekers not in ghost mode. Already passed, requested (live or declined) or matched cards are left out. **Every** card left is first ranked in the database by a quick form of the fit score (`candidatePreScore` / `jobPreScore` in `config/fitScore.js`: the same five checks and points, a skill or title word found anywhere in the text; a job seeker's years count as half there), so a good older card gets in, not only the newest; the best `MATCHING.DECK_POOL` (300) are then scored exactly with `fitScore` (0–100 from skills, titles, years, place, kind of job; missing data counts as half) and the best `DECK_SIZE` come back. The place check knows every name of a city (`constant.CITY_ALIASES`: Bangalore = Bengaluru, Gurgaon = Gurugram, Bombay = Mumbai…; `citySpellings`). Nothing is stored for it. `can_request` = the job seeker has a published card (needed to send a request). A recruiter with **no open job** gets browse mode: the newest `DECK_SIZE` published cards with `job: null`, `fit: null`, `card_id` `c<user id>-browse`, `can_request: false`, `browse: true`; the app hides the match %, × skips locally and ✓ asks them to post a job first.
- **Swipe** (`POST /swipe` `{ job_id, candidate_id (recruiters), action: pass | request }`): pass → `swipes`; request → `match_requests` (`expires_at` = +`REQUEST_DAYS` 15). The other side having asked already → their request is accepted and it is a match at once (`rest_matched`, `{ match }`). A pair + job is locked with `pg_advisory_xact_lock` so two swipes at the same moment can't both insert. Refused: a request declined before (`rest_request_declined_before`), already sent, already matched, a job that isn't the recruiter's / not open (`rest_match_job_not_found`), a job seeker without a published card (`rest_match_profile_required`).
- **Requests** (`GET /requests?box=received|sent`; `POST /requests/:id/accept` → `{ match }`, `/decline`): only the side a request was sent to may answer it. Pending requests past `expires_at` become `expired` when a user's requests are read and every night (cron, `expireRequests`).
- **Applications in Requests** (recruiters): `GET /requests?box=received` also lists the job seekers who pressed Apply on the recruiter's jobs (`job_applications.status = applied`, not matched yet) as items with `source: "application"` (`id` = the application id, no expiry). A job seeker who also sent a request for the same job shows once, as the request. `POST /applications/:id/accept` → a match (`request_id` null) and the application becomes `shortlisted`; `/decline` → `rejected` (the job seeker sees the status in Jobs → Applied). Any match of a job seeker and a job shortlists the application and accepts a request still waiting (`closeOtherWaysIn`). Nothing new is stored.
- **Card title:** `person.headline` is `cardHeadline(row)`: the saved headline when `isUsableHeadline` (profileExtractor.js: not a place, a city, a header word such as "Anywhere" / "Indian", digits or contact details), else the newest usable job title, else null (the app shows "Verified job seeker"). The junk headlines saved before these rules ("Gujarat", "Anywhere", "Indian") were replaced in the database on 11 Dec 2026 with the same fallback (5 cards); `cardHeadline` stays as a guard.
- **Matches** (`GET /matches`): only here do names, email, phone (and DigiLocker details, disability, project links) appear; job seekers see the recruiter's name and contact. `GET /matches/:id/resume` (recruiters): the job seeker's default resume (`sendDefaultResume`: a Cloudinary link or the file).
- **Passes** (`GET /passes`, `DELETE /passes/:id`): Matches → Rejected, with undo.

Cards: `{ card_id: "job-<id>", kind: "job", job, company_verified, fit: { score, parts }, recruiter }` and `{ card_id: "c<user id>-j<job id>", kind: "candidate", candidate_id, job, fit, person }`. Before a match `person` has no `full_name`, `email`, `phone`, `date_of_birth`, `gender`, `disability`, and project links are null. Recruiters' open jobs with their pending requests: `GET /api/v1/jobs/mine`.

**Job seekers' Credits** (free plan, `constant.CREDITS`): a new request costs 1 Credit, `CREDITS.WEEKLY` (10) a week from Monday 00:00 India time. Nothing is stored: `loadCredits` counts the job seeker's `match_requests` rows (`from_role = 'candidate'`) created this week, so a declined or expired request still counts. Passes are free, and so is a match made by swiping on a recruiter who asked first, or by accepting in Requests. No Credits left → `POST /swipe` answers `rest_credits_used_up` with `data.credits`. A job seeker's requests take an advisory lock (`credits:<user id>`), so two at the same moment can't both use the last Credit. `GET /matching/credits` (job seekers) → `{ credits: { plan, weekly, used, left, resets_at } }`; the deck and successful request / match answers carry the same `credits`. The optional daily limit a job seeker sets is kept in the browser only.

## Chat APIs (`/api/v1/chats`, both roles)

**One chat per job seeker + recruiter** (`chatModule.js`, table `chat_messages`, migration `010_chat.sql`): matched for two jobs = two matches but one chat. Nothing new is stored: each message still belongs to one match; the chat reads the messages of all the pair's matches together (`loadThread`: `ids`), and a new message goes into their newest open match (`writeId`). `:id` = any of the pair's match ids; `GET /` answers the oldest (`match_id`, `card_id`) plus `jobs: [{ match_id, job_id, title, card_id }]`, and the app maps every job's card to that chat (`live.chatOf`). Only the two sides can read or write it (anyone else: `rest_chat_not_found`). When every match of the pair is closed (an account was deleted) it is read-only (`rest_chat_closed`).

- **Fast list:** `matches` keeps `last_message_id` / `last_message_at` and each side's read pointer (`candidate_read_id`, `employer_read_id`). `GET /` returns every chat with its last message and unread count in one query: unread = the other side's messages with `id >` your read id, counted per match on the `(match_id, id)` index and added up per pair. Newest conversation first. **Read** moves the pointer of every match of the pair.
- **Messages:** `GET /:id/messages` = the newest `CHAT.PAGE` (50), oldest → newest, `has_more`; `?before=<id>` older ones (scrolling up), `?after=<id>` newer ones (catching up after a reconnect, or polling every 4 s while the real-time socket is down). `seen_up_to` = the other side has read your messages up to that id.
- **Send:** `POST /:id/messages` `{ text }` (≤ 2000) or, job seekers, `{ resume: true }` (opens their current default resume; a resume still on this server is moved to Cloudinary when shared, and again when opened: `sendDefaultResume` calls `moveLocalResumesToCloudinary`). `POST /:id/files` form-data `file`: PDF, JPG, PNG, DOC, DOCX up to `CHAT.FILE_MB` (10), type checked from the bytes; kept on Cloudinary in `chats/<match id>` (private) or, until Cloudinary is set up, encrypted under `storage/documents/<sender id>/`. Saving a message moves `last_message_*` and the sender's read pointer in one transaction with the match row locked.
- **Open a file:** `GET /:id/messages/:messageId/file` → `{ url }` (Cloudinary, a few minutes) or the file. **Read:** `POST /:id/read` `{ message_id }` (only moves forward, never past the last message).

Deleting an account closes its matches, expires its pending requests and hides the messages it sent (their Cloudinary files are removed).

**Real time (WebSocket, `config/realtime.js`, the `ws` package):** the socket **pushes** events; messages are still sent with the REST APIs above (validation, transactions, limits in one place). The only thing the app sends on it is "typing" (point 4b).
1. `POST /chats/realtime-ticket` (through the frontend proxy: api-key + login token) → `{ ticket, url, expires_in_seconds }`. `ticket` = `<user id>.<device id>.<expiry>.<HMAC>` (key `JWT_WEB_TOKEN`, `REALTIME.TICKET_SECONDS` 60), so the login token never goes in a URL and the api-key never reaches the browser. `url` = `BASE_URL` (or the address the request came to) as `ws(s)://…/ws`.
2. The browser opens `url?ticket=…` straight to the backend (Next.js route handlers can't carry a WebSocket). The upgrade (`server.on("upgrade")`, same port) is refused unless `Origin` = `ADMIN_PANEL_URL` (403), the ticket is valid (401) and the device is still logged in on a usable account (same rules as `tokenMiddleware`); at most `REALTIME.MAX_PER_USER` (10) sockets per account (429). The server answers `{ type: "ready" }`.
3. Events (`realtime.sendTo(userId, event)`): `message:new` `{ chat_id, message }` to both sides after `sendMessage` / `sendFile` (each with their own `mine`; the sender's other tabs too); `chat:read` `{ chat_id, seen_up_to }` to the other side after `markRead`. `chat_id` = the chat's id (oldest match of the pair). `matching:changed` `{ lists }` (`realtime.matchingChanged`): only the **names** of the lists that changed (`received`, `sent`, `matches`, `applied`), sent after the commit to the other side: a new request (`swipe` → their `received`), a request answered (`answer` → the requester's `sent`, + `matches` (+ `applied` for a job seeker) when accepted), a match by swiping back (→ `sent`, `matches`), an application answered (`answerApplication` → the job seeker's `applied`, + `matches`, `sent` when accepted), a new application (`jobModule.applyJob` → the recruiter's `received`). No query is added for the push: the ids are already in memory.
4. Pings every `PING_SECONDS` (30) drop dead sockets; every `RECHECK_SECONDS` (60) sockets of logged-out devices or blocked / deleted / failed-verification accounts are closed with code 4001. Anything else the app sends is ignored; more than `MAX_PAYLOAD_BYTES` closes the socket.
4b. **Typing:** the app sends `{ type: "typing", chat_id }` while writing (at most every 2.5 s); the other side of that chat gets `{ type: "typing", chat_id }` and shows "typing…" for 4 s. Nothing is stored. Whether the user is in that chat and it is still open is asked in the database **once per socket and chat** (`otherSideOf`, kept on the socket); one typing per socket per `REALTIME.TYPING.MIN_GAP_MS` (1 s) is handled, at most `TYPING.CHATS_PER_SOCKET` (50) chats per socket.
4c. **In the app:** ✓ under your message = sent, ✓✓ (clay) = read (`seen_up_to` ≥ its id, live through `chat:read`); the side menu's Chat shows how many chats have unread messages (from `GET /chats`, loaded once when the app opens, then kept by the events).
5. Frontend: `services/realtime.ts` (reconnects after 1, 2, 4… ≤ 30 s, at once when the tab is shown again or the network is back), `useRealtime()` in the dashboard layout, `handleRealtime` in `app-store.ts`. On every `ready` it catches up (`syncChats` + `pollChat` of the open chat). While connected the chat screen doesn't poll the thread and syncs the list every 60 s (safety net); while down it polls as before (4 s / 15 s).
6. **Matching events load only what changed** (`useRealtime` in `features/chat/hooks.ts`): events are gathered for 2 s, then `refreshMatching(lists)` (app-store) asks only those lists (`/matching/requests?box=…`, `/matching/matches`) and merges their cards, and `applied` → `useJobs.loadApplied()` (`/jobs/applications`). **Never the deck** (the heaviest call: fit scores). Nothing is loaded before the matching screens loaded once. After a reconnect (not the first connection) `received`, `sent`, `matches` are loaded once to catch up.
7. **One server process only** (sockets are kept in memory). With several instances, events must be shared (Redis pub/sub or Postgres `LISTEN` / `NOTIFY`). Not pushed: requests expiring (the nightly cron) and passes (your own only).

## Card files and reports

**Files on the card** (`profile_files`, migration `011_profile_files.sql`): `POST /api/v1/profile/files` form-data `file` + `purpose` (`proof` = "Add proof" for an experience / education / certification entry; `project` = a case study, project or research paper). PDF, JPG, PNG, DOC, DOCX up to `PROFILE_FILES.MAX_MB` (10), type checked from the bytes, kept on Cloudinary in `profiles/<user id>` (private). Answers `{ file: { id, name, type, size } }`; the app puts the id on the entry (`proof_file_id`) or project (`file_id`) and saves the card with `PUT /profile`, which keeps only ids that are the user's own (`keepOwnFiles`). `GET /api/v1/profile/files/:id` opens one for its owner or a recruiter matched with them (`{ url }` or the file). Before a match, recruiters' cards have no project `file_id`. Uploaded proof is for the team to check; an entry shows Verified only when it came from the documents and the documents passed the check.

**Reports** (`reports`, migration `012_reports.sql`): `POST /api/v1/reports` `{ job_id | candidate_id (or neither, from the Help center), reason: fee | fake | abuse | other, note? }`. A job reports its recruiter. One open report per person and account: reporting again updates it. Nobody is frozen automatically; the team reviews (`status`).

## Coding rules for this backend

- **Keep code simple and readable.** Prefer plain, step-by-step code over clever one-liners or extra layers. Add a helper to `common.js` only when two or more APIs need it.
- **SQL uses PostgreSQL placeholders** `$1, $2…` with a values array. Never put request values into the SQL text. Table and column names come from code only.
- **Never send the raw database row** to the client. List the columns in `RETURNING` / `SELECT` (never `password_hash`, OTP hashes or other users' contact details).
- **Private files** (ID cards, certificates, resumes, payslips) must never go in the public `uploads/` folder: they go through `documentUpload` and are saved encrypted (`common.saveDocument`: Cloudinary, or `storage/documents`). Check the real file type from its bytes, never trust the name or the browser's MIME type.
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
| `OTP_SECRET` | Key for hashing codes and unverified mobile numbers / emails (long random string) |
| `FILE_ENCRYPTION_KEY` | 64 hex characters: encrypts verification documents. **Never change it once files exist** (they could no longer be opened); back it up safely |
| `KEY`, `IV` | AES key (32 characters) and IV (16 characters) for encrypted bodies. Must match `enc_dec.html` |
| `DATABASE_URL` or `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL connection |
| `BREVO_API_KEY` | Brevo API key (`xkeysib-…`): emails go through Brevo's API, SMTP below is the fallback. Empty = SMTP only |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Email over SMTP (`config/mail.js`): the fallback when Brevo fails, or the only way without `BREVO_API_KEY`. `MAIL_FROM` = the sender for both (a verified Brevo sender) |
| `APP_NAME` | Sender name and the name inside emails (default `rôle.`) |
| `MAIL_ENABLED` | `true` = really send emails outside production too (email codes are then random) |
| `SUREPASS_API_TOKEN`, `SUREPASS_BASE_URL`, `SUREPASS_RETURN_URL` | Surepass token for the identity step (DigiLocker). Return URL: local testing only, empty in production. Base URL: sandbox `https://sandbox.surepass.app` (the default), production `https://kyc-api.surepass.app`; the token must belong to the same one |

Never commit `.env` or `enc_dec.html`. Both are in `.gitignore`.
