'use client';
import { useEffect } from 'react';
import { useSession } from '@/store/session-store';
import { useApp, handleRealtime, refreshMatching, syncChats } from '@/store/app-store';
import { useJobs } from '@/features/jobs/store';
import { startRealtime, type MatchingList, type RealtimeEvent } from '@/services/realtime';

/** Several matching:changed events close together (a burst of swipes) load each list only once, this long after. */
const MATCHING_WAIT_MS = 2000;

/** Keeps the real-time socket open while the user is signed in to the app (used by the dashboard layout).
    Chat events go to handleRealtime at once; matching:changed events are gathered and load only the lists named. */
export function useRealtime() {
  const token = useSession((s) => s.token);
  useEffect(() => {
    if (!token) return;
    const waiting = new Set<MatchingList>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let connectedBefore = false;

    const loadLater = (lists: MatchingList[]) => {
      lists.forEach((l) => waiting.add(l));
      clearTimeout(timer);
      timer = setTimeout(() => {
        const lists = [...waiting];
        waiting.clear();
        void refreshMatching(lists.filter((l) => l !== 'applied'));
        if (lists.includes('applied')) void useJobs.getState().loadApplied();
      }, MATCHING_WAIT_MS);
    };

    const onEvent = (e: RealtimeEvent) => {
      if (e.type === 'matching:changed') return loadLater(e.lists);
      // back after a drop: requests and matches may have changed meanwhile (not on the first connection: the
      // screens load everything themselves)
      if (e.type === 'ready') {
        // the first connection: the chat list was just loaded below, nothing to catch up on
        if (!connectedBefore) {
          connectedBefore = true;
          return;
        }
        loadLater(['received', 'sent', 'matches']);
      }
      handleRealtime(e);
    };

    // the chat list on every app screen (the unread counter on Chat in the side menu), once at the start
    void syncChats();

    const stop = startRealtime({
      onEvent,
      onStatus: (on) => useApp.getState().set((d) => void (d.live.realtime = on)),
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [token]);
}
