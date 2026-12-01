import type { Metadata } from 'next';
import { Warnings } from '@/features/account/components/AccountPages';

export const metadata: Metadata = { title: 'Warnings and suspension' };

export default function Page() {
  return <Warnings />;
}
