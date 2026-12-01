import { api } from './api-client';
import type { CandidateType, CompanyType, OnboardingStatus, OtpData } from '@/types/api';

/** Upload steps of POST /onboarding/documents/:step */
export type DocStep = 'institution' | 'employment' | 'resume_docs' | 'case_studies' | 'resume' | 'company_registration';

export const onboardingService = {
  status: () => api<OnboardingStatus>('GET', '/onboarding/status'),
  candidateType: (candidate_type: CandidateType) => api<OnboardingStatus>('POST', '/onboarding/candidate-type', { candidate_type }),
  companyType: (company_type: CompanyType) => api<OnboardingStatus>('POST', '/onboarding/company-type', { company_type }),
  documents: (step: DocStep, fd: FormData) =>
    api<OnboardingStatus & { allowed_types?: string[] }>('POST', `/onboarding/documents/${step}`, fd),
  identity: () => api<OnboardingStatus>('POST', '/onboarding/identity', { accept_face_match: true }),
  clientAttestation: (client_name: string, client_email: string) =>
    api<OnboardingStatus>('POST', '/onboarding/client-attestation', { client_name, client_email }),
  domain: (domain: string) => api<OnboardingStatus>('POST', '/onboarding/domain', { domain }),
  workEmailSendCode: (work_email: string) => api<OtpData>('POST', '/onboarding/work-email/send-code', { work_email }),
  workEmailVerify: (work_email: string, otp: string) => api<OnboardingStatus>('POST', '/onboarding/work-email/verify', { work_email, otp }),
  enterApp: () => api<OnboardingStatus>('POST', '/onboarding/enter-app'),
  submit: () => api<OnboardingStatus & { missing_steps?: string[] }>('POST', '/onboarding/submit'),
};
