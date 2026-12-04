'use client';
/* "Write your card": the job seeker fills in their profile card by hand (or what the documents didn't give).
   The same editor as Edit profile: saving publishes the card (PUT /profile) and opens Discover. */
import Link from 'next/link';
import { ROUTES } from '@/constants/routes';
import { StepBar } from '@/features/onboarding/components/parts';
import { SeekerProfileEditor } from '@/features/profile/components/SeekerProfileEditor';

export default function ProfileManualPage() {
  return (
    <div style={{ paddingTop: 8 }}>
      <div className="wrap" style={{ maxWidth: 1000, paddingBottom: 0 }}>
        <StepBar n={4} of={4} />
        <div className="eyebrow">Your profile</div>
        <h1 className="h-l">
          Write your <em className="c">card</em>
        </h1>
        <p className="sub mt8">
          Fill in what you can. Recruiters see your card after a request. Anything you add by hand shows as self-declared until you attach proof.{' '}
          <Link className="link" href={ROUTES.profileChoice}>
            Back
          </Link>
        </p>
      </div>
      <SeekerProfileEditor onboarding />
    </div>
  );
}
