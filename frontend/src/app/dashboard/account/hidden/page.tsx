import type { Metadata } from 'next';
import { HideAndBlock } from '@/features/account/components/AccountPages';

export const metadata: Metadata = { title: 'Hide and block' };

export default function Page() {
  return <HideAndBlock />;
}
