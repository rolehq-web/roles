import type { Metadata } from 'next';
import { PostJobForm } from '@/features/jobs/components/PostJobForm';

export const metadata: Metadata = { title: 'Post a job' };

export default function PostJobPage() {
  return <PostJobForm />;
}
