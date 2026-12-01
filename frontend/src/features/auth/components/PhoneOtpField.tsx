'use client';
import { useEffect, useState } from 'react';
import { isCountryCode, mobileRule } from '@/constants/countries';
import { authService } from '@/services/auth.service';
import { errMsg } from '@/services/api-client';
import { toast } from '@/store/ui-store';

export interface PhoneOtpValue {
  /** Country code as typed, e.g. "+91". */
  cc: string;
  mobile: string;
  otp: string;
  /** The full number the code was sent to (empty until a code is sent). */
  sentTo: string;
}

/** "98765 43210" for display. */
const spaced = (m: string) => m.replace(/(\d{5})(?=\d)/, '$1 ');

/** Keeps a "+" in front and digits only: "91" → "+91". */
const cleanCode = (v: string) => '+' + v.replace(/\D/g, '').slice(0, 4);

/**
 * Phone (country code + number), "Send code" (calls /auth/send-otp) and the SMS code box.
 * The code box opens only after a code is sent; changing the number asks for a new code.
 * The code itself is checked by /auth/signup when the account is created.
 */
export function PhoneOtpField({ value, onChange }: { value: PhoneOtpValue; onChange: (v: PhoneOtpValue) => void }) {
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useState(0);
  const [err, setErr] = useState('');
  const { cc, mobile, otp, sentTo } = value;
  const rule = mobileRule(cc);
  const sent = !!sentTo && sentTo === cc + mobile;

  // resend countdown
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async () => {
    setErr('');
    if (!isCountryCode(cc)) return setErr('Enter a country code, for example +91.');
    if (!rule.test(mobile)) return setErr(rule.error);
    setSending(true);
    const j = await authService.sendOtp(cc, mobile);
    setSending(false);
    if (j.code !== 1) {
      if (j.data?.retry_after_seconds) setWait(j.data.retry_after_seconds);
      setErr(errMsg(j));
      return;
    }
    setWait(j.data?.resend_after_seconds || 60);
    onChange({ ...value, sentTo: cc + mobile, otp: '' });
    toast('Code sent by SMS.', 'It is valid for ' + Math.round((j.data?.expires_in_seconds || 300) / 60) + ' minutes.');
  };

  return (
    <>
      <div className="fld">
        <label htmlFor="suPhone">Phone</label>
        <div className="row" style={{ gap: 8 }}>
          <input
            className="phcc"
            aria-label="Country code"
            inputMode="tel"
            autoComplete="tel-country-code"
            placeholder="+91"
            maxLength={5}
            value={cc}
            onChange={(e) => {
              setErr('');
              const next = cleanCode(e.target.value);
              onChange({ ...value, cc: next, mobile: mobile.slice(0, mobileRule(next).max) });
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
            value={cc === '+91' ? spaced(mobile) : mobile}
            onChange={(e) => {
              setErr('');
              onChange({ ...value, mobile: e.target.value.replace(/\D/g, '').slice(0, rule.max) });
            }}
          />
          <button type="button" className="mini" style={{ flexShrink: 0 }} onClick={send} disabled={sending || wait > 0}>
            {sending ? 'Sending…' : wait > 0 ? `Resend in ${wait}s` : sent ? 'Resend code' : 'Send code'}
          </button>
        </div>
        {err && (
          <p role="alert" style={{ fontSize: 12.5, marginTop: 6, color: 'var(--red-soft)' }}>
            {err}
          </p>
        )}
        {sent && !err && (
          <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
            Code sent to {cc} {cc === '+91' ? spaced(mobile) : mobile}.
          </p>
        )}
      </div>
      <div className="fld">
        <label htmlFor="suOtp">SMS code</label>
        <input
          id="suOtp"
          placeholder={sent ? '6 digit code' : 'Send the code first'}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          disabled={!sent}
          value={otp}
          onChange={(e) => onChange({ ...value, otp: e.target.value.replace(/\D/g, '') })}
        />
      </div>
    </>
  );
}
