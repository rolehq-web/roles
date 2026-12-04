import type { Metadata } from 'next';
import { VerificationSummary } from '@/features/account/components/AccountPages';

export const metadata: Metadata = { title: 'Verification' };

export default function Page() {
  return <VerificationSummary />;
}
