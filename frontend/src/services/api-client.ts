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
  return settle(res.status, json, token);
}

/**
 * POST form-data with upload progress (fetch can't report it): onProgress gets 0–100 while the file goes up.
 * 100 = the file reached our server; the server still checks and saves it before the answer comes.
 */
export function upload<T = unknown>(path: string, body: FormData, onProgress?: (percent: number) => void): Promise<ApiResponse<T>> {
  const { token } = useSession.getState();
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', BASE + path);
    xhr.setRequestHeader('Accept-Language', 'en');
    if (token) xhr.setRequestHeader('token', token);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      let json: ApiResponse<T>;
      try {
        json = JSON.parse(xhr.responseText) as ApiResponse<T>;
      } catch {
        return resolve({ code: 0, message: `Unexpected server response (HTTP ${xhr.status}).` });
      }
      resolve(settle(xhr.status, json, token));
    };
    xhr.onerror = () => resolve({ code: 0, message: 'Could not reach the server. Check your connection.' });
    xhr.send(body);
  });
}

/**
 * POST form-data to another site (Cloudinary's signed upload) with upload progress. Answers its JSON, or null when
 * the connection failed or the answer wasn't JSON.
 */
export function postForm<T = unknown>(url: string, body: FormData, onProgress?: (percent: number) => void): Promise<T | null> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      try {
        resolve(JSON.parse(xhr.responseText) as T);
      } catch {
        resolve(null);
      }
    };
    xhr.onerror = () => resolve(null);
    xhr.send(body);
  });
}

/** What every answer goes through: too many requests, a failed verification (logged out), an expired session. */
function settle<T>(status: number, answer: ApiResponse<T>, token: string | null | undefined): ApiResponse<T> {
  let json = answer;
  if (status === 429) json = { code: 0, message: json.message || 'Too many requests. Try again in a minute.' };
  if (status === 403 && (json.data as { verification_failed?: boolean } | undefined)?.verification_failed && token) {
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
