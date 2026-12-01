/* One place for every call to the backend.
   Requests go to /api/v1/* on this Next.js server (src/app/api/v1/[...path]/route.ts),
   which adds the secret api-key and forwards them to the backend. */
import type { ApiResponse } from '@/types/api';
import { useSession } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import { ROUTES } from '@/constants/routes';
import { navigate } from '@/lib/navigation';

const BASE = '/api/v1';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

export async function api<T = unknown>(method: Method, path: string, body?: unknown): Promise<ApiResponse<T>> {
  const { token } = useSession.getState();
  const headers: Record<string, string> = { 'Accept-Language': 'en' };
  if (token) headers.token = token;

  const init: RequestInit = { method, headers, cache: 'no-store' };
  if (body instanceof FormData) init.body = body;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(BASE + path, init);
  } catch {
    return { code: 0, message: 'Could not reach the server. Check your connection.' };
  }

  let json: ApiResponse<T>;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    return { code: 0, message: `Unexpected server response (HTTP ${res.status}).` };
  }

  if (res.status === 429) json = { code: 0, message: json.message || 'Too many requests. Try again in a minute.' };
  if (res.status === 403 && (json.data as { verification_failed?: boolean } | undefined)?.verification_failed && token) {
    useSession.getState().logout();
    toast(json.message || 'Your documents could not be verified.', 'Your account can no longer use rôle.');
    navigate(ROUTES.login);
    return json;
  }
  if (json.code === -1 && token) {
    useSession.getState().logout();
    toast('Session expired.', 'Please log in again.');
    navigate(ROUTES.login);
  }
  return json;
}

/** The message to show for a failed response (first field error for validation errors). */
export function errMsg(j: ApiResponse<unknown>): string {
  if (j.code === 2 && j.data && typeof j.data === 'object') {
    const vals = Object.values(j.data as Record<string, string>);
    if (vals.length) return String(vals[0]);
  }
  return j.message || 'Something went wrong.';
}
