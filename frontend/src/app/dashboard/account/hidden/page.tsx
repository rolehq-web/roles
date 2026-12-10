import type { Metadata } from 'next';
import { HideAndBlock } from '@/features/account/components/AccountPages';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { FEATURES } from '@/constants/features';

export const metadata: Metadata = { title: 'Hide and block' };

export default function Page() {
  if (!FEATURES.hideAndBlock) redirect(ROUTES.account);
  return <HideAndBlock />;
}
