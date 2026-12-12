import { api } from './api-client';
import type { AccountSettings, CompanyInfo, OtpData, User } from '@/types/api';

type CodeSent = OtpData & { retry_after_seconds?: number };

/** The logged-in user's account: settings, ghost mode, change email / phone (code + current password), delete. */
export const accountService = {
  settings: () => api<AccountSettings>('GET', '/account/settings'),
  /** Recruiters: their company (name, industry, team size from their newest job; registration and domain from verification). */
  company: () => api<{ company: CompanyInfo }>('GET', '/account/company'),
  setGhostMode: (on: boolean) => api<{ ghost_mode: boolean }>('PUT', '/account/ghost-mode', { on }),
  /** Recruiters: their Credits (worked out on the server from replies and outcomes) and warning level. */
  standing: () =>
    api<{ credits?: { total: number; breakdown: Record<string, number> }; warning: { level: number; zeros?: number } }>('GET', '/account/standing'),
  sendEmailCode: (email: string) => api<CodeSent>('POST', '/account/email/send-code', { email }),
  verifyEmail: (email: string, otp: string, password: string) => api<{ user: User }>('POST', '/account/email/verify', { email, otp, password }),
  sendPhoneCode: (country_code: string, mobile_number: string) => api<CodeSent>('POST', '/account/phone/send-code', { country_code, mobile_number }),
  /** otp: the SMS code, only while PHONE_OTP is on (off: the new number and the password are enough). */
  verifyPhone: (country_code: string, mobile_number: string, otp: string | undefined, password: string) =>
    api<{ user: User }>('POST', '/account/phone/verify', otp ? { country_code, mobile_number, otp, password } : { country_code, mobile_number, password }),
  deleteAccount: (password: string) => api('DELETE', '/account', { password }),
};
