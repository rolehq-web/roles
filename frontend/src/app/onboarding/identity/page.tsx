import type { Metadata } from 'next';
import { IdentityReturn } from '@/features/onboarding/components/IdentityReturn';

export const metadata: Metadata = { title: 'Verify: identity' };

/** DigiLocker sends the user back here (backend constant.IDENTITY.RETURN_PATH). */
export default function IdentityReturnPage() {
  return <IdentityReturn />;
}
