import { api, upload } from './api-client';
import { useSession } from '@/store/session-store';
import type { ChatMessage, ChatPage, ChatSummary } from '@/types/api';

/** Chat: one thread per match (matchId). */
export const chatService = {
  list: () => api<{ chats: ChatSummary[]; unread_total: number }>('GET', '/chats'),
  /** The newest page; before = older ones (scrolling up); after = newer ones (polling). */
  messages: (matchId: number, q: { before?: number; after?: number } = {}) =>
    api<ChatPage>('GET', `/chats/${matchId}/messages` + (q.before ? '?before=' + q.before : q.after != null ? '?after=' + q.after : '')),
  sendText: (matchId: number, text: string) => api<{ message: ChatMessage }>('POST', `/chats/${matchId}/messages`, { text }),
  /** Job seekers: share their default resume. */
  sendResume: (matchId: number) => api<{ message: ChatMessage }>('POST', `/chats/${matchId}/messages`, { resume: true }),
  sendFile: (matchId: number, file: File, onProgress?: (percent: number) => void) => {
    const fd = new FormData();
    fd.append('file', file);
    return upload<{ message: ChatMessage }>(`/chats/${matchId}/files`, fd, onProgress);
  },
  /** A short ticket to open the real-time socket (services/realtime.ts). */
  realtimeTicket: () => api<{ ticket: string; url: string; expires_in_seconds: number }>('POST', '/chats/realtime-ticket'),
  markRead: (matchId: number, messageId: number) => api<{ read_id: number }>('POST', `/chats/${matchId}/read`, { message_id: messageId }),
  /** A file or shared resume: a link (Cloudinary) or the file itself. */
  async file(matchId: number, messageId: number): Promise<{ url: string } | { blob: Blob } | { error: string }> {
    const { token } = useSession.getState();
    try {
      const res = await fetch(`/api/v1/chats/${matchId}/messages/${messageId}/file`, { headers: token ? { token } : {} });
      if ((res.headers.get('content-type') || '').includes('application/json')) {
        const j = (await res.json()) as { code: number; message: string; data?: { url?: string } };
        return j.code === 1 && j.data?.url ? { url: j.data.url } : { error: j.message || 'Could not open the file.' };
      }
      return { blob: await res.blob() };
    } catch {
      return { error: 'Could not reach the server.' };
    }
  },
};
