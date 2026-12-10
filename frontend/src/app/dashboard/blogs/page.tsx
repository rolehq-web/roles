import type { Metadata } from 'next';
import { Blogs } from '@/features/blogs/components/Blogs';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { FEATURES } from '@/constants/features';

export const metadata: Metadata = { title: 'Blogs' };

export default function Page() {
  if (!FEATURES.blogs) redirect(ROUTES.discover);
  return <Blogs />;
}
