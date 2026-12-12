'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { useRole } from '@/store/session-store';
import { useApp } from '@/store/app-store';
import { openModal } from '@/store/ui-store';
import { NAV } from '@/features/app/nav';
import { toggleNav } from '../Shell';

/** The app's side menu. Press \ to hide or show it. */
export function Sidebar() {
  const role = useRole();
  const path = usePathname();
  const router = useRouter();
  // chats with messages you haven't read yet (the badge on Chat), counted from the chat list
  const unreadChats = useApp((s) => Object.values(s.live.chats).filter((c) => c.unread > 0).length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === '\\' && !/INPUT|TEXTAREA|SELECT/.test(t?.tagName || '') && !t?.isContentEditable) toggleNav();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <nav id="side" aria-label="App menu">
      <button className="sidetg" aria-label="Hide menu" title="Hide menu (press \)" onClick={toggleNav}>
        <Icon name="hideSide" size={18} />
      </button>
      <Link className="brand" href={ROUTES.home} title="Go to home page">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src="/assets/logo.svg" alt="rôle." />
      </Link>
      {NAV[role].map(([group, items]) => (
        <div key={group} style={{ display: 'contents' }}>
          <div className="ng-t">{group}</div>
          {items.map((it) =>
            it.href ? (
              <Link key={it.label} href={it.href} className={path === it.href ? 'ni on' : 'ni'} aria-current={path === it.href ? 'page' : undefined}>
                <Icon name={it.icon} size={17} />
                {it.label}
                {it.href === ROUTES.chat && unreadChats > 0 && (
                  <span className="unread ni-badge" aria-label={unreadChats + (unreadChats === 1 ? ' chat' : ' chats') + ' with unread messages'}>
                    {unreadChats > 99 ? '99+' : unreadChats}
                  </span>
                )}
              </Link>
            ) : (
              <button
                key={it.label}
                className="ni"
                onClick={() => {
                  if (it.over && path !== it.over) router.push(it.over);
                  openModal(it.modal!);
                }}
              >
                <Icon name={it.icon} size={17} />
                {it.label}
              </button>
            ),
          )}
        </div>
      ))}
    </nav>
  );
}
