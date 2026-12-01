'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { BackLink } from '@/components/ui/BackLink';
import { useSession } from '@/store/session-store';
import { FaceConsent, StepBar, startStep, useDoneSteps } from '@/features/onboarding/components/parts';
import { enterApp, limitText, submitVerification } from '@/features/onboarding/actions';
import { FOUNDER_KEYS } from '@/features/onboarding/lib/flow';

const STAGES: Array<[string, string, string]> = [
  ['Identity verification', 'Face scan + DigiLocker', 'Start'],
  ['Company registration', 'Upload one registration document', 'Upload'],
  ['Domain live', 'We check your company domain is live', 'Check'],
  ['Work email', 'Confirm a mailbox on your domain', 'Confirm'],
];

/** Founder, no company yet: four stages. The app opens after any stage, with limits that grow. */
export default function FounderPage() {
  const done = useDoneSteps();
  const inApp = useSession((s) => s.status?.next_step === 'limited_access');
  const [busy, setBusy] = useState(false);

  let n = 0;
  while (n < 4 && done[FOUNDER_KEYS[n]]) n++;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };

  return (
    <div className="narrow">
      {inApp ? (
        <Link href={ROUTES.discover} className="link" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--on-ink-2)', marginBottom: 22 }}>
          <Icon name="back" size={18} />
          Back to the app
        </Link>
      ) : (
        <BackLink href={ROUTES.companyType} />
      )}
      <StepBar n={2} of={4} />
      <div className="eyebrow">Founder</div>
      <h1 className="h-l">
        Founder, <em className="c">no company yet</em>
      </h1>
      <p className="sub mt8">Verify in four stages. You can start using rôle. after any stage. Each stage unlocks more.</p>
      <div className="mt24" />
      {STAGES.map(([t, s, btn], i) => {
        const k = FOUNDER_KEYS[i];
        const lock = i > 0 && !done[FOUNDER_KEYS[i - 1]];
        return (
          <div key={k} className={'flst' + (done[k] ? ' done' : '') + (lock ? ' lock' : '')}>
            <div className="row" style={{ justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
              <div>
                <div className="t">
                  Stage {i + 1}. {t}
                </div>
                <div className="s">{s}</div>
                <div className="un">
                  <Icon name="star" size={13} /> Unlocks: <b>{limitText(i)}</b>
                </div>
              </div>
              {done[k] ? (
                <span className="badge ok">
                  <Icon name="check" size={13} />
                  Done
                </span>
              ) : (
                <button className="mini" disabled={lock} onClick={() => startStep(k)}>
                  {btn}
                </button>
              )}
            </div>
          </div>
        );
      })}
      <FaceConsent />
      {n >= 1 && n < 4 && (
        <div className="note mt16">
          <b>Stage {n} complete.</b> You can enter the app now with: {limitText(n - 1)}. Finish Stage {n + 1} any time to unlock {limitText(n).toLowerCase()}.
        </div>
      )}
      <div className="row mt24" style={{ gap: 12 }}>
        {n >= 1 && n < 4 && (
          <button className="btn clay" disabled={busy} onClick={() => run(() => enterApp(n, limitText(n - 1)))}>
            Enter the app with Stage {n} limits
          </button>
        )}
        {n === 4 && (
          <button className="btn clay" disabled={busy} onClick={() => run(submitVerification)}>
            Submit for full access
          </button>
        )}
        {n === 0 && (
          <button className="btn clay" disabled>
            Complete Stage 1 to enter
          </button>
        )}
      </div>
    </div>
  );
}
