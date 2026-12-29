'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { useRole } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import { useApp, findProfile, NOBODY } from '@/store/app-store';
import { useMe } from '@/features/app/hooks';
import { RepBadge } from '@/features/app/components/badges';
import { Confetti } from './Confetti';

function Brand() {
  return (
    <Link className="brand" href={ROUTES.home} title="Go to home page">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo" src="/assets/logo.svg" alt="rôle." />
    </Link>
  );
}

/** The hire announcement card to share. */
export function Hire() {
  const router = useRouter();
  const cand = useRole() === 'candidate';
  const me = useMe();
  const x = useApp((s) => findProfile(s, s.pid) || NOBODY);
  return (
    <div className="hirein" style={{ minHeight: 'var(--vh100)', position: 'relative', overflow: 'hidden', padding: '60px 28px', textAlign: 'center' }}>
      <Confetti amount={0.75} />
      <div className="glow" />
      <div style={{ position: 'relative' }}>
        <div className="eyebrow">{cand ? 'Rôle confirmed' : 'Marked as hired'}</div>
        <h1 className="h-xl">
          {cand ? (
            <>
              You landed <em className="c">the rôle</em>.
            </>
          ) : (
            <>
              You found <em className="c">your person</em>.
            </>
          )}
        </h1>
        <p className="sub mt12" style={{ fontSize: 17 }}>
          {cand ? 'Your hire is recorded. It is worth telling people.' : 'Your hire is recorded. Tell your network who is joining your team.'}
        </p>
        <div className="share mt24">
          <Brand />
          <Avatar ini={cand ? me.ini : x.ini} round size="l" style={{ background: 'var(--clay)', margin: '0 auto', width: 84, height: 84, fontSize: 26 }} />
          {cand ? (
            <>
              <div className="tg">New rôle. New chapter.</div>
              <div className="n" style={{ fontSize: 34, lineHeight: 1.15 }}>
                I&apos;m thrilled to be joining <em className="c">Studio Meraki</em>
              </div>
              <div className="ln">
                Joining as <b>Product Designer</b>
              </div>
              <div className="ln" style={{ fontSize: 14 }}>
                Mumbai · Hybrid · Full-time
              </div>
              <div className="ln" style={{ fontSize: 14, marginTop: 14, fontStyle: 'normal' }}>
                Looking forward to working with the whole team.
              </div>
              <div className="ln" style={{ fontSize: 14, marginTop: 4 }}>
                Starting <b>3 November 2026</b>
              </div>
              <div className="ln" style={{ marginTop: 12, fontSize: 14 }}>
                {me.name}
              </div>
            </>
          ) : (
            <>
              <div className="tg">Welcome to the team</div>
              <div className="n">{x.name}</div>
              <div className="ln">
                joins us as <b>{x.role}</b>
              </div>
              <div className="ln">
                at <b>Studio Meraki</b>
              </div>
            </>
          )}
          <div className="ft">{cand ? 'Verified, then hired. rôle.' : 'hired through rôle. · verified hire'}</div>
        </div>
        {!cand && (
          <div className="note mt24" style={{ maxWidth: 440, marginLeft: 'auto', marginRight: 'auto' }}>
            {x.name} has been asked to confirm the rôle. Their own announcement opens when they confirm. You earned 3 Credits.{' '}
            <button className="link" onClick={() => router.push(ROUTES.chat)}>
              Back to the chat
            </button>
          </div>
        )}
        <div className="row mt24" style={{ justifyContent: 'center' }}>
          <button className="btn" style={{ background: '#0A66C2', color: '#fff' }} onClick={() => toast('Opening LinkedIn share')}>
            LinkedIn
          </button>
          <button className="btn" style={{ background: 'linear-gradient(135deg,#f58529,#dd2a7b,#8134af)', color: '#fff' }} onClick={() => toast('Opening Instagram Stories')}>
            Instagram Stories
          </button>
          <button className="btn line" onClick={() => router.push(ROUTES.chat)}>
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}

const TIERS = [
  { n: 10, k: 0.6, name: 'Active', eb: 'Badge unlocked', h: ['You’re now an ', 'active', ' recruiter.'], sub: 'Ten Credits in. Candidates now see your badge on every card.', nx: 'Next badge: Trusted at 30 Credits.' },
  { n: 30, k: 0.85, name: 'Trusted', eb: 'Badge unlocked', h: ['You’re now a ', 'trusted', ' recruiter.'], sub: 'Thirty Credits of fast replies and real hires.', nx: 'Next badge: Top Recruiter at 50 Credits.' },
  { n: 50, k: 1.1, name: 'Top Recruiter', eb: 'Badge unlocked', h: ['You’re a ', 'Top Recruiter', '.'], sub: 'Fifty Credits, earned by showing up.', nx: 'Next badge: Elite at 100 Credits.' },
  { n: 100, k: 1.7, name: 'Elite', eb: 'The highest badge', h: ['You’re now an ', 'elite', ' recruiter.'], sub: 'A hundred Credits. The top of rôle.', nx: 'There is no tier above this one.' },
];

/** The first badge: the recruiter's documents passed the check after Submit (users.verification_status = verified). */
function VerifiedBadge({ onMockup }: { onMockup: (k: number) => void }) {
  const router = useRouter();
  const me = useMe();
  return (
    <div className="hirein" style={{ minHeight: 'var(--vh100)', position: 'relative', overflow: 'hidden', padding: '80px 28px 60px', textAlign: 'center' }}>
      <Confetti amount={0.9} replayKey={-1} />
      <div className="glow" />
      <div style={{ position: 'relative' }}>
        <div className="eyebrow">Badge unlocked</div>
        <h1 className="h-xl">
          You’re now a <em className="c">verified</em> recruiter.
        </h1>
        <p className="sub mt12" style={{ fontSize: 17 }}>
          We checked your documents. Candidates now see the Verified badge on your card and your job posts.
        </p>
        <div className="share" style={{ marginTop: 36 }}>
          <Brand />
          <div style={{ width: 92, height: 92, borderRadius: '50%', margin: '0 auto', display: 'grid', placeItems: 'center', background: 'var(--olive)', color: '#fff', boxShadow: '0 0 0 8px rgba(91,107,78,.22)' }}>
            <Icon name="check" size={42} />
          </div>
          <div className="tg" style={{ marginTop: 20 }}>
            Recruiter badge
          </div>
          <div className="n" style={{ fontSize: 40 }}>
            Verified
          </div>
          <div className="ln">Documents checked</div>
          <div className="ln" style={{ fontSize: 14, marginTop: 10 }}>
            {me.name}
          </div>
          <div className="ft">
            Verified recruiter · rôle<span className="bdot">.</span>
          </div>
        </div>
        <div className="note mt24" style={{ maxWidth: 440, marginLeft: 'auto', marginRight: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span>Candidates now see this on your card and profile:</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--sand)', color: 'var(--text)', borderRadius: 12, padding: '6px 10px' }}>
            <span className="avatar" style={{ width: 26, height: 26, fontSize: 10, background: 'var(--olive)', color: '#fff' }}>
              {me.ini}
            </span>
            <b style={{ fontSize: 13 }}>{me.name}</b>
            <span className="badge ok">
              <Icon name="check" size={13} />
              Verified
            </span>
          </span>
        </div>
        <div className="sub mt16" style={{ fontSize: 14 }}>
          Next badge: Active at 10 Credits.
        </div>
        <div className="row mt24" style={{ justifyContent: 'center' }}>
          <button className="btn clay" onClick={() => router.push(ROUTES.discover)}>
            Continue
          </button>
        </div>
        <TierMockupControls on="Verified" onPick={onMockup} />
      </div>
    </div>
  );
}

/** Mockup only: switch between the badge screens. k = -1 → the Verified badge. */
function TierMockupControls({ on, onPick }: { on: string; onPick: (k: number) => void }) {
  return (
    <div className="cnt-demo" style={{ position: 'static', margin: '28px auto 0', justifyContent: 'center', flexWrap: 'wrap' }}>
      <span>Mockup controls</span>
      {['Verified', ...TIERS.map((x) => x.name)].map((name, k) => (
        <button key={name} aria-pressed={name === on} onClick={() => onPick(k - 1)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/**
 * Recruiter badge unlocked. `verified` = the Verified badge, opened once by the app when the recruiter's documents
 * pass the check (useVerifiedBadgeMoment). The Credit badges (Active, Trusted…) come later with Credits.
 */
export function Tier({ verified }: { verified?: boolean }) {
  const [showVerified, setShowVerified] = useState(!!verified);
  const set = useApp((s) => s.set);
  const pick = (k: number) => {
    setShowVerified(k < 0);
    if (k >= 0) set((d) => void (d.tier = k));
  };
  if (showVerified) return <VerifiedBadge onMockup={pick} />;
  return <CreditTier onMockup={pick} />;
}

function CreditTier({ onMockup }: { onMockup: (k: number) => void }) {
  const router = useRouter();
  const me = useMe();
  const i = useApp((s) => s.tier);
  const t = TIERS[i] || TIERS[0];
  return (
    <div className="hirein" style={{ minHeight: 'var(--vh100)', position: 'relative', overflow: 'hidden', padding: '80px 28px 60px', textAlign: 'center' }}>
      <Confetti amount={t.k} replayKey={i} />
      <div className="glow" />
      <div style={{ position: 'relative' }}>
        <div className="eyebrow">{t.eb}</div>
        <h1 className="h-xl">
          {t.h[0]}
          <em className="c">{t.h[1]}</em>
          {t.h[2]}
        </h1>
        <p className="sub mt12" style={{ fontSize: 17 }}>
          {t.sub}
        </p>
        <div className="share" style={{ marginTop: 36 }}>
          <Brand />
          <div style={{ width: 92, height: 92, borderRadius: '50%', margin: '0 auto', display: 'grid', placeItems: 'center', background: 'var(--clay)', color: '#fff', boxShadow: '0 0 0 8px rgba(214,142,88,.18)' }}>
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4l2.4 5 5.4.7-4 3.7 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.7 5.4-.7z" />
            </svg>
          </div>
          <div className="tg" style={{ marginTop: 20 }}>
            Recruiter badge
          </div>
          <div className="n" style={{ fontSize: 40 }}>
            {t.name}
          </div>
          <div className="ln">{t.n} Credits reached</div>
          <div className="ln" style={{ fontSize: 14, marginTop: 10 }}>
            {me.name} · Studio Meraki
          </div>
          <div className="ft">
            Verified recruiter · rôle<span className="bdot">.</span>
          </div>
        </div>
        <div className="note mt24" style={{ maxWidth: 440, marginLeft: 'auto', marginRight: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span>Candidates now see this on your card and profile:</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--sand)', color: 'var(--text)', borderRadius: 12, padding: '6px 10px' }}>
            <span className="avatar" style={{ width: 26, height: 26, fontSize: 10, background: 'var(--olive)', color: '#fff' }}>
              SM
            </span>
            <b style={{ fontSize: 13 }}>Studio Meraki</b>
            <RepBadge n={t.n} />
          </span>
        </div>
        <div className="sub mt16" style={{ fontSize: 14 }}>
          {t.nx}
        </div>
        <div className="row mt24" style={{ justifyContent: 'center' }}>
          <button className="btn clay" onClick={() => router.push(ROUTES.discover)}>
            Continue
          </button>
        </div>
        <TierMockupControls on={t.name} onPick={onMockup} />
      </div>
    </div>
  );
}
