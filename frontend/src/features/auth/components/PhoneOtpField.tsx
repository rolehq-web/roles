'use client';
import { useEffect, useState } from 'react';
import { countryFor, DEFAULT_COUNTRY, isCountryCode, mobileRule } from '@/constants/countries';
import { CountryCodePicker } from '@/components/ui/CountryCodePicker';
import type { ApiResponse, OtpData } from '@/types/api';
import { authService } from '@/services/auth.service';
import { errMsg } from '@/services/api-client';
import { toast } from '@/store/ui-store';
import { DemoCode } from './DemoCode';
import { PHONE_OTP } from '@/constants/features';
import { CodeInput } from './CodeInput';

export interface PhoneOtpValue {
  /** Country code, e.g. "+91". */
  cc: string;
  /** The picked country ("US" or "CA" for +1). */
  iso: string;
  mobile: string;
  otp: string;
  /** The full number the code was sent to (empty until a code is sent). */
  sentTo: string;
  /** Sign-up: the token from "Verify" (/auth/verify-otp) for sentTo; empty until verified. */
  token?: string;
}

export const emptyPhone = (): PhoneOtpValue => ({ cc: DEFAULT_COUNTRY.dial, iso: DEFAULT_COUNTRY.iso, mobile: '', otp: '', sentTo: '', token: '' });

/** What is wrong with the typed number ('' = fine): a country from the list and the right digits for it. */
export function phoneNumberError({ cc, mobile }: Pick<PhoneOtpValue, 'cc' | 'mobile'>): string {
  if (!isCountryCode(cc)) return 'Pick your country code from the list.';
  const rule = mobileRule(cc);
  return rule.test(mobile) ? '' : rule.error;
}

/** "98765 43210" for Indian numbers, as typed for the rest. */
const spaced = (cc: string, m: string) => (cc === '+91' ? m.replace(/(\d{5})(?=\d)/, '$1 ') : m);

/** Counts down the seconds until "Resend" opens again. */
export function useResendWait(): [number, (s: number) => void] {
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  return [wait, setWait];
}

/**
 * Phone (country picker + number), "Send code" and the SMS code box. While PHONE_OTP is off (withCode = false) only the
 * number: no code is sent or asked, and a wrong number is pointed out once the field is left.
 * The code box opens only after a code is sent; changing the number asks for a new code.
 * `send` sends the code (sign-up by default; the account screen passes its own).
 * `verifiable` (sign-up): a "Verify" button next to the code; once verified the number is locked until "Change".
 */
export function PhoneOtpField({
  value,
  onChange,
  send = (cc, m) => authService.sendOtp(cc, m),
  label = 'Phone',
  verifiable = false,
  withCode = PHONE_OTP,
}: {
  value: PhoneOtpValue;
  onChange: (v: PhoneOtpValue) => void;
  send?: (cc: string, mobile: string) => Promise<ApiResponse<OtpData & { retry_after_seconds?: number }>>;
  label?: string;
  verifiable?: boolean;
  withCode?: boolean;
}) {
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useResendWait();
  const [err, setErr] = useState('');
  const [demoCode, setDemoCode] = useState<string>();
  const { cc, iso, mobile, otp, sentTo } = value;
  const rule = mobileRule(cc);
  const sent = !!sentTo && sentTo === cc + mobile;
  const verified = withCode && verifiable && sent && !!value.token;
  // without a code: the number's own error, shown after the field is left
  const [touched, setTouched] = useState(false);
  const numberErr = !withCode && touched && mobile ? phoneNumberError(value) : '';
  const country = countryFor(cc, iso) || DEFAULT_COUNTRY;

  const sendCode = async () => {
    setErr('');
    if (!isCountryCode(cc)) return setErr('Pick your country code from the list.');
    if (!rule.test(mobile)) return setErr(rule.error);
    setSending(true);
    const j = await send(cc, mobile);
    setSending(false);
    if (j.code !== 1) {
      if (j.data?.retry_after_seconds) setWait(j.data.retry_after_seconds);
      setErr(errMsg(j));
      return;
    }
    setWait(j.data?.resend_after_seconds || 60);
    onChange({ ...value, sentTo: cc + mobile, otp: '', token: '' });
    setDemoCode(j.data?.demo_code);
    if (j.data?.demo_code) return toast('Testing mode.', 'Use code ' + j.data.demo_code + '.');
    toast('Code sent by SMS.', 'It is valid for ' + Math.round((j.data?.expires_in_seconds || 300) / 60) + ' minutes.');
  };

  return (
    <>
      <div className="fld">
        <label htmlFor="suPhone">{label}</label>
        <div className="row phrow" style={{ gap: 8 }}>
          <CountryCodePicker
            disabled={verified}
            value={country}
            onChange={(c) => {
              setErr('');
              onChange({ ...value, cc: c.dial, iso: c.iso, mobile: mobile.slice(0, mobileRule(c.dial).max) });
            }}
          />
          <input
            id="suPhone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder={cc === '+91' ? '98765 43210' : 'Mobile number'}
            maxLength={rule.max + 1}
            style={{ flex: 1, minWidth: 0 }}
            readOnly={verified}
            value={spaced(cc, mobile)}
            onBlur={() => setTouched(true)}
            onChange={(e) => {
              setErr('');
              onChange({ ...value, mobile: e.target.value.replace(/\D/g, '').slice(0, rule.max) });
            }}
          />
          {withCode && !verified && (
            <button type="button" className="mini" style={{ flexShrink: 0 }} onClick={sendCode} disabled={sending || wait > 0}>
              {sending ? 'Sending…' : wait > 0 ? `Resend in ${wait}s` : sent ? 'Resend code' : 'Send code'}
            </button>
          )}
        </div>
        {(err || numberErr) && (
          <p role="alert" style={{ fontSize: 12.5, marginTop: 6, color: 'var(--red-soft)' }}>
            {err || numberErr}
          </p>
        )}
        {sent && !err && !demoCode && !verified && (
          <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
            Code sent to {cc} {spaced(cc, mobile)}.
          </p>
        )}
        {sent && !err && !verified && <DemoCode code={demoCode} />}
      </div>
      {withCode && (
      <CodeInput
        id="suOtp"
        label="SMS code"
        sent={sent}
        otp={otp}
        onOtp={(o) => onChange({ ...value, otp: o })}
        verify={verifiable ? () => authService.verifyMobileOtp(cc, mobile, otp) : undefined}
        verified={verified}
        verifiedText={`Phone verified: ${cc} ${spaced(cc, mobile)}`}
        onVerified={(token) => onChange({ ...value, token })}
        onChangeTarget={() => onChange({ ...value, sentTo: '', otp: '', token: '' })}
      />
      )}
    </>
  );
}
