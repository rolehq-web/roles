'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon, CoinIcon } from '@/components/ui/Icon';
import { useRole } from '@/store/session-store';
import { openModal } from '@/store/ui-store';
import { useApp } from '@/store/app-store';
import { RepBadge } from '@/features/app/components/badges';
import { MY_RECRUITER_CREDITS } from '@/features/app/lib/reputation';
import { DiscoverSearch } from '@/features/discover/components/DiscoverSearch';
import { AvatarMenu } from './AvatarMenu';
import { BackButton } from './BackButton';

/** Credits in the top bar. Bumps when the number changes. */
function CreditsPill() {
  const role = useRole();
  const credits = useApp((s) => s.credits);
  const ref = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const p = ref.current;
    if (!p) return;
    p.classList.remove('bump');
    void p.offsetWidth;
    p.classList.add('bump');
  }, [credits]);
  if (role === 'candidate')
    return (
      <span className="pill" ref={ref}>
        <CoinIcon size={20} />
        <b>{credits}</b> Credits
      </span>
    );
  return (
    <span className="pill">
      <CoinIcon size={20} />
      <b>{MY_RECRUITER_CREDITS}</b> Credits
      <span style={{ marginLeft: 4 }}>
        <RepBadge n={MY_RECRUITER_CREDITS} />
      </span>
    </span>
  );
}

/** Top bar of an app page: back, title, Credits, help and the account menu. */
export function Topbar({ title, back }: { title: string; back: boolean }) {
  const router = useRouter();
  return (
    <div className="tbar">
      {back && <BackButton />}
      <h1>{title}</h1>
      <CreditsPill />
      <button className="iconb" aria-label="Help" onClick={() => router.push(ROUTES.help)}>
        <Icon name="help" size={20} />
      </button>
      <AvatarMenu />
    </div>
  );
}

/** Discover's top bar: search and quick links instead of the Credits pill. */
export function DiscoverTopbar() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // requests waiting for your answer (from the backend, loaded by the Discover screen)
  const role = useRole();
  const waiting = useApp((s) => s.req[role].length);
  return (
    <div className="tbar">
      <h1>Discover</h1>
      <nav className="dnav">
        <DiscoverSearch open={open} setOpen={setOpen} />
        <button className="d-requests" aria-label="Requests" onClick={() => router.push(ROUTES.requests)}>
          <Icon name="swap" size={16} />
          <span className="lb">Requests</span>{waiting > 0 && <i className="nb">{waiting}</i>}
        </button>
        <button className="d-matches" aria-label="Review" onClick={() => router.push(ROUTES.matches)}>
          <Icon name="redo" size={16} />
          <span className="lb">Review</span>
        </button>
        <button aria-label="Filters" onClick={() => openModal('filters')}><span className="fi"><Icon name="filter" size={16} /></span><span className="lb">Filters</span></button>
        <button className="d-account" aria-label="Settings" onClick={() => router.push(ROUTES.account)}>
          <Icon name="gear" size={16} />
          <span className="lb">Settings</span>
        </button>
        <button className="d-chat" aria-label="Chat" onClick={() => router.push(ROUTES.chat)}>
          <Icon name="chat" size={16} />
          <span className="lb">Chat</span>
        </button>
        <AvatarMenu />
      </nav>
    </div>
  );
}
