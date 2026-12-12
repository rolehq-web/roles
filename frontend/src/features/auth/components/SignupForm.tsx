'use client';
import Link from 'next/link';
import { useState, type FormEvent, type ReactNode } from 'react';
import type { Role } from '@/types/api';
import { ROUTES } from '@/constants/routes';
import { Field } from '@/components/ui/Field';
import { BackLink } from '@/components/ui/BackLink';
import { toast } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { authService } from '@/services/auth.service';
import { errMsg } from '@/services/api-client';
import { StepBar } from '@/features/onboarding/components/parts';
import { afterAuth } from '../actions';
import { usePageRole } from '../hooks';
import { emptyPhone, PhoneOtpField, phoneNumberError, type PhoneOtpValue } from './PhoneOtpField';
import { PHONE_OTP } from '@/constants/features';
import { cleanEmail, EmailOtpField, emptyEmail, type EmailOtpValue } from './EmailOtpField';

function Tick({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="cm-chk" style={{ alignItems: 'flex-start', margin: '6px 0 10px' }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ marginTop: 3 }} />
      <span>{children}</span>
    </label>
  );
}

/**
 * Create an account: 1) "Send code" next to Email emails a code (/auth/send-email-otp) and "Send code" next to
 * Phone sends an SMS code (/auth/send-otp), 2) "Verify" next to each code checks it (/auth/verify-otp) and keeps
 * the token it answers, 3) "Create account" opens only when both are verified and sends both tokens to
 * /auth/signup, which saves the user, the consents and this device's login in one go.
 * While PHONE_OTP is off the phone has no code: a valid number is enough, and no mobile_token is sent.
 */
export function SignupForm({ roleParam }: { roleParam: Role | null }) {
  const role = usePageRole(roleParam);
  const emp = role === 'employer';
  const [f, setF] = useState({ name: '', password: '' });
  const [mail, setMail] = useState<EmailOtpValue>(emptyEmail);
  const [phone, setPhone] = useState<PhoneOtpValue>(emptyPhone);
  const [ticks, setTicks] = useState({ adult: false, terms: false, refs: false });
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const allTicked = ticks.adult && ticks.terms && (emp || ticks.refs);
  const phoneVerified = PHONE_OTP ? !!phone.token && phone.sentTo === phone.cc + phone.mobile : !phoneNumberError(phone);
  const emailVerified = !!mail.token && mail.sentTo === cleanEmail(mail.email);
  const ready = allTicked && phoneVerified && emailVerified && !!f.name.trim() && !!f.password;
  // what is still missing, under the button
  const phoneMissing = PHONE_OTP ? 'Verify your phone to continue.' : 'Enter your phone number to continue.';
  const missing = !emailVerified && !phoneVerified
    ? (PHONE_OTP ? 'Verify your email and phone to continue.' : 'Verify your email and enter your phone number to continue.')
    : !emailVerified ? 'Verify your email to continue.' : !phoneVerified ? phoneMissing : '';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !mail.email.trim() || !f.password) {
      toast('Fill in your name, email and password.');
      return;
    }
    if (!emailVerified) {
      toast('Verify your email first.', 'Send the code, enter it and press Verify.');
      return;
    }
    if (!phoneVerified) {
      if (PHONE_OTP) toast('Verify your phone first.', 'Send the SMS code, enter it and press Verify.');
      else toast(phoneNumberError(phone));
      return;
    }
    setBusy(true);
    const j = await authService.signup({
      role: emp ? 'employer' : 'candidate',
      full_name: f.name.trim(),
      email: cleanEmail(mail.email),
      email_token: mail.token!,
      password: f.password,
      country_code: phone.cc,
      mobile_number: phone.mobile,
      ...(PHONE_OTP ? { mobile_token: phone.token! } : {}),
      is_adult: true,
      accept_terms: true,
      ...(emp ? {} : { accept_reference_check: true as const }),
      device_uid: useSession.getState().getDeviceUid(),
      device_type: 'web',
    });
    setBusy(false);
    if (j.code !== 1 || !j.data) {
      // that one's verification ran out (or the code was used): send a new code and verify again
      if (j.data?.field === 'email') setMail((m) => ({ ...m, sentTo: '', otp: '', token: '' }));
      if (j.data?.field === 'mobile') setPhone((p) => ({ ...p, sentTo: '', otp: '', token: '' }));
      const which = j.data?.field === 'email' ? 'Send a new code to your email.' : j.data?.field === 'mobile' ? 'Send a new SMS code.' : '';
      toast(errMsg(j), which);
      return;
    }
    await afterAuth(j.data, ['Account created.', 'Next: verification.']);
  };

  return (
    <div className="hero suhero">
      <div className="aura" />
      <div className="suwrap">
        <form className="narrow" onSubmit={submit} noValidate>
          <BackLink href={ROUTES.home} />
          <StepBar n={1} of={4} />
          <div className="eyebrow">{emp ? 'Recruiter' : 'Job seeker'}</div>
          <h1 className="h-l">
            Create your <em className="c">account</em>
          </h1>
          {!emp && (
            <p className="sub mt8" style={{ marginBottom: 24 }}>
              Then: institution verification (ID card, bonafide letter, or graduation certificate)
            </p>
          )}
          <div className={emp ? 'panel mt24' : 'panel'}>
            <Field label="Name" placeholder="Your full name" autoComplete="name" value={f.name} onChange={set('name')} />
            {emp ? (
              <EmailOtpField
                verifiable
                value={mail}
                onChange={setMail}
                label="Company email"
                placeholder="name@yourcompany.com"
                hint={<span style={{ color: 'var(--on-ink-3)' }}>Founder, or no work email yet? Use your regular email.</span>}
              />
            ) : (
              <EmailOtpField verifiable value={mail} onChange={setMail} label="Personal email" placeholder="name@example.com" />
            )}
            <Field label="Password" type="password" placeholder="Choose a password" autoComplete="new-password" value={f.password} onChange={set('password')} hint="At least 8 characters, with a letter and a number." />
            <PhoneOtpField verifiable value={phone} onChange={setPhone} />
            <Tick checked={ticks.adult} onChange={(v) => setTicks((t) => ({ ...t, adult: v }))}>
              I am 18 or older.
            </Tick>
            <Tick checked={ticks.terms} onChange={(v) => setTicks((t) => ({ ...t, terms: v }))}>
              I agree to the{' '}
              <button type="button" className="link" style={{ color: 'var(--clay-light)' }} onClick={() => toast('The full Terms open here.')}>
                Terms
              </button>{' '}
              and the{' '}
              <button type="button" className="link" style={{ color: 'var(--clay-light)' }} onClick={() => toast('The full Privacy Policy opens here.')}>
                Privacy Policy
              </button>
              .
            </Tick>
            {!emp && (
              <Tick checked={ticks.refs} onChange={(v) => setTicks((t) => ({ ...t, refs: v }))}>
                rôle. may contact my former employers or managers to check my claims. It does this only when it absolutely must.
              </Tick>
            )}
          </div>
          <div className="row mt24">
            <button type="submit" className="btn clay" disabled={!ready || busy}>
              {busy ? 'Creating your account…' : 'Create account'}
            </button>
            <Link className="link" style={{ color: 'var(--clay-light)' }} href={`${ROUTES.login}?as=${emp ? 'recruiter' : 'candidate'}`}>
              I already have an account
            </Link>
          </div>
          {missing && (
            <p className="muted" style={{ fontSize: 12.5, marginTop: 10, color: 'var(--on-ink-3)' }}>
              {missing}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
