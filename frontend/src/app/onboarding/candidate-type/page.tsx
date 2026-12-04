'use client';
import { ROUTES } from '@/constants/routes';
import { BackLink } from '@/components/ui/BackLink';
import { OptionButton, StepBar } from '@/features/onboarding/components/parts';
import { pickType } from '@/features/onboarding/actions';

export default function CandidateTypePage() {
  return (
    <div className="narrow">
      <BackLink href={ROUTES.institution} />
      <StepBar n={1} of={4} />
      <div className="eyebrow">Job seeker</div>
      <h1 className="h-l">
        Pick your <em className="c">type</em>
      </h1>
      <div className="mt24" />
      <OptionButton title="Full-time candidate" onClick={() => pickType('candidate', 'full_time', ROUTES.fullTime)} />
      <OptionButton title="Freelancer" onClick={() => pickType('candidate', 'freelancer', ROUTES.freelancer)} />
      <OptionButton title="Intern" onClick={() => pickType('candidate', 'intern', ROUTES.intern)} />
    </div>
  );
}
