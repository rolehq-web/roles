'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { lsRaw, lsRawSet } from '@/lib/storage';
import { useSession } from '@/store/session-store';
import { openModal } from '@/store/ui-store';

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
 * While the documents are being checked (up to 7 days after Submit): shown at the top of the app once per user in
 * this browser (closed with ×, gone on the next page). After that the (i) by the Credits coin opens it again
 * (VerificationInfoButton). The user can use the app meanwhile; if the check fails, the account can no longer use it.
 */
export function VerificationBanner() {
  const verification = useSession((s) => s.status?.verification);
  const userId = useSession((s) => s.user?.id);
  const pending = verification?.status === 'pending';
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!pending || !userId) return;
    const key = `role_verification_banner_seen_${userId}`;
    if (lsRaw(key)) return;
    lsRawSet(key, String(Date.now()));
    setShow(true);
  }, [pending, userId]);

  // full-height screens (the Discover table, the match reveal, the chat) give up this much height (--vbh, globals.css)
  const box = useRef<HTMLDivElement>(null);
  const open = show && pending;
  useLayoutEffect(() => {
    const el = box.current;
    if (!open || !el) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty('--vbh', el.offsetHeight + 'px'));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--vbh');
    };
  }, [open]);

  if (!open) return null;
  const late = verification?.due_at && new Date(verification.due_at).getTime() < Date.now();
  return (
    <div className="wrap" style={{ paddingBottom: 0 }} ref={box}>
      <div className="note" role="status" style={{ background: 'rgba(180,109,57,.16)', color: 'var(--sand)', position: 'relative', paddingRight: 44 }}>
        <button
          type="button"
          aria-label="Close"
          title="Close. Tap the (i) by your Credits to see this again"
          onClick={() => setShow(false)}
          style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, display: 'grid', placeItems: 'center', border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', opacity: 0.75 }}
        >
          <Icon name="x" size={16} />
        </button>
        <b>We are checking your documents.</b>{' '}
        {late
          ? 'This is taking a little longer than usual. You can keep using rôle. meanwhile.'
          : `It takes up to 7 days (by ${verificationDue(verification?.due_at)}). You can use rôle. as normal until then.`}{' '}
        <span style={{ color: 'var(--red-soft)' }}>If verification fails, you will no longer be able to use rôle.</span>
      </div>
    </div>
  );
}

/** The small (i) by the Credits coin while the documents are being checked: opens the warning again. */
export function VerificationInfoButton() {
  const pending = useSession((s) => s.status?.verification?.status === 'pending');
  if (!pending) return null;
  return (
    <button
      type="button"
      aria-label="We are checking your documents"
      title="We are checking your documents"
      onClick={(e) => {
        e.stopPropagation();
        openModal('verifypending');
      }}
      style={{ display: 'inline-grid', placeItems: 'center', width: 26, height: 26, flexShrink: 0, border: 0, borderRadius: '50%', background: 'transparent', color: 'inherit', cursor: 'pointer', opacity: 0.8 }}
    >
      <Icon name="info" size={18} />
    </button>
  );
}
