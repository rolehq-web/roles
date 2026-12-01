'use client';
import { initials } from '@/lib/utils';
import { TOP_EMPLOYERS } from '../data';

/** One pass of the strip. The strip repeats it three times so the scroll loops without a gap. */
function Strip({ copy }: { copy: number }) {
  return (
    <>
      {TOP_EMPLOYERS.map(([name, ind, color, domain]) => (
        <div className="lpco" key={copy + name} aria-hidden={copy > 0 || undefined}>
          <span className="lpcol lplogo2" style={{ background: color }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`} alt={name + ' logo'} loading="lazy" onError={(e) => e.currentTarget.remove()} />
            {initials(name)}
          </span>
          <span>
            <b>{name}</b>
            <small>{ind}</small>
          </span>
        </div>
      ))}
    </>
  );
}

/** Scrolling strip of well-known employers (illustration only). */
export function TopEmployers() {
  return (
    <section className="lpsec">
      <h2 className="h-l">
        Top employers in <em className="c">India</em>
      </h2>
      <p className="sub mt8">The kind of companies job seekers want to work for.</p>
      <div className="lpmarq">
        <div className="lptrack">
          <Strip copy={0} />
          <Strip copy={1} />
          <Strip copy={2} />
        </div>
      </div>
      <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>
        Names shown for illustration. These companies are not affiliated with rôle.
      </p>
    </section>
  );
}
