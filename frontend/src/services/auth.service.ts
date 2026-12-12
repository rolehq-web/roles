import { api } from './api-client';
import type { AuthData, OtpData, Role } from '@/types/api';

export interface SignupBody {
  role: Role;
  full_name: string;
  email: string;
  /** From /auth/verify-otp with this email (its emailed code) */
  email_token: string;
  password: string;
  country_code: string;
  mobile_number: string;
  /** From /auth/verify-otp with this number (its SMS code). Only while PHONE_OTP is on */
  mobile_token?: string;
  is_adult: true;
  accept_terms: true;
  accept_reference_check?: true;
  device_uid: string;
  device_type: 'web';
}

type CodeSent = OtpData & { retry_after_seconds?: number };

/** /auth/verify-otp: the code was right. /auth/signup needs the email's and the number's token. */
export interface VerifiedOtp {
  type: 'email' | 'mobile';
  verified_token: string;
  expires_in_seconds: number;
}

export const authService = {
  login: (email: string, password: string, device_uid: string) =>
    api<AuthData & { retry_after_minutes?: number; verification_failed?: boolean; reason?: string | null }>('POST', '/auth/login', { email, password, device_uid, device_type: 'web' }),

  /** Sign-up SMS code. */
  sendOtp: (country_code: string, mobile_number: string) => api<CodeSent>('POST', '/auth/send-otp', { country_code, mobile_number, purpose: 'signup' }),

  /** Sign-up email code. */
  sendEmailOtp: (email: string) => api<CodeSent>('POST', '/auth/send-email-otp', { email }),

  /** "Verify" next to the email code. */
  verifyEmailOtp: (email: string, otp: string) => api<VerifiedOtp>('POST', '/auth/verify-otp', { email, otp }),

  /** "Verify" next to the SMS code. */
  verifyMobileOtp: (country_code: string, mobile_number: string, otp: string) => api<VerifiedOtp>('POST', '/auth/verify-otp', { country_code, mobile_number, otp }),

  /** data.field = 'email' or 'mobile' when that one is not verified (its token is missing, wrong or expired). */
  signup: (body: SignupBody) => api<AuthData & { field?: 'email' | 'mobile' }>('POST', '/auth/signup', body),

  /** Same answer whether or not an account uses the email. */
  forgotPassword: (email: string) => api<CodeSent>('POST', '/auth/forgot-password', { email }),

  resetPassword: (email: string, otp: string, password: string) => api('POST', '/auth/reset-password', { email, otp, password }),
};
