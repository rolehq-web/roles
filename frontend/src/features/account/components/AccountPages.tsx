'use client';
/* Smaller account screens: verification, resumes, hide and block, manage account, warnings. */
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { useRole, useSession } from '@/store/session-store';
import { openModal, toast } from '@/store/ui-store';
import { useApp } from '@/store/app-store';

const Verified = () => (
  <span className="badge ok">
    <Icon name="check" size={13} />
    Verified
  </span>
);

function VRow({ t, s, right }: { t: string; s: string; right?: React.ReactNode }) {
  return (
    <div className="vrow">
      <div>
        <div className="t">{t}</div>
        <div className="s">{s}</div>
      </div>
      {right}
    </div>
  );
}

export function VerificationSummary() {
  const cand = useRole() === 'candidate';
  const rows: Array<[string, string]> = cand
    ? [
        ['Institution verification', 'ID card, bonafide letter, or graduation certificate'],
        ['Identity match', 'Through DigiLocker'],
        ['Employment check', '3 payslips or receipts, or an employment letter (with stamp)'],
        ['Resume + docs', 'Resume checked against proof and certificates'],
      ]
    : [
        ['Registration proof', '1 doc for OPC, 2 for Pvt Ltd/LLP'],
        ['Identity verification', 'Through DigiLocker'],
      ];
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      {rows.map(([t, s]) => (
        <VRow key={t} t={t} s={s} right={<Verified />} />
      ))}
      <div className="note mt8">
        Documents are deleted within 2 to 5 days of checking. Only the result stays. Your verification never expires. If a check is unclear, a person on our team reviews it, and you can appeal in the Help center.
      </div>
    </div>
  );
}

export function Resumes() {
  const resumes = useApp((s) => s.resumes);
  const set = useApp((s) => s.set);
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      <p className="sub" style={{ marginBottom: 20 }}>
        Keep one resume per kind of rôle. When you reply to a recruiter you choose which one they see.
      </p>
      {resumes.map((r, i) => (
        <div className="vrow" key={r.n}>
          <div className="row">
            <span style={{ color: 'var(--clay)' }}>
              <Icon name="file" size={24} />
            </span>
            <div>
              <div className="t">{r.n}</div>
              <div className="s">{r.m}</div>
              <div className="tags mt8">
                {r.tags.map((t) => (
                  <span key={t} className="tag" style={{ fontSize: 12, padding: '3px 11px' }}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
          {r.def ? (
            <span className="badge ok">Default</span>
          ) : (
            <button className="mini" onClick={() => set((d) => d.resumes.forEach((x, k) => (x.def = k === i)))}>
              Make default
            </button>
          )}
        </div>
      ))}
      <UploadTile t="Upload a new resume" s="PDF, up to 5 MB. Give it a name so it is easy to tell apart." />
    </div>
  );
}

/** Dashed "upload" tile (uploads are not built yet). */
export function UploadTile({ t, s }: { t: string; s: string }) {
  return (
    <button
      className="vrow"
      style={{ width: '100%', border: '2px dashed var(--clay-light)', background: 'transparent', color: 'var(--sand)', justifyContent: 'center', textAlign: 'center' }}
      onClick={() => toast('Upload is simulated in this mockup')}
    >
      <div>
        <div className="t">{t}</div>
        <div className="s" style={{ color: 'var(--on-ink-2)' }}>
          {s}
        </div>
      </div>
    </button>
  );
}

export function HideAndBlock() {
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      <div className="panel">
        <div className="fld" style={{ margin: 0 }}>
          <label htmlFor="hideq">Search a person or company</label>
          <input id="hideq" placeholder="Search to hide" />
        </div>
      </div>
      <div className="vrow mt16">
        <div>
          <div className="t">Supari Studios</div>
          <div className="s">Content studio</div>
        </div>
        <span className="badge red">Hidden</span>
      </div>
    </div>
  );
}

export function ManageAccount() {
  const user = useSession((st) => st.user);
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      <VRow
        t="Email"
        s={(user?.email || '') + (user && !user.email_verified ? ' · not confirmed yet' : '') + ' · used to log in and to reset your password'}
        right={
          <button className="btn line sm" onClick={() => openModal('changeemail')}>
            Change
          </button>
        }
      />
      <div className="mt12" />
      <VRow
        t="Phone"
        s={user ? `${user.country_code} ${user.mobile_number}` : ''}
        right={
          <button className="btn line sm" onClick={() => openModal('changephone')}>
            Change
          </button>
        }
      />
      <div className="mt12" />
      <VRow
        t="Delete account"
        s="Permanent. Your profile, documents and applications are removed, and your jobs are closed."
        right={
          <button className="btn sm" style={{ background: 'var(--red)', color: '#fff' }} onClick={() => openModal('delete')}>
            Delete
          </button>
        }
      />
      <div className="note mt12">Deleting your account does not end a suspension. Nobody can open a second account while one is suspended.</div>
    </div>
  );
}

type Notice = [string, string, Array<[string, string]>];

const SEEKER: Notice[] = [
  ['Warning 1 of 3', 'You have been inactive for 30 days', [['What triggered it', 'No swipe, reply, profile edit or application in 30 days.'], ['What we did', 'Ghost mode is now on. You are hidden from every deck. You can still log in and chat with your matches.'], ['What comes next', 'Switch Ghost mode off any time. If you then stay inactive for another 30 days, you get the next warning.']]],
  ['Warning 2 of 3', 'Another 30 days of no activity', [['What triggered it', 'You switched Ghost mode off and then did nothing for 30 more days.'], ['What we did', 'Ghost mode is on again.'], ['What comes next', 'A third warning suspends your account for 2 months.']]],
  ['Suspended for 2 months', 'Your account is suspended', [['What triggered it', 'A third warning after repeated inactivity.'], ['What this means', 'Your account is hidden and you cannot use the app. It is not erased. When the suspension ends, log in to the same account. Everything verified stays verified. You verify only what is new. Your Credits restart from zero.'], ['How long we keep it', 'We keep a suspended account for 2 years after the suspension ends, then erase it.']]],
];
const RECRUITER: Notice[] = [
  ['Alert, not a warning', 'Your Credits have halved', [['What triggered it', 'Your Credits dropped from 12 to 6, mostly from slow or missing replies.'], ['What we did', 'Sent this note to your rôle. chat: "Your Credits have halved. Not hiring right now? Switch on Ghost mode to protect the rest."'], ['What comes next', 'Reply to waiting candidates to earn Credits back, or switch on Ghost mode. This alert is not a strike.']]],
  ['Warning 1 of 3', 'Your Credits reached zero', [['What triggered it', 'Your Credits fell to 0.'], ['What we did', 'Ghost mode switched on by itself. You are hidden from Discovery, and candidates in your chats are told you are not hiring at the moment.'], ['What comes next', 'Switch Ghost mode off and keep replying. Ghost mode stops new penalties while it is on. If your Credits reach zero again, you get Warning 2.']]],
  ['Warning 2 of 3', 'Your Credits reached zero again', [['What triggered it', 'Your Credits fell to 0 for the second time.'], ['What we did', 'Ghost mode switched on again.'], ['What comes next', 'A third time at zero suspends your account for 3 months.']]],
  ['Suspended for 3 months', 'Your account is suspended', [['What triggered it', 'Your Credits reached zero for the third time.'], ['What this means', 'Your account is hidden and you cannot use the app, except the Help center. It is not erased. When the suspension ends, log in to the same account. Everything verified stays verified. Your Credits restart from zero and your badge restarts at Newcomer.'], ['How long we keep it', 'We keep a suspended account for 2 years after the suspension ends, then erase it.']]],
];

export function Warnings() {
  const router = useRouter();
  const cand = useRole() === 'candidate';
  const warnN = useApp((s) => s.warnN);
  const set = useApp((s) => s.set);
  const T = cand ? SEEKER : RECRUITER;
  const labels = cand ? ['Warning 1', 'Warning 2', 'Suspension'] : ['Alert', 'Warning 1', 'Warning 2', 'Suspension'];
  const n = Math.min(warnN, T.length);
  const [eb, title, rows] = T[n - 1];
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      <div className="seg">
        {labels.map((l, i) => (
          <button key={l} className={n === i + 1 ? 'on' : ''} onClick={() => set((d) => void (d.warnN = i + 1))}>
            {l}
          </button>
        ))}
      </div>
      <p className="muted mt12" style={{ fontSize: 13 }}>
        This is how each notice reads. It also arrives in your one way rôle. chat.
      </p>
      <div className="panel mt16">
        <div className="eyebrow">{eb}</div>
        <h1 className="h-m mt8">{title}</h1>
        {rows.map(([l, t]) => (
          <div className="mt16" key={l}>
            <div className="lbl">{l}</div>
            <p className="mt4" style={{ color: 'var(--sand)' }}>
              {t}
            </p>
          </div>
        ))}
        {!(!cand && n === 1) && (
          <>
            <div className="row mt24">
              <button className="btn clay" onClick={() => router.push(ROUTES.help)}>
                Appeal in the Help center
              </button>
            </div>
            <p className="muted mt12" style={{ fontSize: 13 }}>
              We answer appeals within 2 to 5 business days.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
