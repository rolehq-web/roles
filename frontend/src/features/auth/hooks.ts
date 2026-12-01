'use client';
import { useEffect } from 'react';
import type { Role } from '@/types/api';
import { useSession } from '@/store/session-store';

/** The role a page was opened for (?as=…), remembered in the session; falls back to the last one picked. */
export function usePageRole(fromParam: Role | null): Role {
  const role = useSession((s) => s.role);
  const setRole = useSession((s) => s.setRole);
  useEffect(() => {
    if (fromParam) setRole(fromParam);
  }, [fromParam, setRole]);
  return fromParam || role;
}
