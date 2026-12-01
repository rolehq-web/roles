'use client';
import { useEffect, useRef, type ReactNode } from 'react';

const FOCUSABLE = 'button,input,select,textarea,a[href],[tabindex="0"]';

/** The pop-up frame: dark backdrop, Escape and backdrop click close it, focus stays inside. */
export function Dialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const dlg = useRef<HTMLDivElement>(null);
  const ret = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    ret.current = document.activeElement;
    const box = dlg.current;
    const t = setTimeout(() => {
      const f = box?.querySelector<HTMLElement>(FOCUSABLE);
      (f || box)?.focus({ preventScroll: true });
    }, 30);
    const h2 = box?.querySelector('h2');
    if (h2 && box) {
      if (!h2.id) h2.id = 'dlgT';
      box.setAttribute('aria-labelledby', h2.id);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !box) return;
      const q = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => !(x as HTMLButtonElement).disabled && x.offsetParent !== null);
      if (!q.length) return;
      const a = q[0];
      const z = q[q.length - 1];
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      } else if (!box.contains(document.activeElement)) {
        e.preventDefault();
        a.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      const r = ret.current as HTMLElement | null;
      if (r && document.contains(r)) r.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <div
      id="modal"
      className={open ? 'on' : ''}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div id="dlg" ref={dlg} role="dialog" aria-modal="true" tabIndex={-1}>
        {open && children}
      </div>
    </div>
  );
}
