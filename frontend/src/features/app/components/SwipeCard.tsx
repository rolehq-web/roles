'use client';
import { forwardRef, type ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import type { Profile } from '@/constants/demo-data';
import { openModal } from '@/store/ui-store';
import { openProfile } from '@/store/app-store';
import { useSession } from '@/store/session-store';
import { RefBadge, RepBadge, Stats, StrengthsGrowth, Tags } from './badges';
import { companyCredits } from '../lib/reputation';

const CARD_TEXT = 280;
const CARD_TAGS = 8;

/** The big card on Discover and Matches. `children` goes at the bottom (Matches adds its buttons there). */
export const SwipeCard = forwardRef<HTMLDivElement, { x: Profile; id?: string; hideProfileLink?: boolean; children?: ReactNode; className?: string }>(function SwipeCard(
  { x, id, hideProfileLink, children, className },
  ref,
) {
  const cand = useSession((s) => s.role) === 'candidate';
  // Backend cards: Verified only once the documents passed the check (demo cards always show it)
  const card = x.live?.card;
  // The recruiter's Credit badge needs their Credits from the server, which cards don't carry yet: none shown
  // (it used made-up numbers matched by company name)
  const rep: number | null = null;
  const showRep = cand && rep != null;
  const verified = !card || (card.kind === 'job' ? card.company_verified : card.person.verified);
  // The card stays readable: a long "about" and many skills are cut here (the full profile shows all of them)
  const desc = x.desc.length > CARD_TEXT ? x.desc.slice(0, CARD_TEXT - 1).trimEnd() + '…' : x.desc;
  const tags = x.tags.length > CARD_TAGS ? [...x.tags.slice(0, CARD_TAGS), '+' + (x.tags.length - CARD_TAGS) + ' more'] : x.tags;
  return (
    <div className={className ? 'swipe ' + className : 'swipe'} id={id} ref={ref}>
      <div className="head">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="avatar l" style={{ background: x.color }}>
            {x.ini}
          </div>
          <div className="grow" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
            {!x.browse && (
              <button className="fitbtn" onClick={() => openModal('fit', x.id)}>
                {x.fit}% match <Icon name="chev" size={13} />
              </button>
            )}
            {verified && (
              <span className="badge ok">
                <Icon name="check" size={13} />
                Verified
              </span>
            )}
          </div>
        </div>
        <div className="nm">{x.name}</div>
        <div className="sb">{x.sub}</div>
      </div>
      <div className="body">
        {(x.ref || showRep) && (
          <div className="row wrapr" style={{ marginBottom: 16, gap: 8 }}>
            <RefBadge x={x} />
            {showRep && <RepBadge n={rep} id={x.id} />}
          </div>
        )}
        <p className="p-text">{desc}</p>
        <Stats stats={x.stats} />
        <Tags tags={tags} />
        <StrengthsGrowth x={x} />
        {(!hideProfileLink || x.live) && (
          <div className="row mt16" style={{ gap: 16 }}>
            {!hideProfileLink && (
              <button className="link" onClick={() => (x.live?.kind === 'job' ? openModal('jd', x.id) : openProfile(x.id))}>
                {x.live?.kind === 'job' ? 'View job details' : 'View full profile'}
              </button>
            )}
            {x.live && (
              <button className="link" style={{ marginLeft: 'auto', color: 'var(--text-3)', fontSize: 13 }} onClick={() => openModal('report', x.id)}>
                Report
              </button>
            )}
          </div>
        )}
      </div>
      {children}
    </div>
  );
});
