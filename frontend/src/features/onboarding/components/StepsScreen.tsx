'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { BackLink } from '@/components/ui/BackLink';
import { ROUTES } from '@/constants/routes';
import { useSession } from '@/store/session-store';
import type { StepKey } from '../lib/flow';
import { ResultBar, StepBar, SubmitButton, VerifyRow } from './parts';

export interface StepDef {
  k: StepKey;
  title: string;
  sub: ReactNode;
  btn: string;
}

/**
 * A verification screen: steps in order (each opens after the one before), what happens after Submit, and Submit.
 * After Submit (opened with Back from "Build your profile") it shows what was submitted, lets the job seeker replace
 * their resume until the card is published, and leads back to building the card.
 */
export function StepsScreen({ back, eyebrow, title, steps }: { back: string; eyebrow: string; title: ReactNode; steps: StepDef[] }) {
  const submitted = useSession((s) => s.status?.next_step === 'build_profile');
  const canReplace = useSession((s) => (s.status?.steps || []).some((x) => x.replaceable));
  if (submitted)
    return (
      <div className="narrow">
        <BackLink href={ROUTES.profileChoice} label="Back to Build your profile" />
        <StepBar n={2} of={4} />
        <div className="eyebrow">{eyebrow} · Submitted</div>
        <h1 className="h-l">{title}</h1>
        <p className="sub mt8" style={{ marginBottom: 24 }}>
          These are the documents you submitted. We are checking them now.
          {canReplace
            ? ' Uploaded the wrong resume? Replace it here. Your profile card is then built again from the new file.'
            : ' They can no longer be changed.'}
        </p>
        {steps.map((s) => (
          <VerifyRow key={s.k} k={s.k} title={s.title} sub={s.sub} btn={s.btn} submitted />
        ))}
        <div className="mt24">
          <Link className="btn clay" href={ROUTES.profileChoice}>
            Continue to Build your profile
          </Link>
        </div>
      </div>
    );
  return (
    <div className="narrow">
      <BackLink href={back} />
      <StepBar n={2} of={4} />
      <div className="eyebrow">{eyebrow}</div>
      <h1 className="h-l">{title}</h1>
      <div className="mt24" />
      {steps.map((s, i) => (
        <VerifyRow key={s.k} k={s.k} title={s.title} sub={s.sub} btn={s.btn} after={i ? steps[i - 1].k : undefined} />
      ))}
      <ResultBar />
      <div className="mt24">
        <SubmitButton keys={steps.map((s) => s.k)} />
      </div>
    </div>
  );
}
