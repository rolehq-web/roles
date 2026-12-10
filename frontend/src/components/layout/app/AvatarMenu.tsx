'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useMe } from '@/features/app/hooks';
import { logout } from '@/features/auth/actions';
import { FEATURES } from '@/constants/features';

/** Round avatar in the top bar that opens the account menu. */
export function AvatarMenu() {
  const me = useMe();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const cand = me.role === 'candidate';

  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('click', click);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('click', click);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  const item = (href: string, label: string, icon: IconName) => (
    <Link role="menuitem" href={href} onClick={() => setOpen(false)}>
      <Icon name={icon} size={17} />
      {label}
    </Link>
  );

  return (
    <span className={open ? 'avw open' : 'avw'} ref={box}>
      <button className="avatar round s avb" style={{ background: 'var(--clay)' }} aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {me.ini}
      </button>
      <div className="avm" role="menu">
        <div className="avh">
          <b>{me.name}</b>
          <span>{me.menu}</span>
        </div>
        {item(ROUTES.edit, 'Edit profile', 'edit')}
        {item(ROUTES.verification, 'Verification', 'shield')}
        {FEATURES.invite && item(ROUTES.invite, 'Invite a friend', 'user')}
        {cand && item(ROUTES.resumes, 'Resumes', 'file')}
        {cand && FEATURES.hideAndBlock && item(ROUTES.blocks, 'Hide and block', 'eyeoff')}
        {item(ROUTES.account, 'Settings', 'sliders')}
        {item(ROUTES.manage, 'Manage account', 'user')}
        {item(ROUTES.warnings, 'Warnings and suspension', 'flag')}
        {item(ROUTES.help, 'Help center', 'help')}
        <hr />
        <button
          role="menuitem"
          className="avout"
          onClick={() => {
            setOpen(false);
            logout();
          }}
        >
          Log out
        </button>
      </div>
    </span>
  );
}
