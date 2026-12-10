import type { Metadata } from 'next';
import { Counter } from '@/features/celebrate/components/Counter';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { FEATURES } from '@/constants/features';

export const metadata: Metadata = { title: 'Live counter' };

export default function Page() {
  if (!FEATURES.celebrations) redirect(ROUTES.discover);
  return <Counter />;
}
