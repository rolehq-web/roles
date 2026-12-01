import type { Metadata } from 'next';
import { ROUTES } from '@/constants/routes';
import { StepsScreen } from '@/features/onboarding/components/StepsScreen';

export const metadata: Metadata = { title: 'Verify: freelancer' };

export default function FreelancerPage() {
  return (
    <StepsScreen
      back={ROUTES.candidateType}
      eyebrow="Freelancer"
      title={<em className="c">Freelancer</em>}
      steps={[
        { k: 'f3', title: 'Identity match', sub: 'DigiLocker + face scan', btn: 'Start' },
        { k: 'f1', title: 'Client attestation', sub: 'Enter client name + email. We email them directly; you are in CC.', btn: 'Send' },
        { k: 'f2', title: 'Case studies', sub: 'Attach your past work', btn: 'Attach' },
      ]}
      result="Result in 2–5 days"
    />
  );
}
