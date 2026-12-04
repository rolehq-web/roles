'use client';
import { useEffect } from 'react';
import { useUi } from '@/store/ui-store';

/** The single toast at the bottom of the screen. Call toast() from '@/store/ui-store' to show it. */
export function Toaster() {
  const t = useUi((s) => s.toast);
  const hide = useUi((s) => s.hideToast);

  useEffect(() => {
    if (!t.on) return;
    const id = setTimeout(() => hide(t.seq), 2600);
    return () => clearTimeout(id);
  }, [t.on, t.seq, hide]);

  return (
    <div id="toast" className={t.on ? 'toast on' : 'toast'} role="status" aria-live="polite">
      {t.msg}
      {t.note && <small>{t.note}</small>}
    </div>
  );
}
