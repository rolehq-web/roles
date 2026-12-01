import type { Metadata } from 'next';
import { Tier } from '@/features/celebrate/components/Hire';

export const metadata: Metadata = { title: 'Badge unlocked' };

/** ?badge=verified → the Verified badge (shown once when a recruiter's documents pass the check). */
export default async function Page({ searchParams }: { searchParams: Promise<{ badge?: string }> }) {
  const { badge } = await searchParams;
  return <Tier verified={badge === 'verified'} />;
}
