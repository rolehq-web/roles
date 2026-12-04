'use client';
import { Icon } from '@/components/ui/Icon';
import { openModal } from '@/store/ui-store';
import type { Profile } from '@/constants/demo-data';
import { repTier } from '../lib/reputation';

/** Recruiter reputation badge. With `id` it opens the breakdown of that company's Credits. */
export function RepBadge({ n, id }: { n: number; id?: string }) {
  const name = repTier(n).name;
  if (!id)
    return (
      <span className="badge clay rbd">
        <Icon name="star" size={13} />
        {name}
      </span>
    );
  return (
    <span
      className="badge clay rbd"
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        openModal('badge', id);
      }}
    >
      <Icon name="star" size={13} />
      {name}
      <Icon name="chev" size={12} />
    </span>
  );
}

/** "Referred by…" badge; opens the referral note when a company gave it. */
export function RefBadge({ x }: { x: Profile }) {
  if (!x.ref) return null;
  if (!x.refBy) return <span className="badge ok">{x.ref}</span>;
  return (
    <button
      className="badge ok rbd"
      onClick={(e) => {
        e.stopPropagation();
        openModal('referral', x.id);
      }}
    >
      {x.ref}
      <Icon name="chev" size={12} />
    </button>
  );
}

/** Two-column grid of label/value stats. */
export function Stats({ stats, wide, small }: { stats: Array<[string, string]>; wide?: boolean; small?: boolean }) {
  return (
    <div className="stats mt16">
      {stats.map(([l, v]) => (
        <div key={l} className={wide ? 'stat w' : 'stat'}>
          <div className="l">{l}</div>
          <div className="v" style={small ? { fontSize: 14 } : wide ? { fontSize: 14.5 } : undefined}>
            {v}
          </div>
        </div>
      ))}
    </div>
  );
}

export function StrengthsGrowth({ x, small }: { x: Profile; small?: boolean }) {
  if (!x.strengths && !x.growth) return null;
  return (
    <div className="stats mt16">
      <div className="stat" style={{ background: 'var(--olive-tint)' }}>
        <div className="l" style={{ color: 'var(--olive)' }}>
          Strengths
        </div>
        <div className="v" style={{ fontWeight: 500, ...(small ? { fontSize: 14 } : {}) }}>
          {x.strengths || 'Not shared'}
        </div>
      </div>
      <div className="stat" style={{ background: '#F3E6E4' }}>
        <div className="l" style={{ color: 'var(--red)' }}>
          {small ? 'Growth areas' : 'Growth'}
        </div>
        <div className="v" style={{ fontWeight: 500, ...(small ? { fontSize: 14 } : {}) }}>
          {x.growth || 'Not shared'}
        </div>
      </div>
    </div>
  );
}

export function Tags({ tags, className = 'tags mt16' }: { tags: string[]; className?: string }) {
  return (
    <div className={className}>
      {tags.map((t) => (
        <span key={t} className="tag">
          {t}
        </span>
      ))}
    </div>
  );
}
