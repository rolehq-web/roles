'use client';
import { useSession } from '@/store/session-store';
import { verificationDue } from './VerificationBanner';

/** Top of "Build your profile card": says where the document check is (pending up to 7 days, or verified). */
export function ProfileChoiceHead() {
  const v = useSession((s) => s.status?.verification);
  const verified = v?.status === 'verified';
  return (
    <>
      <div className="eyebrow">{verified ? 'Verified' : 'Submitted'}</div>
      <h1 className="h-l">
        Build your <em className="c">profile card</em>
      </h1>
      <p className="sub mt8" style={{ marginBottom: 28 }}>
        {verified ? (
          'Your documents are verified. '
        ) : (
          <>
            Your documents are with our team. We check them within 7 days{v?.due_at ? <> (by <b>{verificationDue(v.due_at)}</b>)</> : null}, and you
            can use rôle. the whole time.{' '}
          </>
        )}
        Choose how to fill in your profile. Both options are free.
      </p>
    </>
  );
}
