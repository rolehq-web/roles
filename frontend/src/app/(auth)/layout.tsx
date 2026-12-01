import { Shell } from '@/components/layout/Shell';

/** Login and sign-up: full-screen, no side menu. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <Shell publicFlow>{children}</Shell>;
}
