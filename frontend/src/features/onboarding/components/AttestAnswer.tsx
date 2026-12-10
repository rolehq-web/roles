'use client';
import { Loader } from '@/components/ui/Loader';
import { useEffect, useState } from 'react';
import { onboardingService, type AttestationView } from '@/services/onboarding.service';
import { errMsg } from '@/services/api-client';

/** The page a freelancer's client opens from the email: "Did <name> work with you?" Yes / No, once. */
export function AttestAnswer({ token }: { token: string }) {
  const [view, setView] = useState<AttestationView | null>(null);
  const [msg, setMsg] = useState(token ? '' : 'This link is missing its code. Open it again from the email.');
  const [busy, setBusy] = useState(!!token);

  useEffect(() => {
    if (!token) return;
    let gone = false;
    void onboardingService.attestation(token).then((j) => {
      if (gone) return;
      if (j.code === 1 && j.data) setView(j.data);
      else setMsg(errMsg(j));
      setBusy(false);
    });
    return () => {
      gone = true;
    };
  }, [token]);

  const answer = async (a: 'yes' | 'no') => {
    setBusy(true);
    const j = await onboardingService.answerAttestation(token, a);
    setBusy(false);
    if (j.data) setView(j.data);
    setMsg(errMsg(j));
  };

  return (
    <div className="hero">
      <div className="aura" />
      <div className="narrow" style={{ width: 'min(100%,480px)', textAlign: 'left' }}>
        <h1 className="h-l">
          Confirm <em className="c">freelance work</em>
        </h1>
        <div className="panel mt24">
          {busy && !view && <Loader label="Loading…" />}
          {view && !view.answered && (
            <>
              <p style={{ fontSize: 17, marginTop: 0 }}>
                Hi {view.client_name}, did <b>{view.freelancer}</b> do freelance work for you?
              </p>
              <p className="sub" style={{ fontSize: 13.5 }}>
                They named you as a client while verifying their profile. Your answer goes only to our review team.
              </p>
              <div className="row mt16" style={{ gap: 12 }}>
                <button className="btn clay" disabled={busy} onClick={() => void answer('yes')}>
                  Yes, they worked for me
                </button>
                <button className="btn line" disabled={busy} onClick={() => void answer('no')}>
                  No
                </button>
              </div>
            </>
          )}
          {view?.answered && (
            <p style={{ marginTop: 0 }}>
              {view.status === 'verified'
                ? `You confirmed that ${view.freelancer} worked for you.`
                : `You said that ${view.freelancer} did not work for you.`}{' '}
              Thank you. You can close this page.
            </p>
          )}
          {msg && !view?.answered && (
            <p role="alert" style={{ fontSize: 13, marginTop: 12, color: 'var(--red-soft)' }}>
              {msg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
