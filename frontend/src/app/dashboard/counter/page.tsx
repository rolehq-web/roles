import type { Metadata } from 'next';
import { Counter } from '@/features/celebrate/components/Counter';

export const metadata: Metadata = { title: 'Live counter' };

export default function Page() {
  return <Counter />;
}
