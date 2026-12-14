/* Runs once when this Next.js server starts (also after Render wakes it from sleep).
   On Render's free plan the frontend and the backend both sleep after 15 minutes without visitors,
   and each takes about a minute to wake. Without this, the backend only starts waking when the
   first API call reaches it, after the frontend is already up: two waits, one after the other.
   Calling the backend's /health here wakes it at the same time as the frontend.
   Not awaited: Next.js waits for register() before it serves pages. */
export function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const backend = (process.env.BACKEND_URL || 'http://localhost:5020').replace(/\/$/, '');
  fetch(backend + '/health', { cache: 'no-store' }).catch(() => {
    // Backend down or still starting: the first API call will try again
  });
}
