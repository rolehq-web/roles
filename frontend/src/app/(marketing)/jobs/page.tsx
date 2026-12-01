import type { Metadata } from 'next';
import { JobsBrowser } from '@/features/jobs/components/JobsBrowser';

export const metadata: Metadata = { title: 'Jobs', description: 'Verified rôles across industries and locations.' };

type Search = Promise<{ tag?: string; saved?: string; co?: string }>;

/** Public jobs page. ?tag=white|blue|msme|div, ?saved=1 and ?co=<company> preset the filters. */
export default async function JobsPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  return <JobsBrowser key={JSON.stringify(q)} initial={{ tag: q.tag && q.tag !== 'all' ? q.tag : null, saved: q.saved === '1', co: q.co || null }} />;
}
