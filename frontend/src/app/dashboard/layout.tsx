'use client';
import { useCallback } from 'react';
import { Shell } from '@/components/layout/Shell';
import { RequireAuth } from '@/components/layout/RequireAuth';
import { Sidebar } from '@/components/layout/app/Sidebar';
import { AppFrame } from '@/components/layout/app/AppFrame';
import { useSession } from '@/store/session-store';
import { routeFor } from '@/features/onboarding/lib/flow';
import { useRealtime } from '@/features/chat/hooks';

/** The app: side menu + top bar. Users still on the verification screens are sent back there. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  useRealtime(); // real-time chat socket, on every app screen (new messages and unread counts at once)
  const check = useCallback(() => {
    const st = useSession.getState().status;
    return st && st.is_steps === 1 ? routeFor(st) : null;
  }, []);
  return (
    <RequireAuth check={check}>
      <Shell side={<Sidebar />}>
        <AppFrame>{children}</AppFrame>
      </Shell>
    </RequireAuth>
  );
}
