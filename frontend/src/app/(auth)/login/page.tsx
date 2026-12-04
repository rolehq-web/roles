import type { Metadata } from 'next';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { roleFromParam } from '@/features/auth/lib/role-param';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const { as } = await searchParams;
  return <LoginForm roleParam={roleFromParam(as)} />;
}
