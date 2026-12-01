'use client';
/* Read-only pop-ups: how Credits work, a badge's breakdown, match score, job description, case study, report. */
import { CoinIcon, Icon } from '@/components/ui/Icon';
import { COMPANY_CREDIT_BREAKDOWN, COMPANY_CREDITS, FIT_FACTORS, PROJECTS, REP_TIERS } from '@/constants/demo-data';
import { useRole } from '@/store/session-store';
import { closeModal, toast } from '@/store/ui-store';
import { useApp, findProfile, deckOf, isCompany } from '@/store/app-store';
import { MY_RECRUITER_CREDITS, repTier } from '../lib/reputation';
import { RequestActions } from '@/features/profile/components/ProfileParts';
import type { ModalProps } from '@/components/modals/ModalRoot';

function GotIt() {
  return (
    <button className="btn ink full mt16" onClick={closeModal}>
      Got it
    </button>
  );
}

const Ledger = ({ a, b }: { a: string; b: string }) => (
  <div className="lg">
    <div>{a}</div>
    <div className={'a ' + (b[0] === '+' ? 'pos' : 'neg')}>{b}</div>
  </div>
);

export function RulesModal() {
  const role = useRole();
  if (role === 'candidate')
    return (
      <>
        <h2>
          How <em>Credits</em> work
        </h2>
        <div className="ss">Every rule, in plain words.</div>
        <div className="lbl">What you get</div>
        <p>10 free Credits every week. Browsing and rejecting cost nothing. A request costs 1 Credit.</p>
        <div className="lbl">When your week resets</div>
        <p>Your week runs 7 days from the day you signed up. Yours resets on Mon 26 Oct, 3:40 PM. The app always shows you the time.</p>
        <div className="lbl">Expiry</div>
        <p>Your free Credits expire when your week ends. Nothing rolls over.</p>
        <div className="lbl">When you run out</div>
        <p>Wait for your week to reset, or invite a friend. Credits cannot be bought.</p>
        <div className="lbl">Invite Credits</div>
        <p>Each friend who completes verification earns you 2 Credits. They are used only after your weekly Credits run out. If a friend is found to have lied, 2 Credits come off your total. If you do not have enough, the rest comes off your next Credits.</p>
        <GotIt />
      </>
    );
  const here = repTier(MY_RECRUITER_CREDITS).i;
  return (
    <>
      <h2>
        How <em>Credits</em> work
      </h2>
      <div className="ss">Recruiter Credits are a live reputation score, not money. Every change is listed.</div>
      <div className="lbl">You earn Credits for</div>
      <Ledger a="Completing your company profile (once)" b="+5" />
      <Ledger a="Replying within 24 hours" b="+2" />
      <Ledger a="Replying in 24 to 48 hours" b="+1" />
      <Ledger a="Recording the outcome after an interview: Hired or Not selected" b="+3" />
      <Ledger a="A friend you invited completes verification (no cap)" b="+2" />
      <div className="lbl">You lose Credits for</div>
      <Ledger a="A reply in 48 to 60 hours" b="-1" />
      <Ledger a="A reply after 60 hours" b="-3" />
      <Ledger a="No reply by 15 days: an extra penalty on top, so -6 in all" b="-3" />
      <Ledger a="A friend you invited is found to have lied" b="-3" />
      <p className="muted mt8" style={{ fontSize: 13 }}>
        Any reply counts, including a decline. You cannot buy Credits and your balance never goes below zero. If a friend lied and you do not have enough Credits, the rest comes off your next Credits.
      </p>
      <div className="lbl">Alerts and warnings</div>
      <p>
        When your Credits halve, you get an alert in your rôle. chat. It is not a strike. At zero you get Warning 1 and Ghost mode switches on. The second time at zero is Warning 2. The third time suspends your account for 3 months, and your Credits and badge reset. The Help center stays open for appeals.
      </p>
      <div className="lbl">Ghost mode</div>
      <p>Not hiring right now? Switch it on. You take no Credit penalties while it is on, and you drop out of Discovery. Chats keep working. The 15 day clock on requests keeps running.</p>
      <div className="lbl">Your badge</div>
      <p>Your badge follows your Credits. Candidates see it on every card and profile.</p>
      {REP_TIERS.map((t, i) => {
        const nx = REP_TIERS[i + 1];
        return (
          <div key={t[1]} className="lg" style={i === here ? { background: 'var(--clay-tint)', borderRadius: 8, paddingLeft: 10, paddingRight: 10 } : undefined}>
            <div>
              {t[1]}
              {i === here ? ' · you are here' : ''}
            </div>
            <div className="a">{nx ? t[0] + ' to ' + (nx[0] - 1) : t[0] + '+'}</div>
          </div>
        );
      })}
      <GotIt />
    </>
  );
}

export function BadgeModal({ arg }: ModalProps) {
  const role = useRole();
  const c = useApp((s) => findProfile(s, String(arg ?? '')) || s.companies[0]);
  const n = COMPANY_CREDITS[c.id] ?? 0;
  const t = repTier(n);
  const b = COMPANY_CREDIT_BREAKDOWN[c.id] || [1, 0, 0, 0, 0, 0, 0, 0, 0];
  const rows: Array<[string, number, number]> = [
    ['Company profile completed', b[0], 5],
    ['Replied within 24 hours', b[1], 2],
    ['Replied in 24 to 48 hours', b[2], 1],
    ['Interview outcome recorded', b[3], 3],
    ['Friends who verified', b[4], 2],
    ['Reply in 48 to 60 hours', b[5], -1],
    ['Reply after 60 hours', b[6], -3],
    ['No reply by 15 days', b[7], -3],
    ['Friend found lying', b[8], -3],
  ];
  const shown = rows.filter((r) => r[1] !== 0);
  const total = shown.reduce((a, r) => a + r[1] * r[2], 0);
  return (
    <>
      <h2>
        {c.name} · <em>{t.name}</em>
      </h2>
      <div className="ss">The badge follows the live Credit balance. Bad behaviour lowers it.</div>
      <div className="ccard">
        <div className="eyebrow row" style={{ gap: 8 }}>
          <CoinIcon size={20} />
          Credits
        </div>
        <div className="big mt8">{n}</div>
      </div>
      <div className="lbl">Where these Credits came from</div>
      {shown.map(([label, count, each]) => {
        const v = count * each;
        return (
          <div className="lg" key={label}>
            <div>
              {label}
              {label !== 'Company profile completed' && <span className="muted"> x{count}</span>}
            </div>
            <div className={'a ' + (v < 0 ? 'neg' : 'pos')}>
              {v > 0 ? '+' : ''}
              {v}
            </div>
          </div>
        );
      })}
      <div className="lg tot">
        <div>Total</div>
        <div className="a pos">{total}</div>
      </div>
      {role !== 'candidate' &&
        (t.next ? (
          <p className="mt12">
            {t.left} more Credits to reach <b>{t.next}</b> at {t.to}.
          </p>
        ) : (
          <p className="mt12">This is the highest badge.</p>
        ))}
      <p className="muted mt8" style={{ fontSize: 13 }}>
        Sample figures for this mockup.
      </p>
      <GotIt />
    </>
  );
}

export function FitModal({ arg }: ModalProps) {
  const role = useRole();
  const x = useApp((s) => findProfile(s, String(arg ?? '')) || deckOf(s, role)[0] || s.companies[0]);
  return (
    <>
      <h2>
        Why <em>{x.fit}%</em>
      </h2>
      <div className="ss">{x.name} fits on 4 of 6 checks fully and 2 in part. Every point comes from details both sides shared.</div>
      {FIT_FACTORS.map(([label, max]) => {
        const got = Math.round((max * x.fit) / 100);
        return (
          <div className="mt12" key={label}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span>{label}</span>
              <b>
                {got} of {max}
              </b>
            </div>
            <div className="bar mt4">
              <i style={{ width: Math.round((got / max) * 100) + '%' }} />
            </div>
          </div>
        );
      })}
      <div className="note mt16" style={{ background: 'var(--clay-tint)', color: 'var(--clay)' }}>
        This score is a guide and can be wrong. It ranks people and never rejects anyone. Disability, gender and date of birth are never part of it. Do not use it as the only basis for a hiring decision.
      </div>
      <button className="btn ink full mt20" onClick={closeModal}>
        Got it
      </button>
    </>
  );
}

/** A job description of the company being viewed. */
export function JdModal() {
  const role = useRole();
  const j = useApp((s) => s.roles[s.jd]);
  const pid = useApp((s) => s.pid);
  const peer = useApp((s) => s.peer);
  const co = useApp((s) => {
    const p = findProfile(s, pid);
    return p && isCompany(s, p) ? p : s.companies[0];
  });
  const ghost = useApp((s) => s.ghostE) && co.id === 'meraki';
  const sameKind = !!peer && peer === co.id && role === 'employer';
  if (!j) return null;
  return (
    <>
      <h2>{j[0]}</h2>
      <div className="ss">
        {j[1]} · {j[2]}
      </div>
      <div className="lbl">What the rôle covers</div>
      <p style={{ whiteSpace: 'pre-line' }}>{j[3]}</p>
      <div className="lbl">What is expected</div>
      <p style={{ whiteSpace: 'pre-line' }}>{j[4]}</p>
      {role === 'candidate' ? (
        <>
          {!sameKind && <RequestActions id={co.id} className="mt20" disabled={ghost} full />}
          <button className="btn line full mt8" onClick={closeModal}>
            Close
          </button>
        </>
      ) : (
        <button className="btn ink full mt20" onClick={closeModal}>
          Close
        </button>
      )}
    </>
  );
}

export function CaseModal({ arg }: ModalProps) {
  const c = PROJECTS[Number(arg) || 0] || PROJECTS[0];
  const det: Array<[string, string]> = [
    ['The problem', 'Users dropped off in the first minute. The old flow asked for too much before showing any value.'],
    ['My role', 'Led research and design across four weeks, working with one product manager and two engineers.'],
    ['The result', c[1]],
  ];
  return (
    <>
      <h2>{c[0]}</h2>
      <div className="ss">{c[2]} · Case study</div>
      <div className="row wrapr" style={{ gap: 8, marginBottom: 6 }}>
        <span className="badge ok">
          <Icon name="check" size={13} />
          Confirmed by the client
        </span>
      </div>
      {det.map(([l, t]) => (
        <div key={l}>
          <div className="lbl mt16">{l}</div>
          <p className="p-text mt4" style={{ fontSize: 14.5 }}>
            {t}
          </p>
        </div>
      ))}
      <button className="btn clay full mt20" onClick={closeModal}>
        Close
      </button>
    </>
  );
}

export function ReportModal() {
  return (
    <>
      <h2>
        Report this <em>account</em>
      </h2>
      <div className="ss">Tell us what happened. Our team reviews every report.</div>
      {['Asked for money or a fee', 'Profile or company seems fake', 'Abusive or inappropriate behaviour', 'Something else'].map((o) => (
        <button
          key={o}
          className="opt"
          style={{ background: '#fff', padding: '16px 20px', marginBottom: 10 }}
          onClick={() => {
            closeModal();
            toast('Reported. This account is frozen for 24 hours.', 'Our team reviews it within that time.');
          }}
        >
          <div className="t" style={{ fontSize: 15 }}>
            {o}
          </div>
        </button>
      ))}
    </>
  );
}
