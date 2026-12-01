import type { Metadata } from 'next';
import { ROUTES } from '@/constants/routes';
import { StepsScreen } from '@/features/onboarding/components/StepsScreen';

export const metadata: Metadata = { title: 'Verify: registered company' };

export default function RegisteredCompanyPage() {
  return (
    <StepsScreen
      back={ROUTES.companyType}
      eyebrow="Registered company"
      title={
        <>
          Verify your <em className="c">company</em>
        </>
      }
      steps={[
        {
          k: 'co1',
          title: 'Upload registration proof',
          sub: (
            <>
              1 doc for OPC, 2 for Pvt Ltd/LLP
              <br />
              e.g. GST, Udyam, MSME, shop licence
            </>
          ),
          btn: 'Upload',
        },
        { k: 'co2', title: 'Identity verification', sub: 'Face scan + DigiLocker', btn: 'Start' },
      ]}
      result="Result in 2–5 business days"
    />
  );
}
