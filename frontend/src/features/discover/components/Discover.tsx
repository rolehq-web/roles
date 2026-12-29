'use client';
import { Loader } from '@/components/ui/Loader';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { Icon, CoinIcon } from '@/components/ui/Icon';
import { useSession } from '@/store/session-store';
import { openModal, toast, useUi } from '@/store/ui-store';
import { useApp, deckOf, sendOk, findProfile, setHiringFor, creditsResetText, toastPostJobFirst } from '@/store/app-store';
import { useMatchingSync } from '@/features/matching/hooks';
import { useDeck } from '@/features/app/hooks';
import { SwipeCard } from '@/features/app/components/SwipeCard';
import { useMyRecruiterCredits } from '@/features/app/lib/my-credits';
import { founderLimits } from '@/features/onboarding/actions';
import { VerificationInfoButton } from '@/features/onboarding/components/VerificationBanner';
import { registerDecide } from '../lib/deck-bus';
import { replayClass, useCardDrag, useDeckGestures, useFitDeck } from '../hooks/useCardDrag';
import { DeckTable, PokerPile } from './DeckTable';

/** Founder banner: swipes left today at this verification stage (today's swipes are counted on the server). */
function FounderBanner() {
  const status = useSession((s) => s.status);
  const used = useApp((s) => s.live.swipesToday);
  const lim = founderLimits(status);
  if (!lim || lim.swipes == null) return null;
  const left = Math.max(0, lim.swipes - (used ?? 0));
  return (
    <Link className="flban" href={ROUTES.founder}>
      <Icon name="shield" size={14} /> Founder · Stage {lim.stage} · <b>{left} of {lim.swipes}</b> swipes left today · Continue verification →
    </Link>
  );
}

/** Recruiters: which of their jobs the deck shows job seekers for. */
function HiringFor() {
  const roles = useApp((s) => s.roles);
  const ids = useApp((s) => s.live.roleIds);
  const jobId = useApp((s) => s.live.jobId);
  if (ids.length < 2) return null;
  return (
    <label className="dhire">
      Hiring for
      <select value={jobId ?? ''} onChange={(e) => void setHiringFor(Number(e.target.value))} aria-label="The job you are hiring for">
        {ids.map((id, i) => (
          <option key={id} value={id}>
            {roles[i]?.[0]}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The Matches button under the deck: your latest matches. */
function MatchesButton() {
  const router = useRouter();
  const role = useSession((s) => s.role);
  const ids = useApp((s) => s.matched[role]);
  const people = useApp((s) => s.people);
  const companies = useApp((s) => s.companies);
  const faces = useMemo(() => ids.slice(0, 3).map((id) => findProfile({ people, companies }, id)), [ids, people, companies]);
  return (
    <button className="dmatch" onClick={() => router.push(ROUTES.matches)}>
      {ids.length > 0 && (
        <span className="av">
          {faces.map((p, i) => (p ? <i key={p.id} style={{ background: p.color, zIndex: 3 - i }}>{p.ini}</i> : null))}
        </span>
      )}
      Matches<em>{ids.length}</em>
    </button>
  );
}

export function Discover() {
  const router = useRouter();
  const role = useSession((s) => s.role);
  const cand = role === 'candidate';
  const loaded = useMatchingSync();
  const canRequest = useApp((s) => s.live.canRequest);
  const hasJobs = useApp((s) => s.live.roleIds.length > 0);
  const credits = useApp((s) => s.credits);
  const recCredits = useMyRecruiterCredits();
  const idx = useApp((s) => s.idx[role]);
  const L = useDeck();
  const x = L.length ? L[idx % L.length] : undefined;
  // cards the Filters pop-up hides
  const unfiltered = useApp((s) => deckOf(s, role, true).length);
  const card = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const slideAnim = (side: 'l' | 'r') => {
    replayClass(document.querySelector('#deckwrap .swipe'), 'slin-' + side, ['slin-l', 'slin-r']);
  };

  const decide = useCallback(
    (dir: 'left' | 'right', confirmed?: boolean) => {
      if (busy.current || !x || !card.current) return;
      // A recruiter without an open job browses: a request needs one of their jobs
      if (dir === 'right' && x.browse) return toastPostJobFirst();
      const lim = founderLimits(useSession.getState().status);
      // a quick check before asking; the server counts the day's swipes and refuses past the limit either way
      const used = useApp.getState().live.swipesToday;
      if (lim && lim.swipes != null && used != null) {
        if (used >= lim.swipes) {
          toast('Daily swipe limit reached.', 'Stage ' + lim.stage + ' allows ' + lim.swipes + ' swipes a day. Finish Stage ' + (lim.stage + 1) + ' to unlock more.');
          return;
        }
        useApp.getState().set((d) => void (d.live.swipesToday = used + 1));
      }
      if (dir === 'right' && cand && !useApp.getState().live.canRequest) {
        toast('Publish your profile card first.', 'Recruiters read your card before they answer. Open Edit profile and press Save.');
        return;
      }
      if (dir === 'right' && !confirmed && !sendOk(role)) {
        openModal('sendwarn', 'deck');
        return;
      }
      if (dir === 'right' && !useApp.getState().spendCredit(x.id)) return;
      busy.current = true;
      const c = card.current;
      c.style.transform = `translateX(${dir === 'right' ? 640 : -640}px) translateY(-30px) rotate(${dir === 'right' ? 14 : -14}deg)`;
      c.style.opacity = '0';
      setTimeout(() => {
        useApp.getState().recordSwipe(dir, x.id);
        requestAnimationFrame(() => slideAnim('r'));
        setTimeout(() => (busy.current = false), 350);
      }, 520);
    },
    [x, role, cand],
  );

  const slideTo = useCallback(
    (d: number) => {
      if (busy.current || !d || L.length < 2) return;
      const n = L.length;
      useApp.getState().set((s) => void (s.idx[role] = (((s.idx[role] + d) % n) + n) % n));
      requestAnimationFrame(() => slideAnim(d > 0 ? 'r' : 'l'));
    },
    [L.length, role],
  );

  useEffect(() => {
    registerDecide(decide);
    return () => registerDecide(null);
  }, [decide]);

  const enabled = useCallback(() => !busy.current && !useUi.getState().modal, []);
  const onLeft = useCallback(() => decide('left'), [decide]);
  const onRight = useCallback(() => decide('right'), [decide]);
  useCardDrag(card, { enabled, onLeft, onRight, springBackOnRight: true, coins: true });
  useDeckGestures({ enabled, onArrow: (d) => decide(d < 0 ? 'left' : 'right'), onSlide: slideTo });
  useFitDeck([x?.id, L.length]);

  // a fresh card has no leftover transform from the one that flew out
  useEffect(() => {
    const c = card.current;
    if (c) {
      c.style.transform = '';
      c.style.opacity = '';
    }
  }, [x?.id]);

  return (
    <DeckTable>
      <div
        className="dchips clk"
        role="button"
        tabIndex={0}
        title={cand ? 'Set a daily Credit limit' : 'How Credits work'}
        onClick={() => openModal(cand ? 'climit' : 'rules')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openModal(cand ? 'climit' : 'rules');
          }
        }}
      >
        <CoinIcon size={26} />
        <div className="dct">
          {cand ? (
            <>
              <b>{credits} of 10</b>
              <span>Credits left this week</span>
              <span>Resets {creditsResetText()}</span>
            </>
          ) : (
            <>
              <b>{recCredits} Credits</b>
              <span>Your live reputation score</span>
            </>
          )}
        </div>
        <VerificationInfoButton />
      </div>
      {/* The notes above the card, stacked: the deck is fitted below them so none covers the card */}
      <div className="dtop">
        <FounderBanner />
        {!cand && loaded && !hasJobs && x && (
          <Link className="flban" href={ROUTES.postJob}>
            <Icon name="plus" size={14} /> You are browsing job seekers. Post a job to send them requests →
          </Link>
        )}
        {cand && loaded && !canRequest && (
          <Link className="flban" href={ROUTES.edit}>
            <Icon name="edit" size={14} /> Publish your profile card to send requests. Browsing is free →
          </Link>
        )}
        {!cand && <HiringFor />}
        {x && <div className="dhint">Drag the card, tap × / ✓, or use ← →</div>}
      </div>
      <div className="drow">
        {!x ? (
          !loaded ? (
            <div className="dempty">
              <Loader quote label="Loading your deck…" />
            </div>
          ) : unfiltered > 0 ? (
            <div className="dempty">
              <div className="nm">No card matches your filters.</div>
              <p>
                {unfiltered} {unfiltered === 1 ? 'card is' : 'cards are'} hidden by the filters you picked.
              </p>
              <div className="row" style={{ gap: 10, justifyContent: 'center' }}>
                <button className="btn clay" onClick={() => openModal('filters')}>
                  Change filters
                </button>
                <button className="btn line" onClick={() => useApp.getState().resetFilters()}>
                  Clear filters
                </button>
              </div>
            </div>
          ) : !cand && !hasJobs ? (
            <div className="dempty">
              <div className="nm">Post a job to start.</div>
              <p>Your deck shows job seekers for one of your open jobs.</p>
              <button className="btn clay" onClick={() => router.push(ROUTES.postJob)}>
                Post a job
              </button>
            </div>
          ) : (
            <div className="dempty">
              <div className="nm">You have seen everyone for now.</div>
              <p>New {cand ? 'jobs' : 'job seekers'} join every day. Check your Requests and Matches meanwhile.</p>
              <button className="btn clay" onClick={() => useApp.getState().resetDeck()}>
                Refresh
              </button>
            </div>
          )
        ) : (
          <>
            <PokerPile kind="pass" />
            <button className="coin pass pk-coin" aria-label="Reject" onClick={() => decide('left')}>
              <span>
                <Icon name="x" size={22} />
              </span>
            </button>
            <div className="dcol">
              <div id="deckwrap">
                <SwipeCard key={x.id} ref={card} x={x} id="sw" />
              </div>
            </div>
            <button className="coin go pk-coin" aria-label="Request" onClick={() => decide('right')}>
              <span>
                <Icon name="check" size={22} />
              </span>
            </button>
            <PokerPile kind="go" />
          </>
        )}
      </div>
      <MatchesButton />
    </DeckTable>
  );
}
