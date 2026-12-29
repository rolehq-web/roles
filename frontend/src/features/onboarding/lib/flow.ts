/* Maps the backend's verification status to the screens and step rows of the app. */
import { ROUTES } from '@/constants/routes';
import type { OnboardingStatus, Role, VerificationStep } from '@/types/api';

/** Step keys used by the screens (k) ↔ backend step keys, per role and type. */
export type StepKey =
  | 'inst' | 'w1' | 'w2' | 'w3' | 'f1' | 'f2' | 'f3' | 'i1' | 'i3'
  | 'co1' | 'co2' | 'fl1' | 'fl2' | 'fl3' | 'fl4';

const STEP2KEY: Record<Role, Record<string, string | Record<string, StepKey>>> = {
  candidate: {
    institution: 'inst',
    full_time: { identity: 'w2', employment: 'w1', resume_docs: 'w3' },
    freelancer: { identity: 'f3', client_attestation: 'f1', case_studies: 'f2' },
    intern: { identity: 'i1', resume: 'i3' },
  },
  employer: {
    registered_company: { company_registration: 'co1', identity: 'co2' },
    founder: { identity: 'fl1', company_registration: 'fl2', domain: 'fl3', work_email: 'fl4' },
  },
};

/** Which steps are done (submitted or verified), keyed by the screen's step key. */
export function doneSteps(st: OnboardingStatus | null, role: Role): Partial<Record<StepKey, boolean>> {
  const done: Partial<Record<StepKey, boolean>> = {};
  if (!st) return done;
  const map = STEP2KEY[st.role || role] || {};
  const type = (st.candidate_type || st.company_type || '') as string;
  (st.steps || []).forEach((s) => {
    const k = (s.key === 'institution' ? map.institution : (map[type] as Record<string, StepKey> | undefined)?.[s.key]) as StepKey | undefined;
    if (k && (s.status === 'submitted' || s.status === 'verified')) done[k] = true;
  });
  return done;
}

/** The backend step behind a screen's step key: its status, files and whether it can still be replaced. */
export function stepOf(st: OnboardingStatus | null, k: StepKey): VerificationStep | undefined {
  if (!st) return undefined;
  const map = STEP2KEY[st.role] || {};
  const type = (st.candidate_type || st.company_type || '') as string;
  return (st.steps || []).find((s) => (s.key === 'institution' ? map.institution : (map[type] as Record<string, StepKey> | undefined)?.[s.key]) === k);
}

/** The page for a status's `next_step`. */
export function routeFor(st: Partial<OnboardingStatus> | null | undefined): string {
  const n = st?.next_step;
  if (n === 'institution_verification') return ROUTES.institution;
  if (n === 'candidate_type') return ROUTES.candidateType;
  if (n === 'candidate_verification')
    return ({ full_time: ROUTES.fullTime, freelancer: ROUTES.freelancer, intern: ROUTES.intern } as Record<string, string>)[st?.candidate_type || ''] || ROUTES.candidateType;
  if (n === 'company_type') return ROUTES.companyType;
  if (n === 'company_verification')
    return ({ registered_company: ROUTES.registeredCompany, founder: ROUTES.founder } as Record<string, string>)[st?.company_type || ''] || ROUTES.companyType;
  if (n === 'build_profile') return ROUTES.profileChoice;
  return ROUTES.discover; // limited_access, active
}

const CANDIDATE_TYPE_PAGE: Record<string, string> = { full_time: ROUTES.fullTime, freelancer: ROUTES.freelancer, intern: ROUTES.intern };
const COMPANY_TYPE_PAGE: Record<string, string> = { registered_company: ROUTES.registeredCompany, founder: ROUTES.founder };
const PROFILE_PAGES = [ROUTES.profileChoice, ROUTES.profileAuto, ROUTES.profileManual];

/**
 * Verification pages the user may open now: the step they are on and the ones before it
 * (to go back and change something). Pages ahead of their step, or of the other role, are not allowed.
 * Users who finished verifying may open only the profile pages (job seekers) or, for founders
 * in limited access, the founder page to keep verifying.
 */
export function allowedOnboardingPages(st: OnboardingStatus): string[] {
  const n = st.next_step;
  if (st.role === 'candidate') {
    if (n === 'institution_verification') return [ROUTES.institution];
    if (n === 'candidate_type') return [ROUTES.institution, ROUTES.candidateType];
    if (n === 'candidate_verification') return [ROUTES.institution, ROUTES.candidateType, CANDIDATE_TYPE_PAGE[st.candidate_type || ''], ROUTES.identityReturn].filter(Boolean);
    // after Submit: the profile pages, and the type's steps page to see the documents and replace the resume
    if (n === 'build_profile') return [...PROFILE_PAGES, CANDIDATE_TYPE_PAGE[st.candidate_type || '']].filter(Boolean);
    return [];
  }
  if (n === 'company_type') return [ROUTES.companyType];
  if (n === 'company_verification') return [ROUTES.companyType, COMPANY_TYPE_PAGE[st.company_type || ''], ROUTES.identityReturn].filter(Boolean);
  if (n === 'limited_access') return [ROUTES.founder];
  return [];
}

/** Where to send a user who opened a verification page they should not be on (null = stay). */
export function onboardingRedirect(st: OnboardingStatus | null, path: string): string | null {
  if (!st) return null;
  return allowedOnboardingPages(st).indexOf(path) >= 0 ? null : routeFor(st);
}

/** Backend upload step for each document step key. */
export const DOC_STEP = {
  inst: 'institution',
  w1: 'employment',
  w3: 'resume_docs',
  i3: 'resume',
  f2: 'case_studies',
  co1: 'company_registration',
  fl2: 'company_registration',
} as const;

/** Identity (DigiLocker) step keys. */
export const IDENTITY_KEYS: StepKey[] = ['w2', 'f3', 'i1', 'co2', 'fl1'];

export const FOUNDER_KEYS: StepKey[] = ['fl1', 'fl2', 'fl3', 'fl4'];
