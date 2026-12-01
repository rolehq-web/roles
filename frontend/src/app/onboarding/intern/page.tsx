import type { Metadata } from 'next';
import { ROUTES } from '@/constants/routes';
import { StepsScreen } from '@/features/onboarding/components/StepsScreen';

export const metadata: Metadata = { title: 'Verify: intern' };

export default function InternPage() {
  return (
    <StepsScreen
      back={ROUTES.candidateType}
      eyebrow="Intern"
      title={<em className="c">Intern</em>}
      steps={[
        { k: 'i1', title: 'Identity match', sub: 'DigiLocker + face scan', btn: 'Start' },
        { k: 'i3', title: 'Resume', sub: 'Upload your resume', btn: 'Upload' },
      ]}
      result="Result in 2–5 days"
    />
  );
}
