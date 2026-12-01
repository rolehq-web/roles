import type { ReactNode } from 'react';

/** Heading block at the top of each public page. */
export function PageHead({ eyebrow, title, sub }: { eyebrow: string; title: ReactNode; sub?: ReactNode }) {
  return (
    <section className="lppghead">
      <div className="aura" />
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
