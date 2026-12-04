'use client';
import { forwardRef, type ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { COMPANY_CREDITS, type Profile } from '@/constants/demo-data';
import { openModal } from '@/store/ui-store';
import { openProfile } from '@/store/app-store';
import { useSession } from '@/store/session-store';
import { RefBadge, RepBadge, Stats, StrengthsGrowth, Tags } from './badges';

/** The big card on Discover and Matches. `children` goes at the bottom (Matches adds its buttons there). */
export const SwipeCard = forwardRef<HTMLDivElement, { x: Profile; id?: string; hideProfileLink?: boolean; children?: ReactNode; className?: string }>(function SwipeCard(
  { x, id, hideProfileLink, children, className },
  ref,
) {
  const cand = useSession((s) => s.role) === 'candidate';
  const showRep = cand && COMPANY_CREDITS[x.id] != null;
  return (
    <div className={className ? 'swipe ' + className : 'swipe'} id={id} ref={ref}>
      <div className="head">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="avatar l" style={{ background: x.color }}>
            {x.ini}
          </div>
          <div className="grow" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
            <button className="fitbtn" onClick={() => openModal('fit', x.id)}>
              {x.fit}% match <Icon name="chev" size={13} />
            </button>
            <span className="badge ok">
              <Icon name="check" size={13} />
              Verified
            </span>
          </div>
        </div>
        <div className="nm">{x.name}</div>
        <div className="sb">{x.sub}</div>
      </div>
      <div className="body">
        {(x.ref || showRep) && (
          <div className="row wrapr" style={{ marginBottom: 16, gap: 8 }}>
            <RefBadge x={x} />
            {showRep && <RepBadge n={COMPANY_CREDITS[x.id]} id={x.id} />}
          </div>
        )}
        <p className="p-text">{x.desc}</p>
        <Stats stats={x.stats} />
        <Tags tags={x.tags} />
        <StrengthsGrowth x={x} />
        {!hideProfileLink && (
          <button className="link mt16" onClick={() => (x.live?.kind === 'job' ? openModal('jd', x.id) : openProfile(x.id))}>
            {x.live?.kind === 'job' ? 'View job details' : 'View full profile'}
          </button>
        )}
      </div>
      {children}
    </div>
  );
});
