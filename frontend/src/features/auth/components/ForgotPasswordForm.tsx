'use client';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { Role } from '@/types/api';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Field } from '@/components/ui/Field';
import { toast } from '@/store/ui-store';
import { navigate } from '@/lib/navigation';
import { authService } from '@/services/auth.service';
import { errMsg } from '@/services/api-client';
import { emailError } from '@/features/onboarding/lib/validators';
import { usePageRole } from '../hooks';
import { cleanEmail } from './EmailOtpField';
import { DemoCode } from './DemoCode';
import { useResendWait } from './PhoneOtpField';

/**
 * "Forgot password?": 1) the email gets a 6 digit code (/auth/forgot-password),
 * 2) the code and a new password reset it (/auth/reset-password). Every device is logged out; then log in again.
 */
export function ForgotPasswordForm({ roleParam }: { roleParam: Role | null }) {
  const role = usePageRole(roleParam);
  const as = role === 'employer' ? 'recruiter' : 'candidate';
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState({ a: '', b: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [demoCode, setDemoCode] = useState<string>();
  const [wait, setWait] = useResendWait();

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    setErr('');
    const m = emailError(email);
    if (m) return setErr(m);
    setBusy(true);
    const j = await authService.forgotPassword(cleanEmail(email));
    setBusy(false);
    if (j.code !== 1) {
      if (j.data?.retry_after_seconds) setWait(j.data.retry_after_seconds);
      return setErr(errMsg(j));
    }
    setWait(j.data?.resend_after_seconds || 60);
    setSentTo(cleanEmail(email));
    setCode('');
    setDemoCode(j.data?.demo_code);
    if (j.data?.demo_code) return toast('Testing mode.', 'Use code ' + j.data.demo_code + '.');
    toast(j.message, 'Check your inbox (and spam).');
  };

  const reset = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!/^\d{6}$/.test(code)) return setErr('Enter the 6 digit code from the email.');
    if (pw.a.length < 8 || !/[A-Za-z]/.test(pw.a) || !/\d/.test(pw.a)) return setErr('The new password needs at least 8 characters, with a letter and a number.');
    if (pw.a !== pw.b) return setErr('The two passwords are not the same.');
    setBusy(true);
    const j = await authService.resetPassword(sentTo, code, pw.a);
    setBusy(false);
    if (j.code !== 1) return setErr(errMsg(j));
    toast('Password changed.', 'Log in with your new password.');
    navigate(`${ROUTES.login}?as=${as}`);
  };

  return (
    <div className="hero">
      <div className="aura" />
      <form className="narrow" style={{ width: 'min(100%,480px)', textAlign: 'left' }} onSubmit={sentTo ? reset : send} noValidate>
        <Link href={`${ROUTES.login}?as=${as}`} className="link" style={{ color: 'var(--on-ink-2)', marginBottom: 24, display: 'inline-flex', alignItems: 'center' }}>
          <Icon name="back" size={18} /> Back to log in
        </Link>
        <h1 className="h-l">
          Reset your <em className="c">password</em>
        </h1>
        <p className="sub mt8" style={{ marginBottom: 24 }}>
          {sentTo ? (
            <>
              If an account uses <b>{sentTo}</b>, we sent it a 6 digit code. Enter it with your new password.
            </>
          ) : (
            'Enter the email you sign in with. We will send you a code to set a new password.'
          )}
        </p>
        <div className="panel">
          {!sentTo ? (
            <Field label="Email" type="email" placeholder="name@example.com" autoComplete="username" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} />
          ) : (
            <>
              <Field label="Code from the email" placeholder="6 digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
              <DemoCode code={demoCode} />
              <Field label="New password" type="password" autoComplete="new-password" placeholder="Choose a new password" value={pw.a} onChange={(e) => setPw((p) => ({ ...p, a: e.target.value }))} hint="At least 8 characters, with a letter and a number." />
              <Field label="Repeat new password" type="password" autoComplete="new-password" placeholder="Type it again" value={pw.b} onChange={(e) => setPw((p) => ({ ...p, b: e.target.value }))} />
              <div className="row" style={{ gap: 16 }}>
                <button type="button" className="link" disabled={wait > 0 || busy} onClick={() => void send()}>
                  {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
                </button>
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setSentTo('');
                    setErr('');
                  }}
                >
                  Use a different email
                </button>
              </div>
            </>
          )}
          {err && (
            <p role="alert" style={{ fontSize: 13, marginTop: 12, color: 'var(--red-soft)' }}>
              {err}
            </p>
          )}
        </div>
        <button type="submit" className="btn clay mt24" disabled={busy}>
          {busy ? 'Please wait…' : sentTo ? 'Set new password' : 'Send code'}
        </button>
      </form>
    </div>
  );
}
