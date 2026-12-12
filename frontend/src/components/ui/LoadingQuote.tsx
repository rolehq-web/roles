'use client';
import { useEffect, useState, type CSSProperties } from 'react';
import { useRole } from '@/store/session-store';
import { quotesFor } from '@/constants/quotes';
import { cn } from '@/lib/utils';

/** How long each quote stays (ms). */
const EVERY = 6000;

/**
 * A motivational line under a loader while something slow runs (an upload, a page fetching its data).
 * Picks a random quote for the user's role, then moves to the next one every few seconds.
 *
 *   {busy && <LoadingQuote />}
 *   <LoadingQuote variant="hero" />   // the centre of a full-screen pop-up (UploadOverlay): big type, a quote mark,
 *                                     // and a thin line that fills until the next quote
 */
export function LoadingQuote({ className, variant = 'line' }: { className?: string; variant?: 'line' | 'hero' }) {
  const role = useRole();
  const list = quotesFor(role);
  // -1 until mounted: the server and the first render agree, then a random start is picked in the browser
  const [i, setI] = useState(-1);
  useEffect(() => {
    setI(Math.floor(Math.random() * list.length));
    const t = setInterval(() => setI((x) => (x + 1) % list.length), EVERY);
    return () => clearInterval(t);
  }, [list.length]);

  const hero = variant === 'hero';
  if (i < 0) return <figure className={cn('lq', hero && 'lq-hero', className)} aria-hidden="true" />;
  const q = list[i % list.length];

  if (hero)
    return (
      // a new key each time, so the fade-in and the timer line start again for every quote
      <figure key={i} className={cn('lq lq-hero', className)} style={{ '--lq-every': EVERY + 'ms' } as CSSProperties}>
        <span className="lq-mark" aria-hidden="true">
          “
        </span>
        <blockquote>{q.text}</blockquote>
        {q.by ? <figcaption>{q.by}</figcaption> : <span className="lq-gap" />}
        <span className="lq-timer" aria-hidden="true">
          <i />
        </span>
      </figure>
    );

  return (
    // a new key each time, so the fade-in plays for every quote
    <figure key={i} className={cn('lq', className)}>
      <blockquote>“{q.text}”</blockquote>
      {q.by && <figcaption>{q.by}</figcaption>}
    </figure>
  );
}
