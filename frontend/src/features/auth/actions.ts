'use client';
/* What happens after login / sign-up, and on logout. */
import type { AuthData } from '@/types/api';
import { useSession } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import { navigate } from '@/lib/navigation';
import { lsRemove } from '@/lib/storage';
import { ROUTES } from '@/constants/routes';
import { onboardingService } from '@/services/onboarding.service';
import { routeFor } from '@/features/onboarding/lib/flow';
import { useJobs } from '@/features/jobs/store';

/** Saves the session, loads the verification status and opens the screen the user is on. */
export async function afterAuth(d: AuthData, welcome: [string, string]) {
  // another account was logged in on this browser: forget its applied jobs
  const prev = useSession.getState().user;
  if (prev && prev.id !== d.user.id) useJobs.getState().clearPersonal();
  useSession.getState().setAuth(d);
  const j = await onboardingService.status();
  if (j.code === 1 && j.data) useSession.getState().setStatus(j.data);
  navigate(routeFor(j.code === 1 ? j.data : d));
  toast(welcome[0], welcome[1]);
  void useJobs.getState().loadPersonal();
  useJobs.getState().takePendingApply();
}

/** Reloads the verification status (on app start and after each step). */
export async function refreshStatus() {
  const j = await onboardingService.status();
  if (j.code === 1 && j.data) useSession.getState().setStatus(j.data);
  return j;
}

export function logout() {
  useSession.getState().logout();
  useJobs.getState().clearPersonal();
  lsRemove('role_verify_pending');
  navigate(ROUTES.home);
}
