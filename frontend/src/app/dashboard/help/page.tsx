import type { Metadata } from 'next';
import { Help } from '@/features/account/components/Help';

export const metadata: Metadata = { title: 'Help center' };

export default function Page() {
  return <Help />;
}
