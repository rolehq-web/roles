/* Proxy: browser → /api/v1/* (same origin, no CORS) → backend.
   Adds the secret api-key on the server so it never ships to the browser.
   Set BACKEND_URL and API_KEY in frontend/.env.local */
const BACKEND = (process.env.BACKEND_URL || 'http://localhost:5020').replace(/\/$/, '');
const PASS = ['token', 'authorization', 'accept-language', 'content-type'];

async function proxy(req, { params }) {
  const { path } = await params;
  const url = BACKEND + '/api/v1/' + path.map(encodeURIComponent).join('/') + new URL(req.url).search;
  const headers = { 'api-key': process.env.API_KEY || '' };
  PASS.forEach((h) => { const v = req.headers.get(h); if (v) headers[h] = v; });
  const init = { method: req.method, headers };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    init.body = await req.arrayBuffer();
  }
  try {
    const r = await fetch(url, init);
    return new Response(await r.arrayBuffer(), {
      status: r.status,
      headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' },
    });
  } catch (e) {
    return Response.json({ code: 0, message: 'Server is not reachable. Is the backend running on ' + BACKEND + '?' }, { status: 502 });
  }
}

export const GET = proxy, POST = proxy, PUT = proxy, DELETE = proxy;
export const dynamic = 'force-dynamic';
