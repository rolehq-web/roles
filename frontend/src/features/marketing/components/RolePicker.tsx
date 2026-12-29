'use client';
/* The landing page's "I am a" cards. The card picked turns orange, then the sign-up page opens,
   so the click is seen before the page changes. */
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';

const ROLES = [
  ['recruiter', 'Recruiter', 'Discover verified talent'],
  ['candidate', 'Job seeker', 'Build a profile and get found'],
] as const;

export function RolePicker() {
  const router = useRouter();
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <>
      {ROLES.map(([as, title, sub]) => {
        const href = `${ROUTES.signup}?as=${as}`;
        return (
          <Link
            key={as}
            className={'opt' + (picked === as ? ' sel' : '')}
            href={href}
            onClick={(e) => {
              // A new tab or window (Ctrl / Cmd / Shift / middle click) opens as usual.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              if (picked) return;
              setPicked(as);
              router.prefetch(href);
              setTimeout(() => router.push(href), 260);
            }}
          >
            <div className="t">{title}</div>
            <div className="s">{sub}</div>
          </Link>
        );
      })}
    </>
  );
}
