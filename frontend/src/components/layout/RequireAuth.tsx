'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { useSession } from '@/store/session-store';
import { refreshStatus } from '@/features/auth/actions';

/**
 * Shows its children only to a logged-in user (after the saved session is read).
 * Loads the user's verification status from the backend, then calls `check` so a layout
 * can send a user who belongs on another screen there (checked again whenever the status changes).
 */
export function RequireAuth({ children, check }: { children: ReactNode; check?: () => string | null }) {
  const router = useRouter();
  const hydrated = useSession((s) => s.hydrated);
  const token = useSession((s) => s.token);
  const status = useSession((s) => s.status);
  // the saved status may be old (e.g. verified on another device): wait for the server's
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    if (hydrated && !token) router.replace(ROUTES.login);
  }, [hydrated, token, router]);

  useEffect(() => {
    if (!hydrated || !token) return;
    let live = true;
    void refreshStatus().then(() => live && setFresh(true));
    return () => {
      live = false;
    };
  }, [hydrated, token]);

  useEffect(() => {
    if (!fresh || !token || !check) return;
    const to = check();
    if (to) router.replace(to);
  }, [fresh, token, status, check, router]);

  if (!hydrated || !token) return null;
  return <>{children}</>;
}
