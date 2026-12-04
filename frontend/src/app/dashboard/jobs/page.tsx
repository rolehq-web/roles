import type { Metadata } from 'next';
import { AppJobs } from '@/features/jobs/components/AppJobs';

export const metadata: Metadata = { title: 'Jobs' };

export default function AppJobsPage() {
  return <AppJobs />;
}
