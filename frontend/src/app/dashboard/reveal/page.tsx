import type { Metadata } from 'next';
import { Reveal } from '@/features/celebrate/components/Reveal';

export const metadata: Metadata = { title: 'Match' };

export default function Page() {
  return <Reveal />;
}
