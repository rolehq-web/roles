'use client';
import { BackLink } from '@/components/ui/BackLink';
import { ROUTES } from '@/constants/routes';
import { useSession } from '@/store/session-store';

const TYPE_PAGE: Record<string, string> = { full_time: ROUTES.fullTime, freelancer: ROUTES.freelancer, intern: ROUTES.intern };

/** "Build your profile": back to the documents submitted, to check them (and replace the resume if it was wrong). */
export function ProfileBack() {
  const type = useSession((s) => s.status?.candidate_type);
  const href = type ? TYPE_PAGE[type] : undefined;
  if (!href) return null;
  return <BackLink href={href} label="Back to my documents" />;
}
