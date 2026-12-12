'use client';
import { useState, type ReactNode } from 'react';
import type { ApiResponse, OtpData } from '@/types/api';
import { authService } from '@/services/auth.service';
import { errMsg } from '@/services/api-client';
import { toast } from '@/store/ui-store';
import { emailError } from '@/features/onboarding/lib/validators';
import { DemoCode } from './DemoCode';
import { useResendWait } from './PhoneOtpField';
import { CodeInput } from './CodeInput';

export interface EmailOtpValue {
  email: string;
  otp: string;
  /** The email the code was sent to, lower-case (empty until a code is sent). */
  sentTo: string;
  /** Sign-up: the token from "Verify" (/auth/verify-otp) for sentTo; empty until verified. */
  token?: string;
}

export const emptyEmail = (): EmailOtpValue => ({ email: '', otp: '', sentTo: '', token: '' });

/** The email as the server saves it. */
export const cleanEmail = (e: string) => e.trim().toLowerCase();

/**
 * Email, "Send code" and the email code box (sign-up by default; the account screen passes its own `send`).
 * Changing the email after the code was sent asks for a new code.
 * `verifiable` (sign-up): a "Verify" button next to the code; once verified the email is locked until "Change".
 */
export function EmailOtpField({
  value,
  onChange,
  label = 'Email',
  placeholder = 'name@example.com',
  hint,
  send = (email) => authService.sendEmailOtp(email),
  verifiable = false,
}: {
  value: EmailOtpValue;
  onChange: (v: EmailOtpValue) => void;
  label?: string;
  placeholder?: string;
  hint?: ReactNode;
  send?: (email: string) => Promise<ApiResponse<OtpData & { retry_after_seconds?: number }>>;
  verifiable?: boolean;
}) {
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useResendWait();
  const [err, setErr] = useState('');
  const [demoCode, setDemoCode] = useState<string>();
  const sent = !!value.sentTo && value.sentTo === cleanEmail(value.email);
  const verified = verifiable && sent && !!value.token;

  const sendCode = async () => {
    setErr('');
    const m = emailError(value.email);
    if (m) return setErr(m);
    const email = cleanEmail(value.email);
    setSending(true);
    const j = await send(email);
    setSending(false);
    if (j.code !== 1) {
      if (j.data?.retry_after_seconds) setWait(j.data.retry_after_seconds);
      setErr(errMsg(j));
      return;
    }
    setWait(j.data?.resend_after_seconds || 60);
    onChange({ ...value, sentTo: email, otp: '', token: '' });
    setDemoCode(j.data?.demo_code);
    if (j.data?.demo_code) return toast('Testing mode.', 'Use code ' + j.data.demo_code + '.');
    toast('Code sent by email.', 'Check your inbox (and spam). It is valid for ' + Math.round((j.data?.expires_in_seconds || 300) / 60) + ' minutes.');
  };

  return (
    <>
      <div className="fld">
        <label htmlFor="suEmail">{label}</label>
        <div className="row" style={{ gap: 8 }}>
          <input
            id="suEmail"
            type="email"
            placeholder={placeholder}
            autoComplete="email"
            spellCheck={false}
            style={{ flex: 1, minWidth: 0 }}
            readOnly={verified}
            value={value.email}
            onChange={(e) => {
              setErr('');
              onChange({ ...value, email: e.target.value });
            }}
          />
          {!verified && (
            <button type="button" className="mini" style={{ flexShrink: 0 }} onClick={sendCode} disabled={sending || wait > 0}>
              {sending ? 'Sending…' : wait > 0 ? `Resend in ${wait}s` : sent ? 'Resend code' : 'Send code'}
            </button>
          )}
        </div>
        {err && (
          <p role="alert" style={{ fontSize: 12.5, marginTop: 6, color: 'var(--red-soft)' }}>
            {err}
          </p>
        )}
        {sent && !err && !demoCode && !verified && (
          <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
            Code sent to {value.sentTo}.
          </p>
        )}
        {sent && !err && !verified && <DemoCode code={demoCode} />}
        {hint && !err && !sent && (
          <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
            {hint}
          </p>
        )}
      </div>
      <CodeInput
        id="suEmailOtp"
        label="Email code"
        sent={sent}
        otp={value.otp}
        onOtp={(otp) => onChange({ ...value, otp })}
        verify={verifiable ? () => authService.verifyEmailOtp(value.sentTo, value.otp) : undefined}
        verified={verified}
        verifiedText={'Email verified: ' + value.sentTo}
        onVerified={(token) => onChange({ ...value, token })}
        onChangeTarget={() => onChange({ ...value, sentTo: '', otp: '', token: '' })}
      />
    </>
  );
}
