/* Shapes of the backend API (see backend/API_DOCS.md). */

/** Every API answers with this envelope. `code`: 1 ok, 0 error, 2 validation, 3 no data, -1 bad token / api-key. */
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data?: T;
}

export type Role = 'candidate' | 'employer';
export type CandidateType = 'full_time' | 'freelancer' | 'intern';
export type CompanyType = 'registered_company' | 'founder';

export type NextStep =
  | 'institution_verification'
  | 'candidate_type'
  | 'candidate_verification'
  | 'company_type'
  | 'company_verification'
  | 'limited_access'
  | 'build_profile'
  | 'active';

export interface User {
  id: number;
  role: Role;
  full_name: string;
  email: string;
  /** The email was confirmed with a code (sign-up, change email or password reset). */
  email_verified: boolean;
  country_code: string;
  mobile_number: string;
  onboarding_step: NextStep;
  candidate_type: CandidateType | null;
  company_type: CompanyType | null;
  created_at: string;
}

export interface StepFile {
  id: number;
  name: string;
  file_type: string;
  size_bytes: number;
  uploaded_at: string;
}

export interface VerificationStep {
  key: string;
  status: 'not_started' | 'submitted' | 'verified' | 'rejected';
  done: boolean;
  locked: boolean;
  doc_type: string | null;
  business_type: string | null;
  client_name: string | null;
  client_email: string | null;
  domain: string | null;
  work_email: string | null;
  files: StepFile[];
  /** After Submit: a resume step whose files may still be replaced (until the card is published). */
  replaceable?: boolean;
}

export interface FounderInfo {
  stage: number;
  limits: { swipes_per_day?: number | null; job_listings?: number | null; [k: string]: unknown };
  can_enter_app: boolean;
}

export interface OnboardingStatus {
  is_steps: 0 | 1;
  next_step: NextStep;
  current_step: string | null;
  role: Role;
  onboarding_step: NextStep;
  candidate_type: CandidateType | null;
  company_type: CompanyType | null;
  steps: VerificationStep[];
  can_submit: boolean;
  founder: FounderInfo | null;
  verification_completed_at: string | null;
  /** The check of the documents after Submit (up to 7 days; the app is usable meanwhile). */
  verification: Verification;
}

/** null status = not submitted yet. failed = the account can no longer use the app. */
export interface Verification {
  status: 'pending' | 'verified' | 'failed' | null;
  due_at: string | null;
  decided_at?: string | null;
  failed_reason?: string | null;
}

/** Entries that can carry the Verified badge (set by the server, never by the app). */
export interface EntryBadge {
  /** Exactly what the resume says. */
  from_documents?: boolean;
  /** From the documents AND the documents passed the check. */
  verified?: boolean;
  /** "Add proof": a file the job seeker uploaded for this entry (POST /profile/files). */
  proof_file_id?: number | null;
}

export interface AuthData {
  token: string;
  device_uid: string;
  is_steps: 0 | 1;
  next_step: NextStep;
  current_step: string | null;
  user: User;
}

export interface OtpData {
  expires_in_seconds: number;
  resend_after_seconds: number;
  /** Testing only: the fixed code, when nothing is really sent. */
  demo_code?: string;
}

export interface ApiJob {
  id: number;
  title: string;
  company_name: string;
  location: string | null;
  job_type: 'full_time' | 'part_time' | 'freelance' | 'internship';
  work_mode: 'onsite' | 'remote' | 'hybrid';
  salary_min: number | string | null;
  salary_max: number | string | null;
  /** Years of experience asked for; null = not stated. */
  experience_min: number | null;
  experience_max: number | null;
  description: string | null;
  /** The Discover card (optional): "Brand and digital agency", 24 people, skill tags, the good / hard parts. */
  company_industry?: string | null;
  team_size?: number | null;
  skills?: string[];
  strengths?: string | null;
  growth_areas?: string | null;
  posted_at: string | null;
}

export interface JobsPage {
  jobs: ApiJob[];
  pagination: { page: number; limit: number; total: number | string };
}

/** A job seeker's profile card (GET /profile/me, POST /profile/auto-build, PUT /profile). */
export interface ProfileExperience extends EntryBadge {
  title: string | null;
  company: string | null;
  /** "YYYY-MM" or "YYYY" */
  start: string | null;
  end: string | null;
  is_current: boolean;
  employment_type?: 'full_time' | 'part_time' | 'freelance' | 'internship' | 'self_employed' | null;
  location?: string | null;
  /** "What you did" */
  description?: string | null;
}

export interface ProfileEducation extends EntryBadge {
  degree: string | null;
  field: string | null;
  institution: string | null;
  start_year: number | null;
  /** The year it was completed (or is expected). */
  year: number | null;
  /** "8.2 CGPA" (optional) */
  grade?: string | null;
}

export interface ProfileCertification extends EntryBadge {
  name: string | null;
  issuer: string | null;
  year: number | null;
  /** Credential link, http(s) only (optional). */
  link?: string | null;
}

export interface ProfileProject {
  title: string | null;
  description: string | null;
  /** http(s) only. */
  link: string | null;
  /** An uploaded case study / project file (POST /profile/files). */
  file_id?: number | null;
}

export interface ProfileCardFields {
  full_name: string | null;
  headline: string | null;
  city: string | null;
  about: string | null;
  experience: ProfileExperience[];
  education: ProfileEducation[];
  skills: string[];
  certifications: ProfileCertification[];
  projects: ProfileProject[];
}

export interface Profile extends ProfileCardFields {
  strengths: string | null;
  growth_areas: string | null;
  disability: string | null;
  /** "YYYY-MM-DD" from DigiLocker (identity step): read-only, null when it gave none. */
  date_of_birth: string | null;
  gender: 'female' | 'male' | 'non_binary' | 'not_said' | null;
  /** Entries recruiters see as self-declared. */
  needs_proof: number;
  source: 'auto' | 'manual';
  status: 'draft' | 'published';
  /** Months of work experience (overlapping jobs counted once); null when no dates. */
  experience_months: number | null;
  /** false = the name on the documents doesn't look like the account's name. */
  name_matches_account: boolean;
  published_at: string | null;
  updated_at: string;
}

/** GET /profile/me and POST /profile/auto-build: the background build from the resume, and the card when there is one. */
export interface ProfileState {
  build: {
    /** null = never built; building = running (poll again); done; failed (message says why). */
    status: 'building' | 'done' | 'failed' | null;
    message: string | null;
    /** true = an unexpected error: "Try again" may work. false = the same documents give the same result. */
    can_retry: boolean;
  };
  /** May "Build it from my documents" still run (right after verification, card not published). */
  can_auto_build: boolean;
  verification: Pick<Verification, 'status' | 'due_at'>;
  /** From DigiLocker, also while there is no card yet. */
  date_of_birth: string | null;
  profile: Profile | null;
}

export interface FacetCount {
  value: string;
  jobs: number;
}

/** GET /jobs/guest/facets */
export interface JobFacets {
  total: number;
  /** First part of each listed job's location ("Mumbai"), sorted. */
  locations: string[];
  /** Values that have jobs, with how many, most first (sector = backend key, e.g. "marketing"). */
  cities?: FacetCount[];
  job_types?: Array<{ value: ApiJob['job_type']; jobs: number }>;
  work_modes?: Array<{ value: ApiJob['work_mode']; jobs: number }>;
  sectors?: FacetCount[];
  /** The highest salary (₹ per year) / experience (years) any job states; null when none does. */
  salary_max?: number | string | null;
  experience_max?: number | null;
  companies: Array<{ name: string; jobs: number; job_types: ApiJob['job_type'][]; cities: string[] }>;
}

/** A saved resume (Account → Resumes). */
export interface Resume {
  id: number;
  name: string;
  tags: string[];
  file_name: string;
  file_type: 'pdf' | 'doc' | 'docx';
  size_bytes: number;
  /** The one recruiters see unless the job seeker picks another. */
  is_default: boolean;
  /** Copied from the resume uploaded during verification. */
  from_verification: boolean;
  uploaded_at: string;
}

/** Every /resumes API answers the whole list. */
export interface ResumeList {
  resumes: Resume[];
  limits: { max: number; max_mb: number; types: string[] };
}

/** POST /resumes/upload-signature: what the browser sends to Cloudinary with the file (plus upload_url, max_mb). */
export interface ResumeUploadSignature {
  upload_url: string;
  api_key: string;
  signature: string;
  folder: string;
  public_id: string;
  timestamp: number;
  type: string;
  max_mb: number;
}

/** GET /account/settings: what the Account page shows. */
export interface AccountSettings {
  ghost_mode: boolean;
  candidate_type: CandidateType | null;
  company_type: CompanyType | null;
  verification: Pick<Verification, 'status' | 'due_at'>;
  /** Job seekers only. status null = no card yet. */
  profile: { status: 'draft' | 'published' | null; headline: string | null; city: string | null } | null;
  /** Job seekers only. */
  resumes: { count: number; default_name: string | null } | null;
}

/** A verification step on the company profile: submitted = being checked. */
export type CompanyStepStatus = 'submitted' | 'verified' | 'rejected';

/** GET /account/company (recruiters). Worked out on the server from their jobs and verification steps. */
export interface CompanyInfo {
  /** null until they post a job */
  name: string | null;
  industry: string | null;
  team_size: number | null;
  company_type: CompanyType | null;
  registration: { status: CompanyStepStatus; business_type: 'opc' | 'pvt_ltd' | 'llp' | null } | null;
  domain: { status: CompanyStepStatus; domain: string } | null;
  work_email: { status: CompanyStepStatus } | null;
  verification_status: Verification['status'];
}

/* ---------- Matching (Discover → request → match) ---------- */

/** One check of the fit score: got of max points. */
export interface FitPart {
  key: string;
  label: string;
  got: number;
  max: number;
}
export interface Fit {
  score: number;
  parts: FitPart[];
}

/** A job card (what a job seeker swipes on). recruiter = the poster, only after a match. */
export interface MatchJobCard {
  card_id: string;
  kind: 'job';
  job: Omit<ApiJob, 'salary_min' | 'salary_max'> & { salary_min: number | null; salary_max: number | null };
  company_verified: boolean;
  fit: Fit;
  recruiter: { full_name: string; email: string; phone: string } | null;
}

export interface MatchEntry {
  verified: boolean;
}

/** A job seeker card for one of the recruiter's jobs. Name, contact and personal details only after a match. */
export interface MatchCandidateCard {
  card_id: string;
  kind: 'candidate';
  candidate_id: number;
  /** null (with fit null) = a recruiter with no open job is browsing: no job to match against or request for. */
  job: { id: number; title: string; company_name: string } | null;
  fit: Fit | null;
  person: {
    headline: string | null;
    city: string | null;
    about: string | null;
    candidate_type: CandidateType | null;
    verified: boolean;
    skills: string[];
    experience: Array<ProfileExperience & MatchEntry>;
    education: Array<ProfileEducation & MatchEntry>;
    certifications: Array<ProfileCertification & MatchEntry>;
    projects: ProfileProject[];
    strengths: string | null;
    growth_areas: string | null;
    experience_months: number | null;
    full_name?: string;
    email?: string;
    phone?: string;
    disability?: string | null;
    date_of_birth?: string | null;
    gender?: Profile['gender'];
  };
}

export type MatchCard = MatchJobCard | MatchCandidateCard;

export interface MatchRequest {
  id: number;
  /** request = a swipe; application = the job seeker pressed Apply (recruiters' received box only, no expiry) */
  source?: 'request' | 'application';
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  created_at: string;
  expires_at: string | null;
  days_left: number | null;
  card: MatchCard;
}

export interface Match {
  id: number;
  matched_at: string;
  card: MatchCard;
}

/** A job seeker's Credits this week (GET /matching/credits; also on the deck and swipe answers). */
export interface Credits {
  plan: 'free';
  weekly: number;
  used: number;
  left: number;
  /** next Monday 00:00 India time */
  resets_at: string;
}

export interface MyJob extends ApiJob {
  pending_requests: number;
}

/* ---------- Chat (one thread per match) ---------- */

export interface ChatMessage {
  id: number;
  kind: 'text' | 'file' | 'resume';
  text: string | null;
  file: { name: string; type: 'pdf' | 'jpg' | 'png' | 'doc' | 'docx'; size: number } | null;
  mine: boolean;
  created_at: string;
}

export interface ChatSummary {
  /** The chat's id: the oldest match of this job seeker + recruiter (any of their match ids works in the URLs). */
  match_id: number;
  /** The same id as that match's card (job-<id> / c<user>-j<job>). */
  card_id: string;
  /** Every job this job seeker + recruiter matched for, oldest first: one chat for all of them. */
  jobs: { match_id: number; job_id: number; title: string | null; card_id: string }[];
  status: 'active' | 'closed';
  unread: number;
  last_message: { id: number; kind: ChatMessage['kind']; preview: string; mine: boolean; created_at: string } | null;
  updated_at: string;
}

export interface ChatPage {
  match_id: number;
  status: 'active' | 'closed';
  messages: ChatMessage[];
  has_more: boolean;
  /** The other side has read your messages up to this id. */
  seen_up_to: number;
}
