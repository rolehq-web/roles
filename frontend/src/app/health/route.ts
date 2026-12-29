/* GET /health: for an uptime pinger (e.g. UptimeRobot or cron-job.org every 10 minutes).
   On Render's free plan both services sleep after 15 minutes without visitors. One ping here keeps
   the frontend awake and, by calling the backend's /health, the backend too.
   Always 200 while the frontend runs; `backend` says whether the backend answered in time. */
export const dynamic = 'force-dynamic';

const BACKEND = (process.env.BACKEND_URL || 'http://localhost:5020').replace(/\/$/, '');
const BACKEND_WAIT_MS = 8000;

export async function GET() {
  let backend: 'ok' | 'down' = 'down';
  try {
    const r = await fetch(BACKEND + '/health', { cache: 'no-store', signal: AbortSignal.timeout(BACKEND_WAIT_MS) });
    if (r.ok) backend = 'ok';
  } catch {
    // Asleep, starting or down: the ping has still started waking it
  }
  return Response.json(
    { status: 'ok', backend, uptime_seconds: Math.round(process.uptime()) },
    { headers: { 'cache-control': 'no-store' } },
  );
}
