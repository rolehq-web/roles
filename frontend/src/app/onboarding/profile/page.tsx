import type { Metadata } from 'next';
import Link from 'next/link';
import { ROUTES } from '@/constants/routes';
import { StepBar } from '@/features/onboarding/components/parts';

export const metadata: Metadata = { title: 'Build your profile' };

export default function ProfileChoicePage() {
  return (
    <div className="narrow">
      <StepBar n={3} of={4} />
      <div className="eyebrow">Verified</div>
      <h1 className="h-l">
        Build your <em className="c">profile card</em>
      </h1>
      <p className="sub mt8" style={{ marginBottom: 28 }}>
        Your documents cleared. Choose how to fill in your profile. Both options are free.
      </p>
      <div className="card" style={{ border: '2px solid var(--clay)' }}>
        <span className="ribbon">Recommended</span>
        <div className="h-m mt12">Build it from my documents</div>
        <p className="sub mt8">We lay out your verified resume and qualifications into your card. It takes a few seconds. You can edit anything.</p>
        <Link className="btn clay mt16" href={ROUTES.profileAuto}>
          Build my profile
        </Link>
      </div>
      <div className="mt16" style={{ textAlign: 'center' }}>
        <Link className="link" style={{ color: 'var(--clay-light)' }} href={ROUTES.profileManual}>
          Do it myself
        </Link>
      </div>
      <div className="note mt16">Nothing is invented. Only what appears in your verified documents is used.</div>
    </div>
  );
}
