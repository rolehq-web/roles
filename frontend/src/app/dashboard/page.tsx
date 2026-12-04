import type { Metadata } from 'next';
import { Discover } from '@/features/discover/components/Discover';

export const metadata: Metadata = { title: 'Discover' };

export default function DiscoverPage() {
  return <Discover />;
}
