import { api, upload } from './api-client';
import type { CandidateType, CompanyType, OnboardingStatus, OtpData } from '@/types/api';

/** What the client's answer page shows. status: submitted (waiting) / verified (yes) / rejected (no). */
export interface AttestationView {
  freelancer: string;
  client_name: string;
  status: 'submitted' | 'verified' | 'rejected';
  answered: boolean;
}

export type IdentityStart = { url: string; session: string; expires_in_seconds: number } | { url: null; status: OnboardingStatus };

/** Upload steps of POST /onboarding/documents/:step */
export type DocStep = 'institution' | 'employment' | 'resume_docs' | 'case_studies' | 'resume' | 'company_registration';

export const onboardingService = {
  status: () => api<OnboardingStatus>('GET', '/onboarding/status'),
  candidateType: (candidate_type: CandidateType) => api<OnboardingStatus>('POST', '/onboarding/candidate-type', { candidate_type }),
  companyType: (company_type: CompanyType) => api<OnboardingStatus>('POST', '/onboarding/company-type', { company_type }),
  /** onProgress: 0–100 while the files go up (then the server checks and saves them). */
  documents: (step: DocStep, fd: FormData, onProgress?: (percent: number) => void) =>
    upload<OnboardingStatus & { allowed_types?: string[] }>(`/onboarding/documents/${step}`, fd, onProgress),
  /** Aadhaar through DigiLocker: the link to open. url null = verified already (or no provider in development). */
  identityStart: () => api<IdentityStart>('POST', '/onboarding/identity/start'),
  /** Back from DigiLocker, with the session identityStart answered: did they share their Aadhaar? */
  identityComplete: (session: string) => api<OnboardingStatus>('POST', '/onboarding/identity/complete', { session }),
  clientAttestation: (client_name: string, client_email: string) =>
    api<OnboardingStatus>('POST', '/onboarding/client-attestation', { client_name, client_email }),
  /** The freelancer's client (no login), from the emailed link: who named them, and whether they answered. */
  attestation: (token: string) => api<AttestationView>('GET', '/onboarding/client-attestation/answer?token=' + encodeURIComponent(token)),
  answerAttestation: (token: string, answer: 'yes' | 'no') =>
    api<AttestationView>('POST', '/onboarding/client-attestation/answer', { token, answer }),
  domain: (domain: string) => api<OnboardingStatus>('POST', '/onboarding/domain', { domain }),
  workEmailSendCode: (work_email: string) => api<OtpData>('POST', '/onboarding/work-email/send-code', { work_email }),
  workEmailVerify: (work_email: string, otp: string) => api<OnboardingStatus>('POST', '/onboarding/work-email/verify', { work_email, otp }),
  enterApp: () => api<OnboardingStatus>('POST', '/onboarding/enter-app'),
  submit: () => api<OnboardingStatus & { missing_steps?: string[] }>('POST', '/onboarding/submit'),
};
