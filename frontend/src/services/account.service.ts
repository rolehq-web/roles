import { api } from './api-client';
import type { OtpData, User } from '@/types/api';

type CodeSent = OtpData & { retry_after_seconds?: number };

/** The logged-in user's account: change email / phone (code + current password), delete. */
export const accountService = {
  sendEmailCode: (email: string) => api<CodeSent>('POST', '/account/email/send-code', { email }),
  verifyEmail: (email: string, otp: string, password: string) => api<{ user: User }>('POST', '/account/email/verify', { email, otp, password }),
  sendPhoneCode: (country_code: string, mobile_number: string) => api<CodeSent>('POST', '/account/phone/send-code', { country_code, mobile_number }),
  verifyPhone: (country_code: string, mobile_number: string, otp: string, password: string) =>
    api<{ user: User }>('POST', '/account/phone/verify', { country_code, mobile_number, otp, password }),
  deleteAccount: (password: string) => api('DELETE', '/account', { password }),
};
