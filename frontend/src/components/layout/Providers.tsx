'use client';
import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { registerNavigator } from '@/lib/navigation';
import { useApp } from '@/store/app-store';
import { useSession } from '@/store/session-store';
import { Toaster } from '@/components/ui/Toaster';
import { ModalRoot } from '@/components/modals/ModalRoot';

/* Rows and option cards flash clay for a moment before their click runs. */
const BARS = '.opt,.rolerow,button.vrow,button.req,.jrow';
const PICKED = '.btn,.mini,.opt,.chip,.seg button';

/** App-wide wiring: router for non-React code, toast, pop-ups, click feedback, meeting reminders. */
export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    registerNavigator((p) => router.push(p));
  }, [router]);

  // read the saved session once the page is on screen (see skipHydration in session-store)
  useEffect(() => {
    void useSession.persist.rehydrate();
  }, []);

  useEffect(() => {
    const delay = (e: MouseEvent) => {
      const o = (e.target as Element | null)?.closest<HTMLElement>(BARS);
      if (!o || o.dataset.go || (o as HTMLButtonElement).disabled) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      o.classList.add('sel');
      setTimeout(() => {
        o.dataset.go = '1';
        o.click();
        delete o.dataset.go;
        o.classList.remove('sel');
      }, 150);
    };
    const pick = (e: MouseEvent) => {
      const b = (e.target as Element | null)?.closest(PICKED);
      if (!b) return;
      b.classList.add('picked');
      setTimeout(() => b.classList.remove('picked'), 260);
    };
    document.addEventListener('click', delay, true);
    document.addEventListener('click', pick, true);
    return () => {
      document.removeEventListener('click', delay, true);
      document.removeEventListener('click', pick, true);
    };
  }, []);

  useEffect(() => {
    const tick = () => useApp.getState().remTick();
    const first = setTimeout(tick, 2000);
    const id = setInterval(tick, 30000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  return (
    <>
      {children}
      <ModalRoot />
      <Toaster />
    </>
  );
}
