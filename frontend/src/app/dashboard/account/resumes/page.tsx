import type { Metadata } from 'next';
import { Resumes } from '@/features/account/components/AccountPages';

export const metadata: Metadata = { title: 'Resumes' };

export default function Page() {
  return <Resumes />;
}
