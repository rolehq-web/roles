import type { Metadata } from 'next';
import { AttestAnswer } from '@/features/onboarding/components/AttestAnswer';

export const metadata: Metadata = { title: 'Confirm freelance work' };

/** A freelancer's client answers from the emailed link (no account needed). */
export default async function AttestPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <AttestAnswer token={token || ''} />;
}
