'use client';
import { ROUTES } from '@/constants/routes';
import { BackLink } from '@/components/ui/BackLink';
import { OptionButton, StepBar } from '@/features/onboarding/components/parts';
import { pickType } from '@/features/onboarding/actions';

export default function CompanyTypePage() {
  return (
    <div className="narrow">
      <BackLink href={ROUTES.home} />
      <StepBar n={1} of={4} />
      <div className="eyebrow">Recruiter</div>
      <h1 className="h-l">
        Verify your <em className="c">company</em>
      </h1>
      <p className="sub mt8" style={{ marginBottom: 28 }}>
        Choose type
      </p>
      <OptionButton title="Registered company" onClick={() => pickType('company', 'registered_company', ROUTES.registeredCompany)} />
      <OptionButton title="Founder" onClick={() => pickType('company', 'founder', ROUTES.founder)} />
    </div>
  );
}
