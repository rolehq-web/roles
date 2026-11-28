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

Other HTTP statuses: `403` role not allowed, `429` too many requests, `404` unknown route, `500` server error.

Optional: body can be sent AES-encrypted as `text/plain` (KEY/IV from `.env`). Plain JSON also works.

---

## 1. Auth (no token)

### POST `/auth/send-otp`
```json
{ "country_code": "+91", "mobile_number": "9876543210", "purpose": "signup" }
```
Response `data`:
```json
{ "expires_in_seconds": 300, "resend_after_seconds": 60 }
```
Dev mode: OTP is always `123456`.

### POST `/auth/signup`
```json
{
  "role": "candidate",
  "full_name": "Rahul Sharma",
  "email": "rahul@gmail.com",
  "password": "abc12345",
  "country_code": "+91",
  "mobile_number": "9876543210",
  "otp": "123456",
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
- Optional device fields: `device_uid`, `device_type` (`web`|`android`|`ios`), `device_name`, `device_model`, `os_version`, `app_version`, `push_token`

### POST `/auth/login`
```json
{ "email": "rahul@gmail.com", "password": "abc12345", "device_uid": "abc-123", "device_type": "web" }
```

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
  "face_match_accepted": false,
  "can_submit": false,
  "founder": null,
  "verification_completed_at": null
}
```
- `status`: `not_started` | `submitted` | `verified` | `rejected`
- `founder` (founders only): `{ "stage": 1, "limits": {...}, "can_enter_app": true }`

### Endpoints
| Method & URL | Role | Body | Response `data` |
|---|---|---|---|
| GET `/onboarding/status` | both | – | Status |
| POST `/onboarding/candidate-type` | candidate | `{ "candidate_type": "full_time" }` (`full_time`/`freelancer`/`intern`) | Status |
| POST `/onboarding/company-type` | employer | `{ "company_type": "registered_company" }` (or `founder`) | Status |
| POST `/onboarding/documents/:step` | both | multipart: `files`, + `doc_type` or `business_type` | Status |
| POST `/onboarding/identity` | both | `{ "accept_face_match": true }` | Status |
| POST `/onboarding/client-attestation` | candidate (freelancer) | `{ "client_name": "...", "client_email": "..." }` | Status |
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

## 3. Jobs

### GET `/jobs/guest` (no token)
Query: `?page=1&limit=10&search=&job_type=full_time&work_mode=remote`
- `job_type`: `full_time` | `part_time` | `freelance` | `internship`
- `work_mode`: `onsite` | `remote` | `hybrid`
- `limit` max 50

Response `data`:
```json
{
  "jobs": [
    {
      "id": 1, "title": "...", "company_name": "...", "location": "...",
      "job_type": "full_time", "work_mode": "remote",
      "salary_min": 300000, "salary_max": 600000,
      "description": "...", "posted_at": "..."
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": "25" }
}
```
Note: `total` comes as a string → use `Number(total)`.

### GET `/jobs/guest/:id` (no token)
Response `data`: `{ "job": { ...same fields } }`. Not found → `code: 3`.

### POST `/jobs/:id/apply` (candidate)
No body.
Success `data`:
```json
{ "application": { "id": 1, "job_id": 5, "status": "applied", "applied_at": "..." } }
```
- Not verified → `code: 0`, `data: { "is_steps", "next_step", "current_step" }` → open verification screen.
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
  "description": "At least 10 characters"
}
```
- Salary = ₹ per year, optional; `salary_max` ≥ `salary_min`.
- Success `data`: `{ "job": {...} }`
- Founder limit reached → `code: 0`, `data: { "job_listings": N }`.
