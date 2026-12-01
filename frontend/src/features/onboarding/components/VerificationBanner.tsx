'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { lsRaw, lsRawSet } from '@/lib/storage';
import { useSession } from '@/store/session-store';

/**
 * Recruiters: the first time the app sees their documents passed the check (verification.status = verified),
 * it opens the "Badge unlocked — verified recruiter" screen. Once per user in this browser.
 */
export function useVerifiedBadgeMoment() {
  const router = useRouter();
  const role = useSession((s) => s.status?.role);
  const verified = useSession((s) => s.status?.verification?.status === 'verified');
  const userId = useSession((s) => s.user?.id);

  useEffect(() => {
    if (role !== 'employer' || !verified || !userId) return;
    const key = `role_verified_badge_seen_${userId}`;
    if (lsRaw(key)) return;
    lsRawSet(key, String(Date.now()));
    router.push(`${ROUTES.tier}?badge=verified`);
  }, [role, verified, userId, router]);
}

/** "Checked by" date of the documents (Submit + 7 days, from the backend). */
export function verificationDue(due: string | null | undefined): string {
  const d = due ? new Date(due) : new Date(Date.now() + 7 * 864e5);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Shown at the top of every app page while the documents are being checked (up to 7 days after Submit).
 * The user can use the app meanwhile; if the check fails, the account can no longer use it.
 */
export function VerificationBanner() {
  const verification = useSession((s) => s.status?.verification);
  if (verification?.status !== 'pending') return null;
  const late = verification.due_at && new Date(verification.due_at).getTime() < Date.now();
  return (
    <div className="wrap" style={{ paddingBottom: 0 }}>
      <div className="note" role="status" style={{ background: 'rgba(180,109,57,.16)', color: 'var(--sand)' }}>
        <b>We are checking your documents.</b>{' '}
        {late
          ? 'This is taking a little longer than usual. You can keep using rôle. meanwhile.'
          : `It takes up to 7 days (by ${verificationDue(verification.due_at)}). You can use rôle. as normal until then.`}{' '}
        <span style={{ color: 'var(--red-soft)' }}>If verification fails, you will no longer be able to use rôle.</span>
      </div>
    </div>
  );
}
