'use client';
import Link from 'next/link';
import { ROUTES } from '@/constants/routes';
import { BackLink } from '@/components/ui/BackLink';
import { StepBar, VerifyRow, useDoneSteps } from '@/features/onboarding/components/parts';

export default function InstitutionPage() {
  const done = useDoneSteps();
  return (
    <div className="narrow">
      <BackLink href={ROUTES.home} />
      <StepBar n={1} of={4} />
      <div className="eyebrow">Job seeker</div>
      <h1 className="h-l">
        Verify your <em className="c">institution</em>
      </h1>
      <div className="mt24" />
      <VerifyRow k="inst" title="Institution verification" sub="ID card, bonafide letter, or graduation certificate" btn="Upload" />
      <p className="muted mt12" style={{ fontSize: 13, color: 'var(--on-ink-3)' }}>
        Recruiters can optionally validate a candidate&apos;s university.
      </p>
      <div className="mt24">
        {done.inst ? (
          <Link className="btn clay" href={ROUTES.candidateType}>
            Continue
          </Link>
        ) : (
          <button className="btn clay" disabled>
            Continue
          </button>
        )}
      </div>
    </div>
  );
}
