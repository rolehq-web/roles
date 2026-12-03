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
  description: string | null;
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
}

export interface ProfileEducation extends EntryBadge {
  degree: string | null;
  field: string | null;
  institution: string | null;
  start_year: number | null;
  /** The year it was completed (or is expected). */
  year: number | null;
}

export interface ProfileCertification extends EntryBadge {
  name: string | null;
  issuer: string | null;
  year: number | null;
}

export interface ProfileProject {
  title: string | null;
  description: string | null;
  /** http(s) only. */
  link: string | null;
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
  /** From DigiLocker (not connected yet): read-only, null until then. */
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
  profile: Profile | null;
}

/** GET /jobs/guest/facets */
export interface JobFacets {
  total: number;
  /** First part of each listed job's location ("Mumbai"), sorted. */
  locations: string[];
  companies: Array<{ name: string; jobs: number; job_types: ApiJob['job_type'][]; cities: string[] }>;
}
