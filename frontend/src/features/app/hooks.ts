'use client';
import { useMemo } from 'react';
import { ME } from '@/constants/demo-data';
import { initials } from '@/lib/utils';
import { useSession } from '@/store/session-store';
import { useApp, deckOf, findProfile } from '@/store/app-store';

/** The logged-in user's name and initials (real account name when we have it). */
export function useMe() {
  const role = useSession((s) => s.role);
  const user = useSession((s) => s.user);
  const demo = ME[role];
  const name = user?.full_name || demo.name;
  return { role, name, ini: user?.full_name ? initials(user.full_name) : demo.ini, line: demo.line, menu: demo.menu, invite: demo.invite };
}

/** Cards still to swipe on Discover. */
export function useDeck() {
  const role = useSession((s) => s.role);
  const seen = useApp((s) => s.seen);
  const people = useApp((s) => s.people);
  const companies = useApp((s) => s.companies);
  const ghostE = useApp((s) => s.ghostE);
  return useMemo(() => deckOf(useApp.getState(), role), [role, seen, people, companies, ghostE]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useProfile(id: string | null | undefined) {
  const people = useApp((s) => s.people);
  const companies = useApp((s) => s.companies);
  return useMemo(() => findProfile({ people, companies }, id), [people, companies, id]);
}
