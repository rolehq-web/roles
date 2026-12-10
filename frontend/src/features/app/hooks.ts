'use client';
import { useMemo } from 'react';
import { initials } from '@/lib/utils';
import { useSession } from '@/store/session-store';
import { useApp, deckOf, findProfile } from '@/store/app-store';

/** The logged-in user's name and initials, from the account (nothing made up while it loads). */
export function useMe() {
  const role = useSession((s) => s.role);
  const user = useSession((s) => s.user);
  const name = user?.full_name || '';
  return { role, name, ini: name ? initials(name) : '', menu: role === 'candidate' ? 'Job seeker' : 'Recruiter', invite: user ? 'u' + user.id : '' };
}

/** Cards still to swipe on Discover (`all` = without the Filters pop-up's picks). */
export function useDeck(all = false) {
  const role = useSession((s) => s.role);
  const seen = useApp((s) => s.seen);
  const people = useApp((s) => s.people);
  const companies = useApp((s) => s.companies);
  const deck = useApp((s) => s.live.deck);
  // the Filters pop-up narrows the deck
  const filt = useApp((s) => s.filt);
  const fadd = useApp((s) => s.fadd);
  const sal = useApp((s) => s.sal);
  return useMemo(() => deckOf(useApp.getState(), role, all), [role, all, seen, people, companies, deck, filt, fadd, sal]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useProfile(id: string | null | undefined) {
  const people = useApp((s) => s.people);
  const companies = useApp((s) => s.companies);
  return useMemo(() => findProfile({ people, companies }, id), [people, companies, id]);
}
