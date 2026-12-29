import type { ReactNode } from 'react';

/** The green-felt poker table that Discover and Matches lay their cards on. */
export function DeckTable({ matches, children }: { matches?: boolean; children: ReactNode }) {
  return (
    <div className={matches ? 'dtable mtable poker' : 'dtable poker'}>
      <div className="dfelt">
        <div className="deck-logo" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="dl-img" src="/assets/logo-ink.svg" alt="" />
        </div>
        {children}
      </div>
    </div>
  );
}

/** Small stack of cards beside the reject / request buttons. */
export function PokerPile({ kind }: { kind: 'pass' | 'go' }) {
  return (
    <div className={'pk-pile pk-' + kind} aria-hidden="true">
      <div className="pk-mini">
        <i style={{ background: kind === 'pass' ? 'var(--clay)' : 'var(--olive)' }} />
        <b />
        <b />
        <b style={{ width: '55%' }} />
      </div>
    </div>
  );
}
