import type { Metadata } from 'next';
import { Invite } from '@/features/account/components/Invite';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { FEATURES } from '@/constants/features';

export const metadata: Metadata = { title: 'Invite a friend' };

export default function Page() {
  if (!FEATURES.invite) redirect(ROUTES.discover);
  return <Invite />;
}
