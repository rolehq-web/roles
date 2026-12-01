/** Phone rules on the sign-up form. The user types the country code; the backend decides which codes it accepts. */
export const DEFAULT_COUNTRY_CODE = '+91';

/** "+91", "+1", "+971": a plus and 1 to 4 digits. */
export const isCountryCode = (cc: string) => /^\+\d{1,4}$/.test(cc);

/** Digits allowed in a mobile number for a country code, and the error to show. */
export function mobileRule(cc: string): { max: number; test: (m: string) => boolean; error: string } {
  if (cc === '+91') return { max: 10, test: (m) => /^[6-9]\d{9}$/.test(m), error: 'Enter a valid 10 digit mobile number starting with 6, 7, 8 or 9.' };
  return { max: 14, test: (m) => /^\d{6,14}$/.test(m), error: 'Enter a valid mobile number (6 to 14 digits).' };
}
