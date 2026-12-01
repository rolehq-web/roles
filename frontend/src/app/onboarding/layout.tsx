'use client';
import { useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { Shell } from '@/components/layout/Shell';
import { RequireAuth } from '@/components/layout/RequireAuth';
import { useSession } from '@/store/session-store';
import { onboardingRedirect } from '@/features/onboarding/lib/flow';

/**
 * Verification screens: logged-in users only, full-screen.
 * The backend remembers the step each user is on (users.onboarding_step); a user who opens
 * any other verification page is sent to their own step, and a verified user to the app.
 */
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const check = useCallback(() => onboardingRedirect(useSession.getState().status, path), [path]);
  return (
    <Shell publicFlow>
      <RequireAuth check={check}>{children}</RequireAuth>
    </Shell>
  );
}
