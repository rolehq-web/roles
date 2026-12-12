'use client';
import { Loader } from '@/components/ui/Loader';
import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Avatar } from '@/components/ui/Avatar';
import { CERTIFICATIONS, COMPANY_CREDITS, EDUCATION, WORK_HISTORY, type Profile } from '@/constants/demo-data';
import { openModal, useUi } from '@/store/ui-store';
import { useApp, isCompany } from '@/store/app-store';
import { useRole } from '@/store/session-store';
import { useProfile } from '@/features/app/hooks';
import { RefBadge, RepBadge, Stats, StrengthsGrowth, Tags } from '@/features/app/components/badges';
import { CaseCards, FitBadge, PersonalDetails, ReferralRecord, ReportLine, RequestActions } from './ProfileParts';
import { LiveProfile } from '@/features/matching/components/LiveProfile';
import { useMatchingSync } from '@/features/matching/hooks';

function SameKindWarning({ company }: { company: boolean }) {
  return <div className="warn mt16">You are viewing a {company ? 'recruiter' : 'job seeker'} profile. Requests are not available between the same kind of account.</div>;
}

function CompanyProfile({ x, peer }: { x: Profile; peer: boolean }) {
  const ghost = useApp((s) => s.ghostE) && x.id === 'meraki';
  const roles = useApp((s) => s.roles);
  const jd = useApp((s) => s.jd);
  const jdOpen = useUi((s) => s.modal?.kind === 'jd');
  return (
    <div className="pgrid">
      <div>
        <div className="card">
          <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
            <Avatar ini={x.ini} color={x.color} size="l" />
            <div className="grow">
              <div className="h-m" style={{ fontSize: 26 }}>
                {x.name}
              </div>
              <div className="sub" style={{ fontSize: 14 }}>
                {x.sub}
              </div>
            </div>
          </div>
          <div className="row wrapr mt12" style={{ gap: 8 }}>
            <span className="badge ok">
              <Icon name="check" size={13} />
              Verified
            </span>
            {COMPANY_CREDITS[x.id] != null && <RepBadge n={COMPANY_CREDITS[x.id]} id={x.id} />}
            {!peer && <FitBadge x={x} />}
            {ghost && (
              <span className="badge" style={{ background: 'var(--ink)', color: 'var(--sand)' }}>
                Not hiring at the moment
              </span>
            )}
          </div>
          <Stats wide stats={x.stats.map(([l, v]) => [l, ghost && l === 'Status' ? 'Not hiring' : v])} />
          <div className="lbl mt20">About the company</div>
          <p className="p-text mt4" style={{ fontSize: 14.5 }}>
            {x.desc}
          </p>
          <Tags tags={x.tags} className="tags mt12" />
          <div className="mt16" style={{ background: 'var(--ink)', color: 'var(--sand)', borderRadius: 14, padding: '14px 16px' }}>
            <div className="h-m" style={{ fontSize: 18, color: 'var(--clay-light)' }}>
              The no-fee pledge
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.5, marginTop: 4 }}>Recruiters cannot charge you a fee. Report anyone who asks.</div>
          </div>
          <ReportLine date="11 Jul 2026" />
          {peer ? <SameKindWarning company /> : <RequestActions id={x.id} disabled={ghost} />}
        </div>
      </div>
      <div>
        <div className="h-m" style={{ fontSize: 26 }}>
          Open rôles
        </div>
        <p className="sub mt4" style={{ marginBottom: 12 }}>
          Tap a rôle to read the job description and what it expects.
        </p>
        {roles.map((r, i) => (
          <button
            key={i}
            className={jdOpen && i === jd ? 'rolerow sel' : 'rolerow'}
            onClick={() => {
              useApp.getState().set((d) => void (d.jd = i));
              openModal('jd');
            }}
          >
            <div>
              <div className="t">{r[0]}</div>
              <div className="m">{r[1]}</div>
            </div>
            <div className="p">{r[2]}</div>
          </button>
        ))}
        <div className="warn mt8">Every internship on rôle. must pay a stipend. Unpaid internships are not allowed.</div>
        <ReferralRecord id={x.id} />
      </div>
    </div>
  );
}

function CandidateProfile({ x, peer }: { x: Profile; peer: boolean }) {
  const role = useRole();
  const matched = useApp((s) => s.matched.employer.indexOf(x.id) >= 0);
  return (
    <div className="pgrid">
      <div>
        <div className="card">
          <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
            <Avatar ini={x.ini} color={x.color} size="l" round />
            <div className="grow">
              <div className="h-m" style={{ fontSize: 26 }}>
                {x.name}
              </div>
              <div className="sub" style={{ fontSize: 14 }}>
                {x.sub}
              </div>
            </div>
          </div>
          <div className="row wrapr mt12" style={{ gap: 8 }}>
            <span className="badge ok">
              <Icon name="check" size={13} />
              Verified
            </span>
            {!peer && <FitBadge x={x} />}
            <RefBadge x={x} />
          </div>
          <Stats wide stats={x.stats} />
          {!peer && <PersonalDetails x={x} />}
          <div className="lbl mt20">About</div>
          <p className="p-text mt4" style={{ fontSize: 14.5 }}>
            {x.desc}
          </p>
          <ReportLine date="14 Jul 2026" />
          {peer ? <SameKindWarning company={false} /> : <RequestActions id={x.id} />}
          {role === 'employer' && (
            <div className="row wrapr mt12" style={{ gap: 8 }}>
              {!x.ref && (
                <button className="btn line sm" onClick={() => openModal('giveref', x.id)}>
                  Give a referral
                </button>
              )}
              {matched ? (
                <button className="btn line sm" onClick={() => openModal('notes', x.id)}>
                  <Icon name="note" size={15} />
                  Private notes
                </button>
              ) : (
                <span className="muted" style={{ fontSize: 12.5, color: 'var(--text-3)', alignSelf: 'center' }}>
                  Notes unlock after a match.
                </span>
              )}
            </div>
          )}
        </div>
        <div className="card mt16">
          <div className="lbl">Skills</div>
          <Tags tags={x.tags} className="tags mt8" />
          <StrengthsGrowth x={x} small />
        </div>
      </div>
      <div>
        <div className="h-m mt32" style={{ fontSize: 26 }}>
          Education
        </div>
        <p className="sub mt4" style={{ marginBottom: 12 }}>
          College and school, the degree, and the years attended.
        </p>
        {EDUCATION.map((e) => (
          <div key={e[0]} className="card" style={{ padding: '18px 22px', marginBottom: 12, position: 'relative' }}>
            <span className="badge ok" style={{ position: 'absolute', top: 14, right: 16, height: 24, fontSize: 12 }}>
              <Icon name="check" size={12} />
              Documents checked
            </span>
            <div className="h-m" style={{ fontSize: 24, paddingRight: 170 }}>
              {e[0]}
            </div>
            <div style={{ fontWeight: 600, marginTop: 2 }}>{e[1]}</div>
            <div className="sub" style={{ fontSize: 13.5 }}>
              {e[2]}
            </div>
          </div>
        ))}
        <div className="h-m mt32" style={{ fontSize: 26 }}>
          Verified work history
        </div>
        <p className="sub mt4" style={{ marginBottom: 16 }}>
          Every stage confirmed the way it happened.
        </p>
        <div className="card">
          <div className="tl">
            {WORK_HISTORY.map((w) => (
              <div key={w[0] + w[1]} style={{ position: 'relative' }}>
                <span className="badge ok" style={{ position: 'absolute', top: 0, right: 0, height: 24, fontSize: 12 }}>
                  Confirmed by the employer
                </span>
                <div style={{ fontWeight: 600, fontSize: 16, paddingRight: 200 }}>{w[0]}</div>
                <div className="sub" style={{ fontSize: 14 }}>
                  {w[1]} · {w[2]}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="h-m mt32" style={{ fontSize: 26 }}>
          Licenses and certifications
        </div>
        <p className="sub mt4" style={{ marginBottom: 12 }}>
          Proof is shown where the candidate added it.
        </p>
        {CERTIFICATIONS.map((c) => (
          <div key={c[0]} className="card" style={{ padding: '18px 22px', marginBottom: 12, position: 'relative' }}>
            <span className={c[2] ? 'badge ok' : 'badge'} style={{ position: 'absolute', top: 14, right: 16, height: 24, fontSize: 12 }}>
              {c[2] ? (
                <>
                  <Icon name="check" size={12} />
                  Documents checked
                </>
              ) : (
                'Self-declared'
              )}
            </span>
            <div style={{ fontWeight: 600, fontSize: 16, paddingRight: 170 }}>{c[0]}</div>
            <div className="sub" style={{ fontSize: 13.5 }}>
              {c[1]}
            </div>
          </div>
        ))}
        <div className="h-m mt32" style={{ fontSize: 26 }}>
          Case studies
        </div>
        <p className="sub mt4" style={{ marginBottom: 12 }}>
          Work attached directly, or confirmed by the client who commissioned it.
        </p>
        <CaseCards />
      </div>
    </div>
  );
}

/** A job / company or job seeker profile. `top` is shown above it (Requests puts its back link there). */
export function ProfileView({ id, top }: { id: string; top?: ReactNode }) {
  const role = useRole();
  const loaded = useMatchingSync();
  const found = useProfile(id);
  const companies = useApp((s) => s.companies);
  if (found?.live)
    return (
      <div className="wrap">
        {top}
        <LiveProfile x={found} />
      </div>
    );
  if (!found)
    return (
      <div className="wrap">
        {top}
        <div className="panel" style={{ maxWidth: 640 }}>
          {loaded ? (
            <>
              <div className="h-m">This profile is not available</div>
              <p className="sub mt8">It may have been closed, or it is no longer in your deck, requests or matches.</p>
            </>
          ) : (
            <Loader quote label="Loading this profile…" />
          )}
        </div>
      </div>
    );
  const x = found;
  const isCo = isCompany({ companies }, x);
  const peer = isCo !== (role === 'candidate');
  return (
    <div className="wrap">
      {top}
      {isCo ? <CompanyProfile x={x} peer={peer} /> : <CandidateProfile x={x} peer={peer} />}
    </div>
  );
}
