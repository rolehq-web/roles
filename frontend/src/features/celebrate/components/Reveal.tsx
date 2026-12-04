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

/* Rose-gold wax seal: irregular wax blob, pressed inner disc, embossed "rôle". */
const WAX_SEAL =
  '<defs><radialGradient id="wxA" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#F8DCCD"/><stop offset=".3" stop-color="#EBB8A0"/><stop offset=".68" stop-color="#D6957C"/><stop offset="1" stop-color="#BC775F"/></radialGradient>' +
  '<radialGradient id="wxB" cx="40%" cy="34%" r="70%"><stop offset="0" stop-color="#F1C6B2"/><stop offset=".55" stop-color="#E0A68D"/><stop offset="1" stop-color="#CC8B72"/></radialGradient>' +
  '<filter id="wxSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>' +
  '<path d="M60 4 C70 3 79 7 87 10 C97 14 103 20 108 29 C113 37 117 46 115 56 C118 66 116 77 110 86 C105 96 98 104 87 109 C79 113 70 117 60 115 C49 117 39 114 30 109 C20 104 12 97 8 87 C3 78 2 67 5 58 C2 47 6 37 12 28 C18 19 26 12 36 8 C44 5 52 3 60 4 Z" fill="url(#wxA)" stroke="rgba(150,82,58,.35)" stroke-width="1"/>' +
  '<path d="M22 30 C30 18 44 11 58 10" fill="none" stroke="rgba(255,238,228,.75)" stroke-width="2.4" stroke-linecap="round" filter="url(#wxSoft)"/>' +
  '<circle cx="60" cy="60" r="41" fill="rgba(140,72,50,.28)" filter="url(#wxSoft)"/>' +
  '<circle cx="60" cy="59" r="40" fill="url(#wxB)" stroke="rgba(168,96,70,.55)" stroke-width="2"/>' +
  '<circle cx="60" cy="59" r="37.5" fill="none" stroke="rgba(255,232,220,.55)" stroke-width="1"/>' +
  '<ellipse cx="74" cy="76" rx="16" ry="9" fill="rgba(255,240,232,.22)" transform="rotate(-25 74 76)" filter="url(#wxSoft)"/>' +
  '<g style="font-family:var(--font-display),Georgia,serif" font-weight="500" font-size="31" text-anchor="middle">' +
  '<text x="61" y="70.2" fill="rgba(120,58,38,.55)">rôle</text><text x="59.2" y="68.4" fill="rgba(255,238,228,.9)">rôle</text><text x="60" y="69.3" fill="#D99A80">rôle</text></g>';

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
                <path pathLength={1} d="M8.5 95 C7.3 70 9.8 40 8.5 14 C7.9 8 3 6.5 3.7 10.5 C4.3 14 11 13 13.4 9.5 C31.7 4 46.4 13 62.2 9 C78 5 92.7 13 108.6 8.5 C112.2 7.5 119 7 118.3 11 C117.7 15 112.2 13.5 113.5 17 C114.7 42 112.2 70 114.7 95" />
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
              <svg viewBox="0 0 120 120" aria-hidden="true" dangerouslySetInnerHTML={{ __html: WAX_SEAL }} />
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
