'use client';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { LoadingQuote } from './LoadingQuote';

type Variant = 'inline' | 'block' | 'page';

type Props = {
  /** What is loading ("Loading your matches…"). Shown under the spinner and read by screen readers. */
  label?: string;
  /**
   * inline: a small spinner inside a line of text or a badge.
   * block (default): centred in its box (a panel, a list, a column).
   * page: fills the page area, for a whole page waiting on its data.
   */
  variant?: Variant;
  /**
   * Wait this many ms before drawing the spinner. A fast answer then never flashes a spinner;
   * the space is kept, so nothing jumps when the data or the spinner appears. 0 = show at once.
   */
  delay?: number;
  /** A motivational quote under the label (LoadingQuote). On by default for variant "page". */
  quote?: boolean;
  className?: string;
};

/**
 * One loader for every place that waits on the backend:
 *
 *   if (!data) return <Loader variant="page" label="Loading your resumes…" />;
 *   {loading ? <Loader label="Loading jobs…" /> : list}
 *   <Loader variant="inline" label="Loading…" />
 */
export function Loader({ label = 'Loading…', variant = 'block', delay = 200, quote = variant === 'page', className }: Props) {
  const [shown, setShown] = useState(delay <= 0);
  useEffect(() => {
    if (delay <= 0) return;
    const t = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  const Tag = variant === 'inline' ? 'span' : 'div';
  return (
    <Tag className={cn('ldr', 'ldr-' + variant, !shown && 'ldr-wait', className)} role="status" aria-live="polite" aria-busy="true">
      <span className="ldr-spin" aria-hidden="true" />
      <span className="ldr-txt">{label}</span>
      {quote && variant !== 'inline' && <LoadingQuote />}
    </Tag>
  );
}
