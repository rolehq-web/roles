import { api } from './api-client';
import { useSession } from '@/store/session-store';
import type { ApiResponse, ResumeList, ResumeUploadSignature } from '@/types/api';

/** A job seeker's saved resumes (Account → Resumes). Every call answers the whole list. */
export const resumeService = {
  /** The list (the resume from verification is copied in the first time). */
  list: () => api<ResumeList>('GET', '/resumes'),
  /**
   * Upload: the backend signs the upload, the browser sends the file straight to Cloudinary (resumes/<user id>),
   * then the backend checks Cloudinary's answer and saves the link. The new resume becomes the default.
   * Answers the list, or an error message.
   */
  async upload(file: File, name: string, tags: string): Promise<ApiResponse<ResumeList>> {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const sig = await api<ResumeUploadSignature>('POST', '/resumes/upload-signature', { file_type: ext });
    if (sig.code !== 1 || !sig.data) return { code: sig.code, message: sig.message };

    const { upload_url, max_mb: _maxMb, ...fields } = sig.data;
    const fd = new FormData();
    fd.append('file', file);
    Object.entries(fields).forEach(([k, v]) => fd.append(k, String(v)));
    let up: { public_id?: string; version?: number; signature?: string; error?: { message?: string } };
    try {
      const res = await fetch(upload_url, { method: 'POST', body: fd });
      up = await res.json();
    } catch {
      return { code: 0, message: 'Could not upload the file. Check your connection and try again.' };
    }
    if (up.error || !up.public_id || !up.version || !up.signature) return { code: 0, message: up.error?.message || 'The upload failed. Please try again.' };

    return api<ResumeList>('POST', '/resumes', { public_id: up.public_id, version: up.version, signature: up.signature, file_name: file.name, name, tags });
  },
  /** Open: a Cloudinary link that works for a few minutes. url null = the file is still on our server (use file()). */
  link: (id: number) => api<{ url: string | null; expires_in_seconds: number | null }>('GET', `/resumes/${id}/link`),
  makeDefault: (id: number) => api<ResumeList>('PUT', `/resumes/${id}/default`),
  remove: (id: number) => api<ResumeList>('DELETE', `/resumes/${id}`),
  /** The file itself (needs the login token, so it is fetched, not linked). null when it can't be read. */
  async file(id: number): Promise<Blob | null> {
    const { token } = useSession.getState();
    try {
      const res = await fetch(`/api/v1/resumes/${id}/file`, { headers: token ? { token } : {}, cache: 'no-store' });
      const type = res.headers.get('content-type') || '';
      if (!res.ok || type.includes('application/json')) return null;
      return await res.blob();
    } catch {
      return null;
    }
  },
};
