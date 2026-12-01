'use client';
import type { ReactNode } from 'react';
import { BackLink } from '@/components/ui/BackLink';
import type { StepKey } from '../lib/flow';
import { FaceConsent, ResultBar, StepBar, SubmitButton, VerifyRow } from './parts';

export interface StepDef {
  k: StepKey;
  title: string;
  sub: ReactNode;
  btn: string;
}

/** A verification screen: steps in order (each opens after the one before), consent, result note and Submit. */
export function StepsScreen({ back, eyebrow, title, steps, result }: { back: string; eyebrow: string; title: ReactNode; steps: StepDef[]; result: string }) {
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
      <FaceConsent />
      <ResultBar>{result}</ResultBar>
      <div className="mt24">
        <SubmitButton keys={steps.map((s) => s.k)} />
      </div>
    </div>
  );
}
