import type { Metadata } from 'next';
import { ROUTES } from '@/constants/routes';
import { StepsScreen } from '@/features/onboarding/components/StepsScreen';

export const metadata: Metadata = { title: 'Verify: full-time' };

export default function FullTimePage() {
  return (
    <StepsScreen
      back={ROUTES.candidateType}
      eyebrow="Full-time candidate"
      title={
        <>
          Full-time <em className="c">candidate</em>
        </>
      }
      steps={[
        { k: 'w2', title: 'Identity match', sub: 'DigiLocker + face scan', btn: 'Start' },
        { k: 'w1', title: 'Employment check', sub: '3 payslips or receipts, or an employment letter (with stamp)', btn: 'Upload' },
        { k: 'w3', title: 'Resume + docs', sub: 'Resume checked against proof and certificates', btn: 'Upload' },
      ]}
      result="Result in 2–5 days"
    />
  );
}
