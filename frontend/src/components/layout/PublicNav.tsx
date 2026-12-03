'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';

const PAGES: Array<[string, string]> = [
  [ROUTES.jobs, 'Jobs'],
  [ROUTES.jobSeekers, 'Job seekers'],
  [ROUTES.recruiters, 'Recruiters'],
  [ROUTES.blog, 'Blog'],
];

/** Top bar of the public website. */
export function PublicNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <div className="lpnavw">
      <header className={`lpnav${open ? ' open' : ''}`}>
        <Link href={ROUTES.home} aria-label="rôle. home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lplogo" src="/assets/logo.svg" alt="rôle." />
        </Link>
        <nav id="public-menu">
          {PAGES.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className={path === href || path.startsWith(href + '/') ? 'on' : ''}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="lpnb">
          <Link className="lpb1" href={`${ROUTES.signup}?as=candidate`}>
            Find a job
          </Link>
          <Link className="lpb2" href={`${ROUTES.signup}?as=recruiter`}>
            Post a job <Icon name="chev" size={14} />
          </Link>
          <button type="button" className="lpburger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="public-menu" onClick={() => setOpen(!open)}>
            <span />
            <span />
          </button>
        </div>
      </header>
    </div>
  );
}
