import type { Metadata } from 'next';
import { Matches } from '@/features/matches/components/Matches';

export const metadata: Metadata = { title: 'Matches' };

export default function MatchesPage() {
  return <Matches />;
}
