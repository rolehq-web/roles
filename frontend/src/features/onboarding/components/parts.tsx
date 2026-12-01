'use client';
/* Building blocks of the verification screens. */
import { useMemo, useState, type ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useSession } from '@/store/session-store';
import { openModal, toast } from '@/store/ui-store';
import { doneSteps, IDENTITY_KEYS, type StepKey } from '../lib/flow';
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

/** Open the pop-up of a step. Identity steps need the face-match consent first. */
export function startStep(k: StepKey) {
  if (IDENTITY_KEYS.indexOf(k) >= 0 && !useSession.getState().faceOk) {
    toast('Tick the face match consent first.', 'It is a separate consent from the Terms.');
    return;
  }
  openModal('verify', k);
}

/** One verification step: title, what is needed, and its button or a "Verified" badge. */
export function VerifyRow({ k, title, sub, btn, after }: { k: StepKey; title: string; sub: ReactNode; btn: string; after?: StepKey }) {
  const done = useDoneSteps();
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

export function FaceConsent() {
  const faceOk = useSession((s) => s.faceOk);
  const setFaceOk = useSession((s) => s.setFaceOk);
  return (
    <label className="cm-chk" style={{ margin: '14px 0 4px', alignItems: 'flex-start' }}>
      <input type="checkbox" checked={faceOk} onChange={(e) => setFaceOk(e.target.checked)} style={{ marginTop: 3 }} />
      <span>I agree to a live face match. rôle. compares the photo from DigiLocker with my face at this moment, then deletes the live image. This consent is separate from the Terms.</span>
    </label>
  );
}

export function ResultBar({ children }: { children: ReactNode }) {
  return (
    <div className="resbar">
      <div className="t">Verified or waitlisted</div>
      <div className="s">{children}</div>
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
