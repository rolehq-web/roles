import type { Metadata } from 'next';
import { Hire } from '@/features/celebrate/components/Hire';

export const metadata: Metadata = { title: 'Hire announced' };

export default function Page() {
  return <Hire />;
}
