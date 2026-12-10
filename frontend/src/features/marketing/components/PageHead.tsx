import type { ReactNode } from 'react';
import { BackButton } from '@/components/ui/BackButton';

/** Heading block at the top of each public page. back = where the "<" button goes when there is no earlier page. */
export function PageHead({ eyebrow, title, sub, back }: { eyebrow: string; title: ReactNode; sub?: ReactNode; back?: string }) {
  return (
    <section className="lppghead">
      <div className="aura" />
      {back && <BackButton fallback={back} style={{ position: 'absolute', top: 20, left: 38, color: 'var(--on-ink-2)' }} />}
      <div className="eyebrow">{eyebrow}</div>
      <h1 className="h-xl">{title}</h1>
      {sub && <p className="lpsub">{sub}</p>}
    </section>
  );
}

export function CheckItem({ children }: { children: ReactNode }) {
  return (
    <li>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      <span>{children}</span>
    </li>
  );
}
