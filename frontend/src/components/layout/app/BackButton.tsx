'use client';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { useApp } from '@/store/app-store';
import { useRole } from '@/store/session-store';
import { useUi } from '@/store/ui-store';

/** "Back": first closes an open request, then goes to the previous app page (or Discover). */
export function BackButton({ floating }: { floating?: boolean }) {
  const router = useRouter();
  const role = useRole();
  const goBack = () => {
    const s = useApp.getState();
    if (s.reqOpen) return s.set((d) => void (d.reqOpen = null));
    if (location.pathname === ROUTES.requests && role === 'employer' && s.reqJob != null) return s.set((d) => void (d.reqJob = null));
    const prev = useUi.getState().popHistory();
    router.push(prev || ROUTES.discover);
  };
  return (
    <button className={floating ? 'bkb fl' : 'bkb'} aria-label="Back" onClick={goBack}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M15 6l-6 6 6 6" />
      </svg>
      Back
    </button>
  );
}
