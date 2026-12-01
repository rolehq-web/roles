import { api } from './api-client';
import type { AuthData, OtpData, Role } from '@/types/api';

export interface SignupBody {
  role: Role;
  full_name: string;
  email: string;
  password: string;
  country_code: string;
  mobile_number: string;
  otp: string;
  is_adult: true;
  accept_terms: true;
  accept_reference_check?: true;
  device_uid: string;
  device_type: 'web';
}

export const authService = {
  login: (email: string, password: string, device_uid: string) =>
    api<AuthData & { retry_after_minutes?: number; verification_failed?: boolean; reason?: string | null }>('POST', '/auth/login', { email, password, device_uid, device_type: 'web' }),

  sendOtp: (country_code: string, mobile_number: string) =>
    api<OtpData & { retry_after_seconds?: number }>('POST', '/auth/send-otp', { country_code, mobile_number, purpose: 'signup' }),

  signup: (body: SignupBody) => api<AuthData>('POST', '/auth/signup', body),
};
