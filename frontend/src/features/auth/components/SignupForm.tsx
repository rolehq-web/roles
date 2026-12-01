'use client';
import Link from 'next/link';
import { useState, type FormEvent, type ReactNode } from 'react';
import type { Role } from '@/types/api';
import { ROUTES } from '@/constants/routes';
import { DEFAULT_COUNTRY_CODE } from '@/constants/countries';
import { Field } from '@/components/ui/Field';
import { BackLink } from '@/components/ui/BackLink';
import { toast } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { authService } from '@/services/auth.service';
import { errMsg } from '@/services/api-client';
import { StepBar } from '@/features/onboarding/components/parts';
import { afterAuth } from '../actions';
import { usePageRole } from '../hooks';
import { PhoneOtpField, type PhoneOtpValue } from './PhoneOtpField';

function Tick({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="cm-chk" style={{ alignItems: 'flex-start', margin: '6px 0 10px' }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ marginTop: 3 }} />
      <span>{children}</span>
    </label>
  );
}

/**
 * Create an account: 1) "Send code" sends an SMS code (/auth/send-otp),
 * 2) "Create account" sends everything with the code to /auth/signup, which checks the code
 * and saves the user, the consents and this device's login in one go.
 */
export function SignupForm({ roleParam }: { roleParam: Role | null }) {
  const role = usePageRole(roleParam);
  const emp = role === 'employer';
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [phone, setPhone] = useState<PhoneOtpValue>({ cc: DEFAULT_COUNTRY_CODE, mobile: '', otp: '', sentTo: '' });
  const [ticks, setTicks] = useState({ adult: false, terms: false, refs: false });
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const allTicked = ticks.adult && ticks.terms && (emp || ticks.refs);
  const codeSent = !!phone.sentTo && phone.sentTo === phone.cc + phone.mobile;
  const ready = allTicked && codeSent && /^\d{6}$/.test(phone.otp);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.email.trim() || !f.password) {
      toast('Fill in your name, email and password.');
      return;
    }
    if (!codeSent) {
      toast('Send the SMS code to your phone first.');
      return;
    }
    if (!/^\d{6}$/.test(phone.otp)) {
      toast('Enter the 6 digit code from the SMS.');
      return;
    }
    setBusy(true);
    const j = await authService.signup({
      role: emp ? 'employer' : 'candidate',
      full_name: f.name.trim(),
      email: f.email.trim().toLowerCase(),
      password: f.password,
      country_code: phone.cc,
      mobile_number: phone.mobile,
      otp: phone.otp,
      is_adult: true,
      accept_terms: true,
      ...(emp ? {} : { accept_reference_check: true as const }),
      device_uid: useSession.getState().getDeviceUid(),
      device_type: 'web',
    });
    setBusy(false);
    if (j.code !== 1 || !j.data) {
      toast(errMsg(j));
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
              <Field
                label="Company email"
                type="email"
                placeholder="name@yourcompany.com"
                autoComplete="email"
                spellCheck={false}
                value={f.email}
                onChange={set('email')}
                hint={<span style={{ color: 'var(--on-ink-3)' }}>Founder, or no work email yet? Use your regular email.</span>}
              />
            ) : (
              <Field label="Personal email" type="email" placeholder="name@example.com" autoComplete="email" spellCheck={false} value={f.email} onChange={set('email')} />
            )}
            <Field label="Password" type="password" placeholder="Choose a password" autoComplete="new-password" value={f.password} onChange={set('password')} hint="At least 8 characters, with a letter and a number." />
            <PhoneOtpField value={phone} onChange={setPhone} />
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
              {busy ? 'Verifying code…' : 'Create account'}
            </button>
            <Link className="link" style={{ color: 'var(--clay-light)' }} href={`${ROUTES.login}?as=${emp ? 'recruiter' : 'candidate'}`}>
              I already have an account
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
