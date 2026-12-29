'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { errMsg } from '@/services/api-client';
import { onboardingService } from '@/services/onboarding.service';
import { useSession } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import { routeFor } from '../lib/flow';
import { forgetIdentity, pendingIdentity } from '../lib/identity-session';

/**
 * Back from DigiLocker: asks the backend whether the Aadhaar was really shared, then returns to the verification
 * steps. Whatever DigiLocker adds to the address is ignored: only the backend's answer counts.
 */
export function IdentityReturn() {
  const router = useRouter();
  const setStatus = useSession((s) => s.setStatus);
  const back = useSession((s) => routeFor(s.status));
  const [err, setErr] = useState('');
  const started = useRef(false); // React runs effects twice in development: one check is enough

  const check = useCallback(async () => {
    const session = pendingIdentity();
    if (!session) return setErr('We could not find a DigiLocker verification to finish. Please start the identity step again.');
    setErr('');
    const j = await onboardingService.identityComplete(session);
    if (j.code !== 1 || !j.data) return setErr(errMsg(j));
    forgetIdentity();
    setStatus(j.data);
    toast('Identity verified');
    router.replace(routeFor(j.data));
  }, [router, setStatus]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void check();
  }, [check]);

  return (
    <div className="narrow">
      <div className="eyebrow">Identity</div>
      <h1 className="h-l">{err ? <>Not verified <em className="c">yet</em></> : <>Checking with <em className="c">DigiLocker</em></>}</h1>
      {err ? (
        <>
          <div className="warn mt24" role="alert" style={{ display: 'block' }}>
            {err}
          </div>
          <div className="row mt24">
            <button className="btn clay" onClick={() => void check()}>
              Check again
            </button>
            <Link className="btn line" href={back}>
              Back to your steps
            </Link>
          </div>
        </>
      ) : (
        <p className="sub mt8" aria-live="polite">
          This takes a few seconds. Please keep this page open.
        </p>
      )}
    </div>
  );
}
