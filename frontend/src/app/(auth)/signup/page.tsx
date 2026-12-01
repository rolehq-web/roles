import type { Metadata } from 'next';
import { SignupForm } from '@/features/auth/components/SignupForm';
import { roleFromParam } from '@/features/auth/lib/role-param';

export const metadata: Metadata = { title: 'Create your account' };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const { as } = await searchParams;
  return <SignupForm roleParam={roleFromParam(as)} />;
}
