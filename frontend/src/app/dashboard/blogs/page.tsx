import type { Metadata } from 'next';
import { Blogs } from '@/features/blogs/components/Blogs';

export const metadata: Metadata = { title: 'Blogs' };

export default function Page() {
  return <Blogs />;
}
