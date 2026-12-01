'use client';
import { usePathname } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { ROUTES } from '@/constants/routes';
import { useRole } from '@/store/session-store';
import { useUi } from '@/store/ui-store';
import { pageTitle } from '@/features/app/nav';
import { DiscoverTopbar, Topbar } from './Topbar';
import { BackButton } from './BackButton';
import { VerificationBanner, useVerifiedBadgeMoment } from '@/features/onboarding/components/VerificationBanner';

/** Puts the right top bar above each app page and keeps the Back history. */
export function AppFrame({ children }: { children: ReactNode }) {
  const path = usePathname();
  const role = useRole();
  const pushHistory = useUi((s) => s.pushHistory);
  const canGoBack = useUi((s) => s.history.length > 1);

  useEffect(() => pushHistory(path), [path, pushHistory]);
  useVerifiedBadgeMoment();

  if (path === ROUTES.discover)
    return (
      <>
        <DiscoverTopbar />
        <VerificationBanner />
        {children}
      </>
    );
  const title = pageTitle(path, role);
  if (title == null)
    return (
      <>
        {canGoBack && <BackButton floating />}
        <VerificationBanner />
        {children}
      </>
    );
  return (
    <>
      <Topbar title={title} back={canGoBack} />
      <VerificationBanner />
      {children}
    </>
  );
}
