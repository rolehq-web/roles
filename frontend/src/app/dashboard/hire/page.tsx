import type { Metadata } from 'next';
import { Hire } from '@/features/celebrate/components/Hire';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { FEATURES } from '@/constants/features';

export const metadata: Metadata = { title: 'Hire announced' };

export default function Page() {
  if (!FEATURES.celebrations) redirect(ROUTES.discover);
  return <Hire />;
}
