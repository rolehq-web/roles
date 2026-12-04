'use client';
import { closeModal } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { verificationDue } from './VerificationBanner';

/** Shown once after Submit: the user can use the app while documents are checked. */
export function VerifyPendingModal() {
  const d = verificationDue(useSession.getState().status?.verification?.due_at);
  return (
    <>
      <h2>
        Documents <em>submitted</em>
      </h2>
      <div className="ss">Thank you. Your documents are now with our team.</div>
      <div className="lbl">How long it takes</div>
      <p>
        Checking your documents can take up to <b>7 days</b>. You should hear from us by <b>{d}</b>.
      </p>
      <div className="lbl">Until then</div>
      <p>You can use the app as normal while we check.</p>
      <div className="warn mt12">
        <b>If verification fails,</b> your account will be blocked and you will no longer be able to use the app.
      </div>
      <div className="row mt24">
        <button className="btn clay" onClick={closeModal}>
          Got it, start using the app
        </button>
      </div>
    </>
  );
}
