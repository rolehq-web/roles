'use client';
import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { useRole } from '@/store/session-store';
import { useApp, findProfile, NOBODY } from '@/store/app-store';
import { useMatchingSync } from '@/features/matching/hooks';

/* Fixed SVG artwork of the envelope (no user data inside). */
const ENVELOPE_FRONT =
  '<defs><linearGradient id="evL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D9CDBE"/><stop offset="1" stop-color="#E4D9CB"/></linearGradient>' +
  '<linearGradient id="evR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#D6CABA"/><stop offset="1" stop-color="#E2D7C9"/></linearGradient>' +
  '<linearGradient id="evB" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#DED2C3"/><stop offset="1" stop-color="#E9E0D4"/></linearGradient></defs>' +
  '<path d="M0 0 L250 192 L0 365 Z" fill="url(#evL)"/><path d="M500 0 L250 192 L500 365 Z" fill="url(#evR)"/>' +
  '<path d="M0 365 L238 186 Q250 177 262 186 L500 365 Z" fill="url(#evB)" stroke="rgba(120,96,70,.12)" stroke-width="1.2" vector-effect="non-scaling-stroke"/>';

/** "You have been shortlisted": a sealed envelope that opens on click and slides the letter out. */
export function Reveal() {
  const router = useRouter();
  const cand = useRole() === 'candidate';
  useMatchingSync();
  const x = useApp((s) => findProfile(s, s.rid) || NOBODY);
  const openChat = useApp((s) => s.openChat);
  const stage = useRef<HTMLDivElement>(null);

  // first click opens it at once; later clicks replay the opening
  const open = () => {
    const s = stage.current;
    if (!s) return;
    s.classList.remove('env-closed', 'env-go');
    void s.offsetWidth;
    s.classList.add('env-go');
  };

  const line = cand ? `${x.name} wants to talk about the ${x.role} rôle. Say hello while it is fresh.` : `${x.name} fits what you are hiring for. Start the conversation.`;

  return (
    <div className={'rvstage env-closed' + (cand ? '' : ' emp')} id="rvs" ref={stage}>
      <div className="orbs">
        <i className="orb o0" />
        <i className="orb o1" />
        <i className="orb o2" />
        <i className="orb o3" />
      </div>
      <div className="env-scene" onClick={open} title="Open" role="button" tabIndex={0} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open()}>
        <div className="env-wrap">
          <div className="env" role="img" aria-label={cand ? 'You have been shortlisted' : 'A promising match'}>
            <div className="env-back" />
            <div className="env-letter">
              <svg className="lt-wave" viewBox="0 0 122 100" preserveAspectRatio="none" aria-hidden="true">
                <path pathLength={1} d="M61 6 H110 Q116 6 116 12 V88 Q116 94 110 94 H12 Q6 94 6 88 V12 Q6 6 12 6 Z" />
              </svg>
              <div className="lt-body">
                <div className="lt-h">
                  {cand ? 'You have been' : 'A promising'}
                  <br />
                  {cand ? 'short listed' : 'match'}
                </div>
                <i className="lt-rule" />
                <div className="lt-meta">
                  {x.name}
                  <i>·</i>
                  {x.fit}% match
                </div>
                <div className="lt-meta">Verified</div>
              </div>
            </div>
            <svg className="env-front" viewBox="0 0 500 365" preserveAspectRatio="none" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ENVELOPE_FRONT }} />
            <div className="env-flap">
              <i className="ff out" />
              <i className="ff in" />
            </div>
            <div className="env-seal">
              {/* the rose-gold wax seal of the design mockup (cut out of the client's own match-moment film) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/match-seal.webp" alt="" draggable={false} />
            </div>
          </div>
        </div>
        <div className="env-tap">Tap the envelope to open</div>
      </div>
      <div className="rvbar">
        <p>{line}</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn clay" onClick={() => openChat(x.id)}>
            Open chat
          </button>
          <button className="btn line" onClick={() => router.push(ROUTES.discover)}>
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}
