'use client';
/* Building blocks of the verification screens. */
import { useMemo, useState, type ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useSession } from '@/store/session-store';
import { openModal } from '@/store/ui-store';
import { doneSteps, stepOf, type StepKey } from '../lib/flow';
import { fmtSize } from '@/lib/utils';
import { submitVerification } from '../actions';

/** Which steps are done, from the backend status. */
export function useDoneSteps() {
  const status = useSession((s) => s.status);
  const role = useSession((s) => s.role);
  return useMemo(() => doneSteps(status, role), [status, role]);
}

export function StepBar({ n, of }: { n: number; of: number }) {
  return (
    <div className="stepbar">
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={i < n ? 'on' : ''} />
      ))}
    </div>
  );
}

/** Open the pop-up of a step. */
export function startStep(k: StepKey) {
  openModal('verify', k);
}

/**
 * After Submit (on "Build your profile"): a step as it was submitted, with the names of its files. A resume step can
 * still be replaced until the profile card is published (`replaceable`, from the backend).
 */
function SubmittedRow({ k, title, sub }: { k: StepKey; title: string; sub: ReactNode }) {
  const step = useSession((s) => stepOf(s.status, k));
  const files = step?.files || [];
  return (
    <div className="vrow">
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="t">{title}</div>
        <div className="s">{sub}</div>
        {files.length > 0 && (
          <ul className="vfiles">
            {files.map((f) => (
              <li key={f.id}>
                <Icon name="file" size={14} />
                <span>{f.name}</span>
                <em>{fmtSize(f.size_bytes)}</em>
              </li>
            ))}
          </ul>
        )}
      </div>
      {step?.replaceable ? (
        <button className="mini" onClick={() => startStep(k)}>
          Replace
        </button>
      ) : (
        <span className="badge ok">
          <Icon name="check" size={13} />
          {step?.status === 'verified' ? 'Verified' : 'Submitted'}
        </span>
      )}
    </div>
  );
}

/** One verification step: title, what is needed, and its button or a "Verified" badge. */
export function VerifyRow({ k, title, sub, btn, after, submitted }: { k: StepKey; title: string; sub: ReactNode; btn: string; after?: StepKey; submitted?: boolean }) {
  const done = useDoneSteps();
  if (submitted) return <SubmittedRow k={k} title={title} sub={sub} />;
  const locked = !!after && !done[after];
  return (
    <div className="vrow" style={locked ? { opacity: 0.5 } : undefined}>
      <div>
        <div className="t">{title}</div>
        <div className="s">{sub}</div>
      </div>
      {done[k] ? (
        <span className="badge ok">
          <Icon name="check" size={13} />
          Verified
        </span>
      ) : (
        <button className="mini" disabled={locked} onClick={() => startStep(k)}>
          {btn}
        </button>
      )}
    </div>
  );
}

/** What happens after Submit: straight into the app, documents checked within 7 days (no waitlist). */
export function ResultBar() {
  return (
    <div className="resbar">
      <div className="t">Use rôle. while we check</div>
      <div className="s">After you submit, you go straight into rôle. We check your documents within 7 days, and you can use the site the whole time.</div>
    </div>
  );
}

/** "Submit" at the bottom of a verification screen; enabled once every step is done. */
export function SubmitButton({ keys, label = 'Submit' }: { keys: StepKey[]; label?: string }) {
  const done = useDoneSteps();
  const [busy, setBusy] = useState(false);
  const ok = keys.every((k) => done[k]);
  return (
    <button
      className="btn clay"
      disabled={!ok || busy}
      onClick={async () => {
        setBusy(true);
        await submitVerification();
        setBusy(false);
      }}
    >
      {busy ? 'Submitting…' : label}
    </button>
  );
}

/** Large option button (pick a type). */
export function OptionButton({ title, onClick, className = 'opt' }: { title: string; onClick: () => void; className?: string }) {
  return (
    <button className={className} onClick={onClick}>
      <div className="t">{title}</div>
    </button>
  );
}
