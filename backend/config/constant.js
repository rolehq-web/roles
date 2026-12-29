import COUNTRIES from "./countries.js";

// App-wide settings. Secrets (DB, SMTP, JWT, API key) stay in .env
export default {
    PORT: process.env.PORT || 5020,
    // The frontend address allowed by CORS
    ADMIN_PANEL_URL: process.env.ADMIN_PANEL_URL || "http://localhost:3000",
    // Start of every uploaded file's link (common.imageUrl)
    IMAGE_BASE_URL: `${process.env.BASE_URL || "http://localhost:5020"}/uploads/`,

    // users.role: job seeker = candidate, recruiter = employer
    ROLES: { CANDIDATE: "candidate", EMPLOYER: "employer" },
    // user_devices.device_type (the mockup is a website: web is the default)
    DEVICE_TYPES: ["web", "android", "ios"],

    // Routes that work without a login token
    BYPASS_ROUTES: [
        "/api/v1/auth/send-otp",
        "/api/v1/auth/signup",
        "/api/v1/auth/login",
        "/api/v1/auth/send-email-otp",
        "/api/v1/auth/verify-otp",
        "/api/v1/auth/forgot-password",
        "/api/v1/auth/reset-password",
        "/api/v1/jobs/guest", // job listing + job detail for visitors who haven't signed up
        "/api/v1/onboarding/client-attestation/answer", // a freelancer's client answers from the emailed link
    ],

    // Requests per IP address per window (middleware.rateLimiter). Generous enough for a college / office
    // network where many people share one IP; the per-number / per-account limits do the real protection
    RATE_LIMITS: {
        SEND_OTP: { max: 20, minutes: 15 },
        SIGNUP: { max: 20, minutes: 15 },
        VERIFY_OTP: { max: 40, minutes: 15 }, // "Verify" next to a sign-up code (each code also has OTP_MAX_ATTEMPTS)
        LOGIN: { max: 30, minutes: 15 },
        PASSWORD_RESET: { max: 20, minutes: 15 }, // forgot-password + reset-password
        ACCOUNT: { max: 20, minutes: 15 },        // change email / phone (codes + password checks), delete account
        UPLOAD: { max: 30, minutes: 15 },
        JOB_LIST: { max: 300, minutes: 15 }, // guest job listing (home page / jobs page, no login)
        PROFILE_BUILD: { max: 20, minutes: 15 }, // "Build my profile": reads files and runs OCR (CPU)
        SWIPE: { max: 300, minutes: 15 },        // Discover swipes (pass / request)
        ATTESTATION: { max: 30, minutes: 15 },   // the client's answer page (public, from the emailed link)
        CHAT: { max: 600, minutes: 15 },         // chat messages and polling
        IDENTITY: { max: 20, minutes: 15 },      // DigiLocker sessions started (per IP; IDENTITY.PER_ACCOUNT per user)
        API_PER_IP: { max: 3000, minutes: 15 },  // every /api request from one IP, before the api-key and token checks (server.js)
        // Per logged-in account (middleware.accountRateLimiter), whatever the IP:
        API: { max: 1500, minutes: 15 },         // every API together (server.js, middleware.apiRateLimiter)
        SAVE_JOB: { max: 120, minutes: 15 },     // save / unsave a job
        APPLY: { max: 60, minutes: 15 },         // apply for a job
        JOB_WRITE: { max: 30, minutes: 15 },     // post / edit / delete a job
        WRITE: { max: 120, minutes: 15 },        // other writes: answer a request, undo a pass, card, resumes, ghost mode, onboarding picks
    },

    // Response languages (languages/en.js, hn.js, guj.js), picked from the Accept-Language header
    LANGUAGES: ["en", "hi", "gu"],
    DEFAULT_LANGUAGE: "en",

    // ---------- Database ----------
    DB_TIME_ZONE: "Asia/Kolkata",
    // PostgreSQL error codes, e.g. if (error.code === constant.DB_ERROR.UNIQUE_VIOLATION) …
    DB_ERROR: { UNIQUE_VIOLATION: "23505", FOREIGN_KEY_VIOLATION: "23503" },

    // ---------- Auth ----------
    // A login token (saved per device in user_devices) lasts this long
    TOKEN_EXPIRY_DAYS: 30,
    BCRYPT_ROUNDS: 12,
    // After this many wrong passwords in a row the account can't log in for LOGIN_LOCK_MINUTES
    LOGIN_MAX_FAILS: 5,
    LOGIN_LOCK_MINUTES: 15,
    PASSWORD_MIN_LENGTH: 8,
    PASSWORD_MAX_LENGTH: 64,
    USERNAME_MIN_LENGTH: 2,
    USERNAME_MAX_LENGTH: 100,
    ADDRESS_MAX_LENGTH: 256,
    DEFAULT_COUNTRY_CODE: "+91",
    // Phone numbers of these countries can sign up (config/countries.js, same list as the frontend's picker).
    // +91 numbers are checked as Indian mobiles (10 digits, 6–9 first); others as 6–14 digits, at most 15 with the code
    ALLOWED_COUNTRY_CODES: [...new Set(COUNTRIES.map(([, , dial]) => dial))],
    INDIA_COUNTRY_CODE: "+91",

    // ---------- Sign-up ----------
    // user_consents.consent_type, saved with CONSENT_VERSION. Change the version when the Terms change
    // (face_match is still allowed in the database for old rows, but there is no face match step any more)
    CONSENT_TYPES: { AGE: "age_18_plus", TERMS: "terms_privacy", REFERENCE_CHECK: "reference_check" },
    CONSENT_VERSION: "1.0",
    // ---------- Onboarding: where each user is (users.onboarding_step); the app opens this screen after login ----------
    ONBOARDING_STEP: {
        INSTITUTION: "institution_verification",       // job seeker: upload the institution document
        CANDIDATE_TYPE: "candidate_type",              // job seeker: pick full-time / freelancer / intern
        CANDIDATE_VERIFICATION: "candidate_verification", // job seeker: the steps of the picked type, then Submit
        COMPANY_TYPE: "company_type",                  // recruiter: pick registered company / founder
        COMPANY_VERIFICATION: "company_verification",  // recruiter: the steps of the picked type, then Submit
        LIMITED_ACCESS: "limited_access",              // founder: in the app with the limits of the stage reached
        BUILD_PROFILE: "build_profile",                // job seeker submitted (verified): build the profile card
        ACTIVE: "active",                              // recruiter submitted (verified): full access
    },
    // The first step after sign-up
    SIGNUP_NEXT_STEP: { candidate: "institution_verification", employer: "company_type" },
    // Where each role goes after Submit (no waitlist: straight into the app while the documents are checked)
    VERIFIED_STEP: { candidate: "build_profile", employer: "active" },
    // users.verification_status: the check of the documents after Submit. pending = the user uses the app meanwhile;
    // verified = Verified badges; failed = no login and no API (scripts/reviewVerification.js decides for now)
    VERIFICATION_STATUS: { PENDING: "pending", VERIFIED: "verified", FAILED: "failed" },
    VERIFICATION_REVIEW_DAYS: 7,
    // A user whose verification failed may still call these (the app reads why, then logs out)
    FAILED_VERIFICATION_ALLOWED_ROUTES: ["/api/v1/onboarding/status"],
    // Until Submit the user may go back and redo steps; after it everything is locked
    EDITABLE_STEPS: ["institution_verification", "candidate_type", "candidate_verification",
        "company_type", "company_verification", "limited_access"],
    // The verification screens (response is_steps = 1). After them the user is in the app (is_steps = 0);
    // a founder in limited_access is in the app too, even with stages still open
    VERIFYING_STEPS: ["institution_verification", "candidate_type", "candidate_verification",
        "company_type", "company_verification"],
    // Where the type (job seeker / recruiter) may still be picked or changed
    TYPE_CHANGE_STEPS: ["candidate_type", "candidate_verification", "company_type", "company_verification"],

    // ---------- Verification types and their steps ----------
    CANDIDATE_TYPES: ["full_time", "freelancer", "intern"],
    COMPANY_TYPES: ["registered_company", "founder"],
    // The steps of each type, in order: a step opens only when the one before it is done.
    // A job seeker's institution step always comes first (before the type is picked)
    TYPE_STEPS: {
        full_time: ["identity", "employment", "resume_docs"],
        freelancer: ["identity", "client_attestation", "case_studies"],
        intern: ["identity", "resume"],
        registered_company: ["company_registration", "identity"],
        founder: ["identity", "company_registration", "domain", "work_email"],
    },
    // Registered company: how many registration documents each type of business uploads (a founder uploads 1)
    BUSINESS_TYPES: { opc: 1, pvt_ltd: 2, llp: 2 },
    // A founder can use the app after any stage; each stage reached unlocks more (null = no limit).
    // For the swipe and job APIs (later): FOUNDER_STAGE_LIMITS[stage - 1]
    FOUNDER_STAGE_LIMITS: [
        { swipes_per_day: 5, job_listings: 1 },
        { swipes_per_day: 10, job_listings: 3 },
        { swipes_per_day: 20, job_listings: 5 },
        { swipes_per_day: null, job_listings: null },
    ],
    // Free mail services can't prove a company: refused as a company domain or work email
    FREE_MAIL_DOMAINS: ["gmail.com", "googlemail.com", "yahoo.com", "yahoo.in", "yahoo.co.in", "ymail.com", "outlook.com",
        "hotmail.com", "live.com", "msn.com", "rediffmail.com", "icloud.com", "me.com", "proton.me", "protonmail.com",
        "aol.com", "zoho.com", "gmx.com", "mail.com", "yandex.com"],
    // Cities with more than one name (lowercase; the first is today's official name). The fit score's location check
    // treats every name of a group as the same city (config/fitScore.js citySpellings). Only whole renames / common
    // spellings: no short forms that could appear inside other words
    CITY_ALIASES: [
        ["bengaluru", "bangalore"],
        ["mumbai", "bombay"],
        ["chennai", "madras"],
        ["kolkata", "calcutta"],
        ["gurugram", "gurgaon"],
        ["pune", "poona"],
        ["vadodara", "baroda"],
        ["thiruvananthapuram", "trivandrum"],
        ["kochi", "cochin"],
        ["mysuru", "mysore"],
        ["mangaluru", "mangalore"],
        ["puducherry", "pondicherry"],
        ["varanasi", "benares", "banaras"],
        ["prayagraj", "allahabad"],
        ["visakhapatnam", "vizag", "vishakhapatnam"],
        ["kozhikode", "calicut"],
        ["belagavi", "belgaum"],
        ["hubballi", "hubli"],
        ["guwahati", "gauhati"],
        ["shimla", "simla"],
        ["ahmedabad", "amdavad"],
        ["bhubaneswar", "bhubaneshwar"],
        ["tiruchirappalli", "trichy", "tiruchirapalli"],
        ["delhi", "new delhi"],
    ],
    // "Domain live": DNS lookup of the company domain gives up after this long
    DOMAIN_CHECK_TIMEOUT_MS: 4000,
    // Emails (config/mail.js): sent through Brevo's HTTP API when BREVO_API_KEY is set, otherwise over SMTP
    MAIL: {
        BREVO_API_URL: "https://api.brevo.com/v3",
        TIMEOUT_MS: 10000,
        // How long the answer to "is MAIL_FROM a verified sender in Brevo?" is kept before asking Brevo again
        SENDER_CHECK_MINUTES: 60,
        // The rôle. logo at the top of every email: frontend/public/assets/logo.svg (cream letters for a dark band),
        // kept on Cloudinary (public, brand/role-logo) as a PNG because mail apps don't show SVG. Empty = typed word mark
        LOGO_URL: "https://res.cloudinary.com/b1r1edea/image/upload/c_scale,w_320/v1797050355/brand/role-logo.png",
    },
    // verification_steps.status
    STEP_STATUS: { SUBMITTED: "submitted", VERIFIED: "verified", REJECTED: "rejected" },
    INSTITUTION_DOC_TYPES: ["id_card", "bonafide_letter", "graduation_certificate"],
    // Identity step: the user shares their Aadhaar from DigiLocker, through Surepass (config/surepass.js). Each session
    // is a paid call, so an account may start PER_ACCOUNT of them per window on top of the per-IP RATE_LIMITS.IDENTITY
    IDENTITY: {
        SANDBOX_URL: "https://sandbox.surepass.app", // used when SUREPASS_BASE_URL is empty
        TIMEOUT_MS: 20000,
        PER_ACCOUNT: { max: 5, minutes: 24 * 60 },
        COMPLETE_PER_ACCOUNT: { max: 20, minutes: 15 }, // "did they finish?" checks after coming back
        LINK_MINUTES: 10,     // how long the DigiLocker link works
        SESSION_MINUTES: 60,  // how long after starting the result can still be collected
        RETURN_PATH: "/onboarding/identity", // the page of the app DigiLocker sends the user back to
        // The options of Surepass's "DigiLocker via link", as in its console
        DIGILOCKER_OPTIONS: {
            send_sms: false,
            send_email: false,
            verify_phone: false,
            verify_email: false,
            skip_main_screen: false,
            signup_flow: false,
        },
        PROVIDER: "digilocker",
    },
    // File rules of each upload step (from the mockup): how many files, which types, how big each may be
    UPLOAD_STEPS: {
        institution: { maxFiles: 1, maxMB: 10, types: ["pdf", "jpg", "png"] },
        employment: { maxFiles: 6, maxMB: 10, types: ["pdf", "jpg", "png"] },
        resume_docs: { maxFiles: 6, maxMB: 5, types: ["pdf", "doc", "docx", "jpg", "png"] },
        case_studies: { maxFiles: 6, maxMB: 10, types: ["pdf", "jpg", "png"] },
        resume: { maxFiles: 1, maxMB: 5, types: ["pdf", "doc", "docx"] },
        company_registration: { maxFiles: 2, maxMB: 10, types: ["pdf", "jpg", "png"] }, // exact count: BUSINESS_TYPES
    },
    // The first bytes every real file of that type starts with: a renamed file (e.g. virus.exe → cv.pdf) is refused
    FILE_SIGNATURES: {
        pdf: "25504446",   // %PDF
        png: "89504e47",
        jpg: "ffd8ff",
        doc: "d0cf11e0",   // old Word
        docx: "504b0304",  // Word (zip)
    },
    // Verification documents: private, encrypted, outside the public uploads/ folder
    DOCUMENT_DIR: "storage/documents",

    // ---------- OTP ----------
    // otp_codes.purpose. SMS: signup (sign-up phone), phone_change (new number). Email: signup_email (sign-up email),
    // work_email (founder's work email), forgot_password (reset code), email_change (new email address)
    OTP_PURPOSE: {
        SIGNUP: "signup", SIGNUP_EMAIL: "signup_email", WORK_EMAIL: "work_email",
        FORGOT_PASSWORD: "forgot_password", EMAIL_CHANGE: "email_change", PHONE_CHANGE: "phone_change",
    },
    // The purposes whose code goes by email (config/mail.js); the rest go by SMS
    EMAIL_OTP_PURPOSES: ["signup_email", "work_email", "forgot_password", "email_change"],
    // SMS codes for phone numbers. Off (12 Dec 2026, until an SMS provider with DLT registration is set up): sign-up and
    // "Change phone" take the number without a code, and it is saved unverified (users.mobile_verified_at stays empty).
    // On: sign-up needs mobile_token from /auth/verify-otp and Change phone needs the SMS code, as before.
    // Keep in step with PHONE_OTP in frontend/src/constants/features.ts
    PHONE_OTP: false,
    OTP_EXPIRY_MINUTES: 5,
    OTP_RESEND_SECONDS: 60,     // wait between two codes to one number
    OTP_MAX_PER_HOUR: 5,        // codes to one number per hour
    OTP_MAX_ATTEMPTS: 5,        // guesses per code; then a new code is needed
    // How long a "verified" token from /auth/verify-otp works for /auth/signup (the rest of the form can take a while)
    SIGNUP_VERIFIED_MINUTES: 30,
    // Outside production every OTP is this (common.generateOtp) and no SMS is sent
    DEV_OTP: "123456",

    // ---------- Uploads (config/multer.js) ----------
    UPLOAD_DIR: "uploads",
    ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png"],
    MAX_IMAGE_SIZE_BYTES: 2 * 1024 * 1024, // 2 MB

    // ---------- Jobs ----------
    JOB_TYPES: ["full_time", "part_time", "freelance", "internship"],
    WORK_MODES: ["onsite", "remote", "hybrid"],
    // Sector filter of the jobs list (GET /jobs/guest?sector=). A job is in a sector when its title, company
    // industry or skills has a word that starts with one of these (a trailing space = the whole word; descriptions
    // are not read: "it", "web" and "data" are in almost every one).
    // Keep the same words as frontend/src/features/discover/lib/sector.ts
    JOB_SECTORS: {
        marketing: ["marketing", "marketer", "brand", "seo", "sem", "social media", "content", "campaign", "advertis", "growth",
            "performance marketing", "public relations", "pr ", "copywrit", "digital agency", "media buying", "sales "],
        media_creative: ["design", "creative", "film", "video", "motion", "animat", "illustrat", "photograph", "art director",
            "graphic", "ux", "ui", "editor", "editing", "production", "studio", "media", "music", "writer", "journalis"],
        finance: ["finance", "financial", "account", "audit", "tax", "bank", "invest", "chartered", "ca ", "treasury", "payroll",
            "credit", "insurance", "fintech"],
        technology: ["developer", "engineer", "software", "tech", "data", "devops", "cloud", "programm", "frontend", "front-end",
            "backend", "back-end", "full stack", "fullstack", "it ", "qa", "testing", "machine learning", "ai ", "cyber",
            "mobile app", "web"],
    },
    // The Discover card of a job (Post a job, all optional): company line, skill tags, good / hard parts
    JOB_CARD_LIMITS: { INDUSTRY: 64, TEAM_SIZE: 1000000, SKILLS: 10, SKILL: 32, STRENGTHS: 256 },
    // job_applications.status (only "applied" is used for now; the recruiter will move it later)
    APPLICATION_STATUS: { APPLIED: "applied", SHORTLISTED: "shortlisted", REJECTED: "rejected", HIRED: "hired" },

    // ---------- Profile card (job seekers) ----------
    // candidate_profiles.source / status. draft = built or being edited, published = recruiters can see it
    PROFILE_SOURCES: { AUTO: "auto", MANUAL: "manual" },
    PROFILE_STATUS: { DRAFT: "draft", PUBLISHED: "published" },
    // candidate_profiles.build_status: the background build from the documents (config/profileBuilder.js)
    BUILD_STATUS: { BUILDING: "building", DONE: "done", FAILED: "failed" },
    // "Build it from my documents": a text-extraction library reads the job seeker's resume (no paid API).
    // Starts by itself after Submit; the app polls GET /profile/me
    PROFILE_BUILD: {
        // Steps whose files may hold a resume (never identity / institution documents). Most useful first
        DOC_STEPS: ["resume", "resume_docs", "case_studies"],
        MAX_FILES: 8,               // files read in one build
        STALE_MINUTES: 5,           // a build still "building" after this (server restarted) may be started again
    },
    // Files on the card: proof for an entry ("Add proof") or a case study / project / research paper
    PROFILE_FILES: { MAX_MB: 10, TYPES: ["pdf", "jpg", "png", "doc", "docx"], PURPOSES: ["proof", "project"], CLOUDINARY_FOLDER: "profiles" },
    // Limits of what a profile card holds (the extracted data is cut to these too)
    PROFILE_LIMITS: {
        NAME: 128, HEADLINE: 128, CITY: 64, TEXT: 128, STRENGTHS: 256, ABOUT: 1024, DISABILITY: 256,
        EXPERIENCE: 20, EDUCATION: 10, SKILLS: 30, SKILL: 64,
        CERTIFICATIONS: 20, PROJECTS: 12, PROJECT_TEXT: 256, LINK: 512,
        ENTRY_TEXT: 512,            // "What you did" on a job
        GRADE: 32,                  // "8.2 CGPA", "78%"
    },
    // Kind of job on a profile card's work experience ("Type" on Write your card)
    PROFILE_WORK_TYPES: ["full_time", "part_time", "freelance", "internship", "self_employed"],
    // candidate_profiles.gender: picked by the job seeker on their card (not taken from DigiLocker), shown to a
    // recruiter only after a match and never part of the fit score. not_said = "Prefer not to say"
    PROFILE_GENDERS: ["female", "male", "non_binary", "not_said"],

    // ---------- Resumes (job seekers, Account → Resumes) ----------
    // The resume files from verification (IMPORT_STEPS) are copied in (encrypted, on this server) the first time the
    // list is read. New uploads go to Cloudinary (CLOUDINARY) and become the default
    RESUMES: {
        MAX: 10,                    // saved resumes per job seeker
        MAX_MB: 5,
        TYPES: ["pdf", "doc", "docx"],
        IMPORT_STEPS: ["resume", "resume_docs"],
        NAME: 64, TAGS: 5, TAG: 32,
    },
    // Resumes uploaded on the Resumes page go to Cloudinary (config/cloudinary.js), in resumes/<user id>.
    // authenticated = never public: the backend reads them with a download link that works for LINK_SECONDS
    CLOUDINARY: {
        RESUME_FOLDER: "resumes",
        // Verification documents: verification/<user id>/<uuid>, encrypted with FILE_ENCRYPTION_KEY before upload.
        // verification_documents.stored_name = STORED_PREFIX + the public_id (no prefix = a file in DOCUMENT_DIR)
        VERIFICATION_FOLDER: "verification",
        STORED_PREFIX: "cld:",
        DELIVERY_TYPE: "authenticated",
        LINK_SECONDS: 300,
    },
    // candidate_resumes.storage: local = encrypted in DOCUMENT_DIR (copied from verification), cloudinary = uploaded
    RESUME_STORAGE: { LOCAL: "local", CLOUDINARY: "cloudinary" },

    // ---------- Matching (Discover → request → match) ----------
    MATCHING: {
        REQUEST_DAYS: 15,           // a request nobody answers expires after this
        DECK_SIZE: 20,              // cards per GET /matching/deck
        DECK_POOL: 300,             // newest candidates / jobs scored for one deck (best fit first)
        // Jobs imported from job sites belong to this account: they are listed in Jobs (Apply), never in Discover,
        // because nobody is there to answer a request
        IMPORTED_JOBS_EMAIL: "scraped-jobs@role.local",
    },
    // ---------- Freelancer "Client attestation" ----------
    // The client gets an email with a signed link (nothing stored for it) and answers yes / no: the step becomes
    // verified / rejected. Each save emails the client, so an account may save it PER_ACCOUNT times a day
    CLIENT_ATTESTATION: {
        LINK_DAYS: 30,
        PER_ACCOUNT: { max: 5, minutes: 24 * 60 },
    },
    // ---------- Job seekers' Credits (Discover) ----------
    // One request (right swipe) = 1 Credit. WEEKLY free Credits each week, from Monday 00:00 India time.
    // Worked out from match_requests, nothing is stored. Passes and accepting a recruiter's request are free
    CREDITS: {
        PLAN: "free",               // the only plan for now
        WEEKLY: 10,
    },
    // ---------- Chat (one thread per match) ----------
    // Real-time chat (config/realtime.js): a WebSocket at PATH that only pushes events to the app
    REALTIME: {
        PATH: "/ws",
        TICKET_SECONDS: 60,         // a ticket from POST /chats/realtime-ticket opens a socket only this long
        PING_SECONDS: 30,           // dead connections (no pong) are dropped
        RECHECK_SECONDS: 60,        // sockets of logged-out devices / blocked or deleted accounts are closed
        MAX_PER_USER: 10,           // open sockets per account (tabs and devices)
        MAX_PAYLOAD_BYTES: 1024,    // the app only sends "typing"; anything bigger closes the socket
        // "typing…": at most one handled per socket per MIN_GAP_MS, and at most CHATS_PER_SOCKET different chats
        // checked per socket (each chat is checked in the database once), so a client can't flood the database
        TYPING: { MIN_GAP_MS: 1000, CHATS_PER_SOCKET: 50 },
    },
    CHAT: {
        TEXT: 2000,                 // characters per message
        PAGE: 50,                   // messages per page (newest first)
        FILE_MB: 10,
        FILE_TYPES: ["pdf", "jpg", "png", "doc", "docx"],
        CLOUDINARY_FOLDER: "chats", // chats/<match id>
    },
    REQUEST_STATUS: { PENDING: "pending", ACCEPTED: "accepted", DECLINED: "declined", EXPIRED: "expired" },

    // Guest job list / filters are the same for everyone: kept in memory this long (cleared when a job is posted)
    JOB_LIST_CACHE_SECONDS: 30,
    JOB_LIST_CACHE_MAX_ENTRIES: 500,
    JOB_SORTS: ["new", "salary", "experience"],
    MAX_EXPERIENCE_YEARS: 50,
    MAX_JOB_IDS: 100,           // ?ids= (saved / applied jobs of the visitor)

    // ---------- Lists ----------
    DEFAULT_PAGE_SIZE: 10,
    MAX_PAGE_SIZE: 50,
    SEARCH_MAX_LENGTH: 100,
};
