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
  return (
    <div className="tbar">
      <h1>Discover</h1>
      <nav className="dnav">
        <DiscoverSearch open={open} setOpen={setOpen} />
        <button onClick={() => router.push(ROUTES.requests)}>
          <Icon name="swap" size={16} />
          Requests<i className="nb">3</i>
        </button>
        <button onClick={() => router.push(ROUTES.matches)}>
          <Icon name="redo" size={16} />
          Review
        </button>
        <button onClick={() => openModal('filters')}>Filters</button>
        <button onClick={() => router.push(ROUTES.account)}>
          <Icon name="gear" size={16} />
          Settings
        </button>
        <button onClick={() => router.push(ROUTES.chat)}>
          <Icon name="chat" size={16} />
          Chat
        </button>
        <AvatarMenu />
      </nav>
    </div>
  );
}
