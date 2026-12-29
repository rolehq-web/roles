'use client';
import { Icon } from '@/components/ui/Icon';
import { PROJECTS, REFERRALS, type Profile } from '@/constants/demo-data';
import { openModal } from '@/store/ui-store';
import { askSend, useApp } from '@/store/app-store';
import { useRole } from '@/store/session-store';
import { toast } from '@/store/ui-store';

/** Case study tiles. `edit` marks them as uploaded (Edit profile). */
export function CaseCards({ edit }: { edit?: boolean }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 16 }}>
      {PROJECTS.map((c, i) => (
        <div key={c[0]} style={{ background: 'var(--sand)', color: 'var(--ink)', borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: 112, background: 'linear-gradient(135deg,#B46D39,#7b7a5c)', display: 'grid', placeItems: 'center', position: 'relative' }}>
            <i style={{ color: 'rgba(247,241,232,.75)', fontSize: 13 }}>{c[0]}</i>
            {edit && (
              <span className="badge ok" style={{ position: 'absolute', top: 10, right: 10, height: 24, fontSize: 12 }}>
                Uploaded
              </span>
            )}
          </div>
          <div style={{ padding: '16px 18px 18px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15.5 }}>{c[0]}</div>
            <div style={{ fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.5 }}>{c[1]}</div>
            <button className="link" style={{ marginTop: 'auto', paddingTop: 8, fontSize: 14 }} onClick={() => openModal('case', i)}>
              View case study →
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Date of birth, gender and (if shared) disability, shown to recruiters. */
export function PersonalDetails({ x }: { x: Profile }) {
  if (!x.dob) return null;
  return (
    <>
      <div className="stats mt10" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 10 }}>
        <div className="stat w">
          <div className="l">Date of birth</div>
          <div className="v" style={{ fontSize: 14.5 }}>
            {x.dob}
          </div>
        </div>
        <div className="stat w">
          <div className="l">Gender</div>
          <div className="v" style={{ fontSize: 14.5 }}>
            {x.gender || 'Not shared'}
          </div>
        </div>
        {x.dis && (
          <div className="stat w" style={{ gridColumn: '1/3' }}>
            <div className="l">Disability (shared)</div>
            <div className="v" style={{ fontSize: 14.5 }}>
              {x.dis}
            </div>
          </div>
        )}
      </div>
      {x.dis && <div className="warn mt12">The candidate chose to share this. It must not be used to judge their application.</div>}
    </>
  );
}

export function ReferralRecord({ id }: { id: string }) {
  const L = REFERRALS[id] || [];
  return (
    <>
      <div className="h-m mt32" style={{ fontSize: 26, marginBottom: 12 }}>
        Referrals that opened a door
      </div>
      <div className="card">
        {L.length ? (
          <div className="stats">
            <div className="stat">
              <div className="l">Referred</div>
              <div className="v">{L.length}</div>
            </div>
            <div className="stat">
              <div className="l">Landed an interview</div>
              <div className="v">{L.filter((r) => r[2] !== 'No interview').length}</div>
            </div>
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            No referrals given yet.
          </p>
        )}
      </div>
    </>
  );
}

/**
 * The request buttons for a profile or job description:
 * Accept / Reject when they sent you a request, "Request sent" when you sent one,
 * otherwise Save + Send a request (or nothing when `sendOnly` is false and there is no request).
 */
export function RequestActions({ id, className = 'mt16', disabled, full }: { id: string; className?: string; disabled?: boolean; full?: boolean }) {
  const role = useRole();
  const recv = useApp((s) => s.req[role].some((r) => r.id === id));
  const sentStatus = useApp((s) => s.sent[role].find((r) => r.id === id)?.status);
  const sent = useApp((s) => s.sent[role].some((r) => r.id === id));
  const answer = useApp((s) => s.answerReq);
  if (sent && (sentStatus === 'declined' || sentStatus === 'expired'))
    return (
      <div className={className}>
        <button className="btn line full" disabled style={{ opacity: 0.6 }}>
          {sentStatus === 'declined' ? 'Request declined' : 'Request expired'}
        </button>
        <p className="sub mt8" style={{ fontSize: 12.5 }}>
          {sentStatus === 'declined' ? 'They said no this time. Nothing more is sent.' : 'Nobody answered in 15 days. It may come back to your deck.'}
        </p>
      </div>
    );
  if (recv)
    return (
      <div className={'row ' + className} style={{ gap: 12 }}>
        <button className="btn line grow" onClick={() => answer(id, false)}>
          Reject
        </button>
        <button className="btn clay grow" onClick={() => answer(id, true)}>
          Accept
        </button>
      </div>
    );
  if (sent)
    return (
      <div className={className}>
        <button className="btn line full" disabled style={{ opacity: 0.6 }}>
          Request sent
        </button>
        <p className="sub mt8" style={{ fontSize: 12.5 }}>
          Waiting for their reply. You can track it in Sent.
        </p>
      </div>
    );
  if (full)
    return (
      <button className={'btn clay full ' + className} disabled={disabled} title={disabled ? 'Not hiring at the moment' : undefined} onClick={() => askSend(id)}>
        Send a request
      </button>
    );
  return (
    <div className={'row ' + className} style={{ gap: 12 }}>
      <button className="btn line grow" onClick={() => toast('Saved to your shortlist')}>
        Save
      </button>
      <button className="btn clay grow" disabled={disabled} title={disabled ? 'Not hiring at the moment' : undefined} onClick={() => askSend(id)}>
        Send a request
      </button>
    </div>
  );
}

export function ReportLine({ date, id }: { date?: string; id?: string }) {
  return (
    <div className="muted mt16" style={{ fontSize: 12.5, color: 'var(--clay)' }}>
      {date ? <>Verification last refreshed {date} · </> : null}
      <button className="link" onClick={() => openModal('report', id)}>
        Report this profile
      </button>
    </div>
  );
}

export function FitBadge({ x }: { x: Profile }) {
  if (x.browse) return null;
  return (
    <button className="badge clay" style={{ cursor: 'pointer' }} onClick={() => openModal('fit', x.id)}>
      {x.fit}% match <Icon name="chev" size={12} />
    </button>
  );
}
