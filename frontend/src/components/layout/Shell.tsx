'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useUi } from '@/store/ui-store';
import { useSignedIn } from '@/store/session-store';
import { prefersReducedMotion } from '@/lib/utils';

/**
 * The page frame every route renders into: #shell grid with an optional side menu and the
 * scrolling #main area. `publicFlow` hides the side menu (public site, login, verification).
 */
export function Shell({ side, publicFlow, children }: { side?: ReactNode; publicFlow?: boolean; children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const path = usePathname();
  const first = useRef(true);
  const signedIn = useSignedIn();
  const sideHidden = useUi((s) => s.sideHidden);
  const navOpen = useUi((s) => s.navOpen);
  const setNavOpen = useUi((s) => s.setNavOpen);

  // body classes the stylesheet keys on
  useEffect(() => {
    const b = document.body.classList;
    b.toggle('public-flow', !!publicFlow);
    b.toggle('signed-in', signedIn);
    b.toggle('noside', !publicFlow && sideHidden);
    b.toggle('navopen', !publicFlow && navOpen);
  }, [publicFlow, signedIn, sideHidden, navOpen]);

  // new page: back to the top, close the mobile menu, play the enter animation
  useEffect(() => {
    setNavOpen(false);
    const m = main.current;
    if (!m) return;
    m.scrollTop = 0;
    if (first.current) {
      first.current = false;
      return;
    }
    if (prefersReducedMotion()) return;
    m.classList.remove('scrin');
    void m.offsetWidth;
    m.classList.add('scrin');
  }, [path, setNavOpen]);

  return (
    <>
      <div id="shell">
        {side}
        <main id="main" ref={main}>
          {children}
        </main>
      </div>
      {!publicFlow && (
        <>
          <button className="navtg" aria-label="Show menu" title="Show menu" onClick={() => toggleNav()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <div className="navbk" onClick={() => setNavOpen(false)} />
        </>
      )}
    </>
  );
}

/** Desktop: hide or show the side menu. Narrow screens: open or close it as a drawer. */
export function toggleNav() {
  const ui = useUi.getState();
  if (window.innerWidth < 1000) ui.setNavOpen(!ui.navOpen);
  else {
    ui.toggleSide();
    try {
      window.dispatchEvent(new Event('resize'));
    } catch {
      /* ignore */
    }
  }
}
