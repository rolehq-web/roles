import type { Metadata } from 'next';
import { Tier } from '@/features/celebrate/components/Hire';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { FEATURES } from '@/constants/features';

export const metadata: Metadata = { title: 'Badge unlocked' };

/** ?badge=verified → the Verified badge (shown once when a recruiter's documents pass the check). */
export default async function Page({ searchParams }: { searchParams: Promise<{ badge?: string }> }) {
  const { badge } = await searchParams;
  // only the Verified badge is real for now (the Credit badges come with Credits)
  if (badge !== 'verified' && !FEATURES.celebrations) redirect(ROUTES.discover);
  return <Tier verified={badge === 'verified'} />;
}
