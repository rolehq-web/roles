'use client';
/* A recruiter's own Credits, from the server (GET /account/standing works them out from their replies and hiring
   outcomes; nothing is stored). Kept apart from reputation.ts, which the store imports. */
import { useEffect } from 'react';
import { useApp } from '@/store/app-store';
import { useRole } from '@/store/session-store';
import { accountService } from '@/services/account.service';

let loading: Promise<void> | null = null;

/** Asks the server once for everything on screen at the same time; a later call asks again (the number changes). */
export function loadMyRecruiterCredits(): Promise<void> {
  if (loading) return loading;
  loading = accountService
    .standing()
    .then((j) => {
      const total = j.code === 1 ? j.data?.credits?.total : undefined;
      if (total != null) useApp.getState().set((d) => void (d.recCredits = total));
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** The logged-in recruiter's Credits (0 until loaded). Loads them when the screen opens. */
export function useMyRecruiterCredits(): number {
  const role = useRole();
  const n = useApp((s) => s.recCredits);
  useEffect(() => {
    if (role === 'employer') void loadMyRecruiterCredits();
  }, [role]);
  return n;
}
