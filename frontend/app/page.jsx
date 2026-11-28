import Script from 'next/script';

/* App shell: the rôle. app (public/js/app.js) renders every screen into these nodes. */
export default function Home() {
  return (
    <>
      <div id="shell" suppressHydrationWarning>
        <nav id="side" suppressHydrationWarning />
        <main id="main" suppressHydrationWarning />
      </div>
      <button className="navtg" aria-label="Show menu" title="Show menu" data-toggle-nav>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      <div className="navbk" data-close-nav />
      <div id="modal" suppressHydrationWarning>
        <div id="dlg" role="dialog" aria-modal="true" tabIndex={-1} suppressHydrationWarning />
      </div>
      <div id="toast" className="toast" role="status" aria-live="polite" suppressHydrationWarning />
      <Script src={`/js/app.js?v=${Date.now()}`} strategy="afterInteractive" />
      <Script src={`/js/api.js?v=${Date.now()}`} strategy="afterInteractive" />
      <Script id="shell-events" strategy="afterInteractive">{`
        document.addEventListener('click', function (e) {
          if (e.target.closest('[data-toggle-nav]') && window.toggleNav) window.toggleNav();
          if (e.target.closest('[data-close-nav]')) document.body.classList.remove('navopen');
        });
      `}</Script>
    </>
  );
}
