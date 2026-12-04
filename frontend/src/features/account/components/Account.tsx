'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { Icon, CoinIcon, type IconName } from '@/components/ui/Icon';
import { Avatar } from '@/components/ui/Avatar';
import { useRole } from '@/store/session-store';
import { openModal, toast } from '@/store/ui-store';
import { useApp, creditsResetText } from '@/store/app-store';
import { useMe } from '@/features/app/hooks';
import { RepBadge } from '@/features/app/components/badges';
import { MY_RECRUITER_CREDITS, repTier } from '@/features/app/lib/reputation';
import { logout } from '@/features/auth/actions';
import { verificationDue } from '@/features/onboarding/components/VerificationBanner';
import { accountService } from '@/services/account.service';
import { errMsg } from '@/services/api-client';
import type { AccountSettings } from '@/types/api';

/** Ghost mode switch (saved on the account): job seekers hide from every deck; recruiters pause hiring. */
function GhostMode({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  const emp = useRole() === 'employer';
  const setGhostE = useApp((s) => s.setGhostE);
  const set = useApp((s) => s.set);
  const [busy, setBusy] = useState(false);
  const change = async (v: boolean) => {
    if (v === on || busy) return;
    setBusy(true);
    const j = await accountService.setGhostMode(v);
    setBusy(false);
    if (j.code !== 1 || !j.data) return toast(errMsg(j));
    onChange(j.data.ghost_mode);
    // the demo deck and chats follow the saved value
    if (emp) setGhostE(j.data.ghost_mode);
    else set((d) => void (d.ghost = j.data!.ghost_mode));
  };
  return (
    <div className="panel" style={{ marginBottom: 20 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 16 }}>Ghost mode</div>
          <div className="sub" style={{ fontSize: 13.5, maxWidth: 380 }}>
            {emp
              ? 'Not hiring right now? Your company drops out of Discovery and you take no Credit penalties while it is on. Chats keep working. Candidates are told you are not hiring at the moment.'
              : 'Hide your profile from every deck. You can still log in and chat with your matches. Switch it off any time.'}
          </div>
        </div>
        <div className="seg" aria-busy={busy}>
          <button className={on ? 'on' : ''} disabled={busy} onClick={() => void change(true)}>
            On
          </button>
          <button className={!on ? 'on' : ''} disabled={busy} onClick={() => void change(false)}>
            Off
          </button>
        </div>
      </div>
      {on && <div className="note mt12">{emp ? 'Ghost mode is on. The 15 day clock on waiting requests keeps running, but you lose no Credits.' : 'Ghost mode is on. Switching it off restarts your inactivity count.'}</div>}
    </div>
  );
}

function CreditsCard() {
  const router = useRouter();
  const role = useRole();
  const credits = useApp((s) => s.credits);
  if (role === 'candidate')
    return (
      <div className="ccard mt16">
        <div className="eyebrow row" style={{ gap: 8 }}>
          <CoinIcon size={20} />
          Credits this week
        </div>
        <div className="big mt8">
          {credits}
          <small>of 10 free</small>
        </div>
        <div className="bar mt12">
          <i style={{ width: credits * 10 + '%' }} />
        </div>
        <p className="sub mt12" style={{ fontSize: 13 }}>
          Resets {creditsResetText()}. Your free Credits expire at the end of your week. Invite Credits are used once they run out.
        </p>
        <button className="btn clay full mt16" onClick={() => router.push(ROUTES.invite)}>
          Invite a friend, earn 2 Credits
        </button>
        <p className="sub mt12" style={{ fontSize: 13 }}>
          Browsing is free and unlimited. Only a request uses a Credit.
        </p>
      </div>
    );
  const t = repTier(MY_RECRUITER_CREDITS);
  return (
    <div className="ccard mt16">
      <div className="eyebrow row" style={{ gap: 8 }}>
        <CoinIcon size={20} />
        Your Credits
      </div>
      <div className="big mt8">
        {MY_RECRUITER_CREDITS}
        <small>live</small>
      </div>
      <div className="row mt12" style={{ gap: 12 }}>
        <RepBadge n={MY_RECRUITER_CREDITS} />
        <span className="sub" style={{ fontSize: 13.5 }}>
          {t.left} more Credits to reach {t.next}
        </span>
      </div>
      <div className="bar mt12">
        <i style={{ width: t.pct + '%' }} />
      </div>
      <button className="btn line full mt16" onClick={() => openModal('rules')}>
        What earns and costs Credits
      </button>
      <button className="btn line full mt12" onClick={() => router.push(ROUTES.invite)}>
        Invite a friend
      </button>
      <p className="sub mt12" style={{ fontSize: 13 }}>
        Candidates see this badge on your company profile and card.
      </p>
    </div>
  );
}

const COMPANY_TYPE: Record<string, string> = { registered_company: 'Registered company', founder: 'Founder' };
const CANDIDATE_TYPE: Record<string, string> = { full_time: 'Full-time', freelancer: 'Freelancer', intern: 'Intern' };

/** The verification badge under the name, from the check of the documents after Submit. */
function VerificationBadge({ status }: { status: AccountSettings['verification']['status'] }) {
  if (status === 'verified')
    return (
      <span className="badge ok">
        <Icon name="check" size={13} />
        Fully verified
      </span>
    );
  if (status === 'pending') return <span className="badge clay">Checking your documents</span>;
  if (status === 'failed') return <span className="badge red">Not verified</span>;
  return <span className="badge clay">Verification not submitted</span>;
}

export function Account() {
  const router = useRouter();
  const me = useMe();
  const cand = me.role === 'candidate';
  const set = useApp((s) => s.set);
  const [st, setSt] = useState<AccountSettings | null>(null);

  useEffect(() => {
    void accountService.settings().then((j) => {
      if (j.code !== 1 || !j.data) return toast(errMsg(j));
      const data = j.data;
      setSt(data);
      // the demo deck follows the saved ghost mode (no chat notes for a value that didn't change now)
      set((d) => {
        d.ghost = data.ghost_mode;
        d.ghostE = data.ghost_mode;
      });
    });
  }, [set]);

  const row = (t: string, s: string, to: string, icon: IconName) => (
    <button key={to} className="vrow" style={{ width: '100%', marginBottom: 10 }} onClick={() => router.push(to)}>
      <div className="row">
        <span style={{ color: 'var(--clay)' }}>
          <Icon name={icon} size={22} />
        </span>
        <div>
          <div className="t">{t}</div>
          <div className="s">{s}</div>
        </div>
      </div>
      <Icon name="chev" size={18} />
    </button>
  );

  const v = st?.verification.status ?? null;
  const line = !st
    ? ''
    : cand
      ? [st.profile?.headline, st.profile?.city].filter(Boolean).join(' · ') || (st.candidate_type ? CANDIDATE_TYPE[st.candidate_type] + ' job seeker' : 'Job seeker')
      : st.company_type
        ? COMPANY_TYPE[st.company_type]
        : 'Recruiter';
  const editSub = !cand || !st ? 'Photo, headline, experience and details' : st.profile?.status === 'published' ? 'Headline, experience, education and skills' : 'No profile card yet. Build it or write it yourself';
  const verifySub = !st
    ? ''
    : v === 'verified'
      ? cand
        ? 'All checks verified'
        : 'Company and identity verified'
      : v === 'pending'
        ? `We are checking your documents${st.verification.due_at ? ' (by ' + verificationDue(st.verification.due_at) + ')' : ''}`
        : v === 'failed'
          ? 'Your documents could not be verified'
          : 'Not submitted yet';
  const r = st?.resumes;
  const resumeSub = !r ? '' : r.count === 0 ? 'None saved yet. Upload one for recruiters to see.' : `${r.count} saved${r.default_name ? '. Default: ' + r.default_name : ''}`;

  return (
    <div className="wrap">
      <div className="cols c-eq c-acct" style={{ alignItems: 'start' }}>
        <div>
          <div className="card acct-card">
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Avatar ini={me.ini} color="var(--clay)" round size="l" />
              <button className="btn line sm" onClick={() => router.push(ROUTES.edit)}>
                <Icon name="edit" size={15} />
                Edit profile
              </button>
            </div>
            <div className="h-m mt16">{me.name}</div>
            <div className="sub">{line || '\u00a0'}</div>
            <div className="mt12">{st ? <VerificationBadge status={v} /> : <span className="muted">Loading…</span>}</div>
          </div>
          <CreditsCard />
        </div>
        <div>
          {st ? <GhostMode on={st.ghost_mode} onChange={(on) => setSt({ ...st, ghost_mode: on })} /> : <div className="panel muted" style={{ marginBottom: 20 }}>Loading your settings…</div>}
          <div className="lbl" style={{ color: 'var(--on-ink-3)', marginBottom: 10 }}>
            Profile
          </div>
          {row('Edit profile', editSub, ROUTES.edit, 'edit')}
          {row('Verification', verifySub, ROUTES.verification, 'shield')}
          {row('Invite a friend', '2 Credits for each friend who verifies', ROUTES.invite, 'user')}
          {cand && row('Resumes', resumeSub || 'Choose which one recruiters see', ROUTES.resumes, 'file')}
          {cand && row('Hide and block', 'Hide a person or company from your deck', ROUTES.blocks, 'eyeoff')}
          {row('Warnings and suspension', 'What each warning means and what comes next', ROUTES.warnings, 'flag')}
          {row('Manage account', 'Change email or phone, or delete your account', ROUTES.manage, 'user')}
          <div className="lbl" style={{ color: 'var(--on-ink-3)', margin: '20px 0 10px' }}>
            Support
          </div>
          {row('Help center', 'Live chat, email and our fraud commitment', ROUTES.help, 'help')}
          <div className="mt16 row">
            <button className="link" style={{ color: 'var(--clay-light)' }} onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
