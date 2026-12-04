'use client';
import { useEffect } from 'react';
import { useSession } from '@/store/session-store';
import { useApp, syncMatching } from '@/store/app-store';

/** Loads Discover / Requests / Matches from the backend when a screen opens. true once loaded for this role. */
export function useMatchingSync() {
  const role = useSession((s) => s.role);
  const signedIn = useSession((s) => !!s.token);
  useEffect(() => {
    if (signedIn) void syncMatching();
  }, [role, signedIn]);
  return useApp((s) => s.live.loaded[role]);
}
