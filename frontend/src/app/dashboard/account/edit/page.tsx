import type { Metadata } from 'next';
import { EditProfile } from '@/features/account/components/EditProfile';

export const metadata: Metadata = { title: 'Edit profile' };

export default function Page() {
  return <EditProfile />;
}
