import type { Metadata } from 'next';
import { ManageAccount } from '@/features/account/components/AccountPages';

export const metadata: Metadata = { title: 'Manage account' };

export default function Page() {
  return <ManageAccount />;
}
