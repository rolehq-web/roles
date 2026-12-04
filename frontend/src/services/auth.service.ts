import { api } from './api-client';
import type { AuthData, OtpData, Role } from '@/types/api';

export interface SignupBody {
  role: Role;
  full_name: string;
  email: string;
  /** The code from /auth/send-email-otp */
  email_otp: string;
  password: string;
  country_code: string;
  mobile_number: string;
  /** The SMS code from /auth/send-otp */
  otp: string;
  is_adult: true;
  accept_terms: true;
  accept_reference_check?: true;
  device_uid: string;
  device_type: 'web';
}

type CodeSent = OtpData & { retry_after_seconds?: number };

export const authService = {
  login: (email: string, password: string, device_uid: string) =>
    api<AuthData & { retry_after_minutes?: number; verification_failed?: boolean; reason?: string | null }>('POST', '/auth/login', { email, password, device_uid, device_type: 'web' }),

  /** Sign-up SMS code. */
  sendOtp: (country_code: string, mobile_number: string) => api<CodeSent>('POST', '/auth/send-otp', { country_code, mobile_number, purpose: 'signup' }),

  /** Sign-up email code. */
  sendEmailOtp: (email: string) => api<CodeSent>('POST', '/auth/send-email-otp', { email }),

  /** data.field = 'otp' or 'email_otp' when one of the codes is wrong. */
  signup: (body: SignupBody) => api<AuthData & { field?: 'otp' | 'email_otp' }>('POST', '/auth/signup', body),

  /** Same answer whether or not an account uses the email. */
  forgotPassword: (email: string) => api<CodeSent>('POST', '/auth/forgot-password', { email }),

  resetPassword: (email: string, otp: string, password: string) => api('POST', '/auth/reset-password', { email, otp, password }),
};
