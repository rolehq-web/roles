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

/* Wax seal in the brand clay colour: a soft, slightly uneven wax edge, a pressed inner ring and the rôle mark (the
   "r" with the hat of the ô, taken from the logo's own shapes, as in /assets/logo-mark.svg) pressed into it. */
const WAX_SEAL =
  '<path d="M116.7 60.0 L116.8 62.7 L116.5 65.4 L116.1 68.1 L115.5 70.7 L114.8 73.3 L114.0 75.9 L113.2 78.4 L112.2 80.9 L110.9 83.3 L109.5 85.5 L107.9 87.7 L106.1 89.6 L104.3 91.5 L102.4 93.4 L100.7 95.3 L99.0 97.2 L97.4 99.2 L95.7 101.2 L94.0 103.2 L92.1 105.1 L90.0 106.7 L87.7 108.0 L85.3 109.0 L82.7 109.7 L80.1 110.3 L77.6 110.8 L75.1 111.3 L72.6 111.8 L70.1 112.4 L67.6 113.0 L65.1 113.5 L62.6 113.8 L60.0 114.0 L57.4 114.0 L54.8 114.0 L52.3 113.8 L49.7 113.7 L47.0 113.5 L44.3 113.4 L41.6 113.1 L38.9 112.6 L36.3 111.8 L33.8 110.7 L31.6 109.3 L29.5 107.5 L27.5 105.6 L25.7 103.6 L23.9 101.6 L22.2 99.7 L20.3 97.8 L18.4 96.0 L16.5 94.2 L14.7 92.3 L13.0 90.2 L11.6 88.0 L10.3 85.6 L9.3 83.1 L8.4 80.6 L7.7 78.1 L7.0 75.6 L6.4 73.0 L5.8 70.4 L5.5 67.8 L5.3 65.2 L5.5 62.6 L5.8 60.0 L6.4 57.4 L7.1 55.0 L7.8 52.5 L8.4 50.1 L8.8 47.6 L9.2 45.1 L9.4 42.5 L9.7 39.9 L10.1 37.2 L10.9 34.7 L11.9 32.2 L13.2 29.9 L14.8 27.8 L16.5 25.8 L18.3 23.8 L20.1 21.9 L21.9 20.1 L23.8 18.2 L25.8 16.5 L27.8 14.8 L30.0 13.3 L32.3 12.0 L34.6 10.8 L37.1 9.8 L39.5 8.8 L41.9 7.7 L44.3 6.7 L46.8 5.6 L49.3 4.6 L51.9 3.7 L54.6 3.2 L57.3 2.9 L60.0 3.1 L62.7 3.7 L65.3 4.6 L67.8 5.6 L70.3 6.6 L72.7 7.6 L75.1 8.5 L77.5 9.3 L80.0 10.2 L82.4 11.0 L84.7 12.1 L87.0 13.3 L89.2 14.6 L91.3 16.1 L93.3 17.6 L95.4 19.2 L97.4 20.8 L99.4 22.4 L101.4 24.1 L103.3 26.0 L105.0 28.0 L106.4 30.2 L107.6 32.5 L108.5 35.0 L109.3 37.5 L110.0 40.0 L110.7 42.4 L111.6 44.9 L112.6 47.2 L113.7 49.7 L114.7 52.1 L115.6 54.7 L116.3 57.3 Z" fill="#B4693D"/><circle cx="60" cy="60" r="44" fill="#A85E35"/><circle cx="60" cy="60" r="44" fill="none" stroke="#C47C50" stroke-width="1.6"/><circle cx="60" cy="60" r="40.5" fill="none" stroke="#934F2B" stroke-width="1"/><path transform="translate(60 61.2) scale(.088) translate(-146.5 -328)" fill="#8A4826" d="M116.0 566.5 104.9 567.8 37.7 567.7 32.2 567.0 28.6 565.8 26.6 564.4 25.2 561.8 25.2 558.7 26.4 555.6 35.9 544.0 39.8 536.7 43.2 525.1 45.1 512.0 46.1 482.5 46.1 332.5 45.3 307.9 41.9 288.7 39.6 282.3 36.9 277.5 25.2 264.5 23.9 260.6 24.3 256.7 27.1 252.6 32.3 249.2 75.3 229.7 85.7 226.7 89.7 226.7 93.2 227.6 97.2 230.9 99.3 236.1 100.0 243.4 100.5 282.2 102.2 289.0 103.6 290.8 105.8 291.5 108.2 290.7 111.3 288.1 125.0 270.7 145.7 250.0 158.9 240.7 177.2 231.5 185.4 228.5 195.5 226.1 207.3 224.2 220.1 223.1 239.2 223.9 250.0 225.7 256.7 227.7 263.0 231.4 266.9 236.1 269.0 242.2 268.9 248.8 266.6 256.0 261.2 264.3 255.1 270.7 248.4 275.3 242.3 277.9 235.3 279.5 227.5 280.0 219.7 279.6 199.3 276.3 157.4 265.7 151.2 265.1 146.1 265.6 139.3 268.6 132.2 275.3 121.5 289.6 110.4 308.6 103.1 333.7 100.4 352.6 100.3 493.7 101.7 516.5 105.1 533.1 109.3 542.6 118.9 554.2 121.0 558.6 121.0 561.7 120.1 563.7Z M72.5 170.8 69.6 169.5 68.7 166.4 69.8 162.6 73.3 157.7 131.5 94.6 138.3 89.1 144.0 87.5 147.3 87.8 150.5 89.1 157.9 95.2 216.5 155.4 220.9 160.9 222.5 165.4 221.5 168.7 219.2 170.1 215.0 170.1 210.6 168.8 202.3 164.6 157.1 138.5 149.9 135.7 143.9 135.1 137.9 136.1 131.7 138.6 84.7 166.6 77.2 170.0Z"/><path transform="translate(60 60) scale(.088) translate(-146.5 -328)" fill="#EBC3A3" d="M116.0 566.5 104.9 567.8 37.7 567.7 32.2 567.0 28.6 565.8 26.6 564.4 25.2 561.8 25.2 558.7 26.4 555.6 35.9 544.0 39.8 536.7 43.2 525.1 45.1 512.0 46.1 482.5 46.1 332.5 45.3 307.9 41.9 288.7 39.6 282.3 36.9 277.5 25.2 264.5 23.9 260.6 24.3 256.7 27.1 252.6 32.3 249.2 75.3 229.7 85.7 226.7 89.7 226.7 93.2 227.6 97.2 230.9 99.3 236.1 100.0 243.4 100.5 282.2 102.2 289.0 103.6 290.8 105.8 291.5 108.2 290.7 111.3 288.1 125.0 270.7 145.7 250.0 158.9 240.7 177.2 231.5 185.4 228.5 195.5 226.1 207.3 224.2 220.1 223.1 239.2 223.9 250.0 225.7 256.7 227.7 263.0 231.4 266.9 236.1 269.0 242.2 268.9 248.8 266.6 256.0 261.2 264.3 255.1 270.7 248.4 275.3 242.3 277.9 235.3 279.5 227.5 280.0 219.7 279.6 199.3 276.3 157.4 265.7 151.2 265.1 146.1 265.6 139.3 268.6 132.2 275.3 121.5 289.6 110.4 308.6 103.1 333.7 100.4 352.6 100.3 493.7 101.7 516.5 105.1 533.1 109.3 542.6 118.9 554.2 121.0 558.6 121.0 561.7 120.1 563.7Z M72.5 170.8 69.6 169.5 68.7 166.4 69.8 162.6 73.3 157.7 131.5 94.6 138.3 89.1 144.0 87.5 147.3 87.8 150.5 89.1 157.9 95.2 216.5 155.4 220.9 160.9 222.5 165.4 221.5 168.7 219.2 170.1 215.0 170.1 210.6 168.8 202.3 164.6 157.1 138.5 149.9 135.7 143.9 135.1 137.9 136.1 131.7 138.6 84.7 166.6 77.2 170.0Z"/>';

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
