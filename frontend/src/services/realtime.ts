/* Real-time chat: one WebSocket per tab, straight to the backend (the /api proxy can't carry a WebSocket).
   1. A short ticket comes through the proxy (it adds the api-key; the login token goes in the header as usual).
   2. The socket opens at the url the backend gave, with the ticket. It receives events; messages are still sent with
      the REST APIs. The only thing sent on it is "typing" (sendTyping).
   3. When it drops, it opens again after 1 s, 2 s, 4 s… (at most 30 s). The chat screen polls while it is down. */
import { chatService } from './chat.service';
import type { ChatMessage } from '@/types/api';

/** The lists of Requests / Matches / Jobs → Applied that a matching:changed event asks to load again. */
export type MatchingList = 'received' | 'sent' | 'matches' | 'applied';

export type RealtimeEvent =
  | { type: 'ready' }
  | { type: 'matching:changed'; lists: MatchingList[] }
  | { type: 'message:new'; chat_id: number; message: ChatMessage }
  | { type: 'chat:read'; chat_id: number; seen_up_to: number }
  | { type: 'typing'; chat_id: number };

type Handlers = {
  onEvent: (event: RealtimeEvent) => void;
  /** true once the socket is open and the server said ready; false when it drops. */
  onStatus: (connected: boolean) => void;
};

const MAX_WAIT_MS = 30_000;
/** While writing, "typing" goes out at most this often (the other side shows it a little longer: TYPING_SHOW_MS). */
const TYPING_EVERY_MS = 2500;

/** The open socket of this tab (null while connecting or down). */
let live: WebSocket | null = null;
const lastTyping: Record<number, number> = {};

/** Tells the other side of this chat that you are writing (nothing happens while the socket is down). */
export function sendTyping(chatId: number) {
  const now = Date.now();
  if (!live || live.readyState !== WebSocket.OPEN || now - (lastTyping[chatId] || 0) < TYPING_EVERY_MS) return;
  lastTyping[chatId] = now;
  live.send(JSON.stringify({ type: 'typing', chat_id: chatId }));
}

/** Opens the socket and keeps it open. Returns a function that closes it for good (logout, leaving the app). */
export function startRealtime({ onEvent, onStatus }: Handlers): () => void {
  let ws: WebSocket | null = null;
  let stopped = false;
  let connecting = false; // a ticket is on its way: don't start a second socket
  let tries = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const openLater = () => {
    if (stopped) return;
    const wait = Math.min(MAX_WAIT_MS, 1000 * 2 ** tries) + Math.random() * 1000;
    tries++;
    timer = setTimeout(() => void open(), wait);
  };

  async function open() {
    if (stopped || connecting || ws) return;
    connecting = true;
    const j = await chatService.realtimeTicket();
    connecting = false;
    if (stopped) return;
    if (j.code !== 1 || !j.data) return openLater();

    let socket: WebSocket;
    try {
      socket = new WebSocket(j.data.url + '?ticket=' + encodeURIComponent(j.data.ticket));
    } catch {
      return openLater();
    }
    ws = socket;
    socket.onmessage = (m) => {
      let event: RealtimeEvent;
      try {
        event = JSON.parse(String(m.data));
      } catch {
        return;
      }
      if (event.type === 'ready') {
        tries = 0;
        live = socket;
        onStatus(true);
      }
      onEvent(event);
    };
    socket.onclose = () => {
      if (live === socket) live = null;
      if (ws !== socket) return;
      ws = null;
      onStatus(false);
      openLater();
    };
    socket.onerror = () => socket.close();
  }

  // Back online / tab shown again: don't wait for the next try
  const now = () => {
    if (stopped || ws || connecting || document.visibilityState !== 'visible') return;
    clearTimeout(timer);
    tries = 0;
    void open();
  };
  window.addEventListener('online', now);
  document.addEventListener('visibilitychange', now);

  void open();
  return () => {
    stopped = true;
    clearTimeout(timer);
    window.removeEventListener('online', now);
    document.removeEventListener('visibilitychange', now);
    const socket = ws;
    ws = null;
    if (live === socket) live = null;
    socket?.close();
    onStatus(false);
  };
}
