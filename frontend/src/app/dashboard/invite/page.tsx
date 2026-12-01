import type { Metadata } from 'next';
import { Invite } from '@/features/account/components/Invite';

export const metadata: Metadata = { title: 'Invite a friend' };

export default function Page() {
  return <Invite />;
}
