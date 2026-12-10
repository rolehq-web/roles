'use client';
/* "Write your card" (Do it yourself): the job seeker fills in their profile card by hand in five sections.
   Saving publishes the card (PUT /profile) and opens Discover. */
import { BackLink } from '@/components/ui/BackLink';
import { ROUTES } from '@/constants/routes';
import { StepBar } from '@/features/onboarding/components/parts';
import { ManualProfileForm } from '@/features/profile/components/ManualProfileForm';

export default function ProfileManualPage() {
  return (
    <div style={{ paddingTop: 8 }}>
      <div className="wrap mform" style={{ paddingBottom: 0 }}>
        <BackLink href={ROUTES.profileChoice} />
        <StepBar n={4} of={4} />
        <div className="eyebrow">Your profile</div>
        <h1 className="h-l">
          Write your <em className="c">card</em>
        </h1>
        <p className="sub mt8">Fill in what you can. Recruiters see your card after you send a request. Anything you add by hand shows as self-declared until you attach proof.</p>
      </div>
      <ManualProfileForm />
    </div>
  );
}
