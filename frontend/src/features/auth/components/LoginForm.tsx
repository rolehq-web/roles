'use client';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { Role } from '@/types/api';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Field } from '@/components/ui/Field';
import { toast } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { authService } from '@/services/auth.service';
import { errMsg } from '@/services/api-client';
import { afterAuth } from '../actions';
import { usePageRole } from '../hooks';

export function LoginForm({ roleParam }: { roleParam: Role | null }) {
  const role = usePageRole(roleParam);
  const emp = role === 'employer';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast('Enter your email and password to continue.');
      return;
    }
    setBusy(true);
    const j = await authService.login(email.trim().toLowerCase(), password, useSession.getState().getDeviceUid());
    setBusy(false);
    if (j.code !== 1 || !j.data) {
      if (j.data?.retry_after_minutes) toast(j.message, 'Try again in ' + j.data.retry_after_minutes + ' min.');
      else if (j.data?.verification_failed) toast(j.message, j.data.reason ? 'Reason: ' + j.data.reason : '');
      else toast(errMsg(j));
      return;
    }
    await afterAuth(j.data, ['Welcome back.', 'You are signed in as a ' + (j.data.user.role === 'employer' ? 'recruiter.' : 'job seeker.')]);
  };

  return (
    <div className="hero">
      <div className="aura" />
      <form className="narrow" style={{ width: 'min(100%,480px)', textAlign: 'left' }} onSubmit={submit} noValidate>
        <Link href={ROUTES.home} className="link" style={{ color: 'var(--on-ink-2)', marginBottom: 24, display: 'inline-flex', alignItems: 'center' }}>
          <Icon name="back" size={18} /> Back
        </Link>
        <div className="eyebrow">{emp ? 'Recruiter' : 'Job seeker'}</div>
        <h1 className="h-l">
          Log <em className="c">in</em>
        </h1>
        <p className="sub mt8" style={{ marginBottom: 24 }}>
          Log in to your {emp ? 'recruiter' : 'job seeker'} account.
        </p>
        <div className="panel">
          <Field label="Email" type="email" placeholder={emp ? 'name@yourcompany.com' : 'name@example.com'} autoComplete="username" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field label="Password" type="password" placeholder="Your password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Link className="link mt12" style={{ display: 'inline-block' }} href={`${ROUTES.forgotPassword}?as=${emp ? 'recruiter' : 'candidate'}`}>
            Forgot password?
          </Link>
        </div>
        <button type="submit" className="btn clay mt24" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
        <Link className="link" style={{ color: 'var(--clay-light)', marginLeft: 14 }} href={`${ROUTES.signup}?as=${emp ? 'recruiter' : 'candidate'}`}>
          Create account
        </Link>
      </form>
    </div>
  );
}
