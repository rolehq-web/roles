'use client';
/* The page of a backend card: a job (what job seekers see) or a job seeker (what recruiters see).
   Before a match a recruiter sees the card only; the name, contact details and resume open after it. */
import { Icon } from '@/components/ui/Icon';
import { Avatar } from '@/components/ui/Avatar';
import type { Profile } from '@/constants/demo-data';
import type { MatchCandidateCard, MatchJobCard } from '@/types/api';
import { openModal, toast } from '@/store/ui-store';
import { useApp } from '@/store/app-store';
import { useRole } from '@/store/session-store';
import { matchingService } from '@/services/matching.service';
import { profileService } from '@/services/profile.service';
import { Stats, StrengthsGrowth, Tags } from '@/features/app/components/badges';
import { FitBadge, PersonalDetails, ReportLine, RequestActions } from '@/features/profile/components/ProfileParts';
import { certLine, eduLine, fmtRange } from '@/features/profile/lib/profile-format';
import { FEATURES } from '@/constants/features';

const Verified = ({ text = 'Verified' }: { text?: string }) => (
  <span className="badge ok">
    <Icon name="check" size={13} />
    {text}
  </span>
);

/** Documents checked / proof added (opens after a match) / self-declared. */
const Proof = ({ ok, proof, matched }: { ok: boolean; proof?: number | null; matched?: boolean }) => {
  const at = { position: 'absolute' as const, top: 14, right: 16, height: 24, fontSize: 12 };
  if (ok)
    return (
      <span className="badge ok" style={at}>
        <Icon name="check" size={12} />
        Documents checked
      </span>
    );
  if (proof)
    return matched ? (
      <button className="badge clay" style={{ ...at, cursor: 'pointer' }} onClick={() => void profileService.openFile(proof)}>
        <Icon name="file" size={12} />
        Proof added · open
      </button>
    ) : (
      <span className="badge clay" style={at}>
        Proof added
      </span>
    );
  return (
    <span className="badge" style={at}>
      Self-declared
    </span>
  );
};

/** Opens the matched job seeker's default resume in a new tab. */
async function openMatchResume(matchId: number) {
  const tab = window.open('', '_blank');
  const r = await matchingService.matchResume(matchId);
  if ('url' in r) {
    if (tab) tab.location.href = r.url;
    return;
  }
  if ('error' in r) {
    tab?.close();
    toast(r.error);
    return;
  }
  const url = URL.createObjectURL(r.blob);
  if (tab && r.blob.type === 'application/pdf') tab.location.href = url;
  else {
    tab?.close();
    const a = document.createElement('a');
    a.href = url;
    a.download = r.name;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function Contact({ rows }: { rows: Array<[string, string | null | undefined]> }) {
  return (
    <div className="note mt16" style={{ background: 'var(--olive-tint)', color: 'var(--olive)' }}>
      {rows
        .filter(([, v]) => v)
        .map(([l, v]) => (
          <div key={l}>
            <b>{l}:</b> {v}
          </div>
        ))}
    </div>
  );
}

function MatchedActions({ x }: { x: Profile }) {
  const role = useRole();
  const openChat = useApp((s) => s.openChat);
  return (
    <div className="row wrapr mt16" style={{ gap: 12 }}>
      <button className="btn clay grow" onClick={() => openChat(x.id)}>
        Open chat
      </button>
      {role === 'employer' && x.live?.matchId && (
        <button className="btn line grow" onClick={() => void openMatchResume(x.live!.matchId!)}>
          <Icon name="file" size={15} />
          Open resume
        </button>
      )}
      {role === 'employer' && FEATURES.notes && (
        <button className="btn line" onClick={() => openModal('notes', x.id)}>
          <Icon name="note" size={15} />
          Notes
        </button>
      )}
    </div>
  );
}

function JobPage({ x, card, matched }: { x: Profile; card: MatchJobCard; matched: boolean }) {
  const j = card.job;
  return (
    <div className="pgrid">
      <div>
        <div className="card">
          <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
            <Avatar ini={x.ini} color={x.color} size="l" />
            <div className="grow">
              <div className="h-m" style={{ fontSize: 26 }}>
                {j.title}
              </div>
              <div className="sub" style={{ fontSize: 14 }}>
                {j.company_name} · {j.location}
              </div>
            </div>
          </div>
          <div className="row wrapr mt12" style={{ gap: 8 }}>
            {card.company_verified ? <Verified text="Verified recruiter" /> : <span className="badge">Recruiter checks pending</span>}
            <FitBadge x={x} />
            {matched && <span className="badge clay">Matched</span>}
          </div>
          <Stats wide stats={x.stats} />
          {matched && card.recruiter && (
            <Contact
              rows={[
                ['Recruiter', card.recruiter.full_name],
                ['Email', card.recruiter.email],
                ['Phone', card.recruiter.phone],
              ]}
            />
          )}
          <div className="mt16" style={{ background: 'var(--ink)', color: 'var(--sand)', borderRadius: 14, padding: '14px 16px' }}>
            <div className="h-m" style={{ fontSize: 18, color: 'var(--clay-light)' }}>
              The no-fee pledge
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.5, marginTop: 4 }}>Recruiters cannot charge you a fee. Report anyone who asks.</div>
          </div>
          {matched ? <MatchedActions x={x} /> : <RequestActions id={x.id} />}
          {!matched && (
            <p className="sub mt8" style={{ fontSize: 12.5 }}>
              The recruiter&apos;s name and contact details open after a match.
            </p>
          )}
          <ReportLine id={x.id} />
        </div>
      </div>
      <div>
        <div className="h-m" style={{ fontSize: 26 }}>
          About the rôle
        </div>
        <div className="card mt12">
          <p className="p-text" style={{ fontSize: 14.5, whiteSpace: 'pre-wrap' }}>
            {j.description || 'The recruiter has not written a description yet.'}
          </p>
        </div>
        <div className="warn mt16">Every internship on rôle. must pay a stipend. Unpaid internships are not allowed.</div>
      </div>
    </div>
  );
}

function PersonPage({ x, card, matched }: { x: Profile; card: MatchCandidateCard; matched: boolean }) {
  const p = card.person;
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
            {p.verified ? <Verified /> : <span className="badge">Documents being checked</span>}
            <FitBadge x={x} />
            {matched && <span className="badge clay">Matched</span>}
          </div>
          <Stats wide stats={x.stats} />
          {matched ? (
            <>
              <Contact
                rows={[
                  ['Email', p.email],
                  ['Phone', p.phone],
                ]}
              />
              <PersonalDetails x={x} />
            </>
          ) : (
            <div className="note mt16">Their name, contact details and resume open after a match. Until then you see their card.</div>
          )}
          <div className="lbl mt20">About</div>
          <p className="p-text mt4" style={{ fontSize: 14.5 }}>
            {x.desc}
          </p>
          {matched ? <MatchedActions x={x} /> : <RequestActions id={x.id} />}
          <ReportLine id={x.id} />
        </div>
        {(x.tags.length > 0 || x.strengths || x.growth) && (
          <div className="card mt16">
            <div className="lbl">Skills</div>
            {x.tags.length ? <Tags tags={x.tags} className="tags mt8" /> : <p className="sub mt8">No skills added yet.</p>}
            <StrengthsGrowth x={x} small />
          </div>
        )}
      </div>
      <div>
        <div className="h-m" style={{ fontSize: 26 }}>
          Work experience
        </div>
        <p className="sub mt4" style={{ marginBottom: 12 }}>
          Entries from their documents are checked. The rest are self-declared.
        </p>
        {p.experience.length ? (
          p.experience.map((e, i) => (
            <div key={i} className="card" style={{ padding: '18px 22px', marginBottom: 12, position: 'relative' }}>
              <Proof ok={e.verified} proof={e.proof_file_id} matched={matched} />
              <div style={{ fontWeight: 600, fontSize: 16, paddingRight: 170 }}>{e.title || 'Job'}</div>
              <div className="sub" style={{ fontSize: 14 }}>
                {[e.company, fmtRange(e)].filter(Boolean).join(' · ')}
              </div>
            </div>
          ))
        ) : (
          <p className="sub">No work experience added.</p>
        )}
        <div className="h-m mt32" style={{ fontSize: 26 }}>
          Education
        </div>
        <div className="mt12" />
        {p.education.length ? (
          p.education.map((e, i) => (
            <div key={i} className="card" style={{ padding: '18px 22px', marginBottom: 12, position: 'relative' }}>
              <Proof ok={e.verified} proof={e.proof_file_id} matched={matched} />
              <div style={{ fontWeight: 600, fontSize: 16, paddingRight: 170 }}>{e.institution || e.degree || 'Education'}</div>
              <div className="sub" style={{ fontSize: 14 }}>
                {e.institution ? eduLine(e) : eduLine({ ...e, degree: null })}
              </div>
            </div>
          ))
        ) : (
          <p className="sub">No education added.</p>
        )}
        {p.certifications.length > 0 && (
          <>
            <div className="h-m mt32" style={{ fontSize: 26 }}>
              Licenses and certifications
            </div>
            <div className="mt12" />
            {p.certifications.map((c, i) => (
              <div key={i} className="card" style={{ padding: '18px 22px', marginBottom: 12, position: 'relative' }}>
                <Proof ok={c.verified} proof={c.proof_file_id} matched={matched} />
                <div style={{ fontWeight: 600, fontSize: 16, paddingRight: 170 }}>{c.name}</div>
                <div className="sub" style={{ fontSize: 13.5 }}>
                  {certLine(c)}
                </div>
              </div>
            ))}
          </>
        )}
        {p.projects.length > 0 && (
          <>
            <div className="h-m mt32" style={{ fontSize: 26 }}>
              Case studies
            </div>
            <div className="mt12" />
            {p.projects.map((pr, i) => (
              <div key={i} className="card" style={{ padding: '18px 22px', marginBottom: 12 }}>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{pr.title}</div>
                {pr.description && (
                  <div className="sub" style={{ fontSize: 13.5 }}>
                    {pr.description}
                  </div>
                )}
                {pr.file_id ? (
                  <button className="link mt8" style={{ display: 'inline-block' }} onClick={() => void profileService.openFile(pr.file_id!)}>
                    View case study (file) →
                  </button>
                ) : pr.link ? (
                  <a className="link mt8" style={{ display: 'inline-block' }} href={pr.link} target="_blank" rel="noopener noreferrer nofollow">
                    View case study →
                  </a>
                ) : (
                  !matched && (
                    <div className="muted mt8" style={{ fontSize: 12.5 }}>
                      Links open after a match.
                    </div>
                  )
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

/** A backend card's page (x.live is set). */
export function LiveProfile({ x }: { x: Profile }) {
  const role = useRole();
  const matched = useApp((s) => s.matched[role].indexOf(x.id) >= 0);
  const card = x.live!.card;
  return card.kind === 'job' ? <JobPage x={x} card={card} matched={matched} /> : <PersonPage x={x} card={card} matched={matched} />;
}
