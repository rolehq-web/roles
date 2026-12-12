'use client';
/* State of the in-app screens. Discover, Requests and Matches come from the backend (syncMatching: /matching APIs);
   the rest (chat, invite, meetings…) has no backend API yet, so this store plays the backend's part.
   Keyed by role where the job seeker and the recruiter each have their own copy. */
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { SALARY, type Profile, type ReceivedRequest, type SentRequest, type RoleRow } from '@/constants/demo-data';
import type { MatchCard, MatchRequest, MyJob, Role } from '@/types/api';
import { matchingService } from '@/services/matching.service';
import { jobsService } from '@/services/jobs.service';
import { chatService } from '@/services/chat.service';
import type { MatchingList, RealtimeEvent } from '@/services/realtime';
import { errMsg } from '@/services/api-client';
import { cardToProfile } from '@/features/matching/lib/cards';
import { expText, JOB_TYPE, payText } from '@/features/jobs/lib/job-utils';
import { filterDeck } from '@/features/discover/lib/deck-filter';
import { useSession } from './session-store';
import { closeModal, toast, openModal, useUi } from './ui-store';
import { navigate } from '@/lib/navigation';
import { ROUTES } from '@/constants/routes';
import { lsGet, lsSet } from '@/lib/storage';

/* ---------- types ---------- */

export interface AttachedFile {
  name: string;
  size: number;
  img: boolean;
  url: string;
}

export type MsgKind = 'them' | 'me' | 'att' | 'attf' | 'mtgp' | 'mtgc' | 'ghost' | 'nhmsg' | 'nh' | 'hire' | 'hireai' | 'confai' | 'confc';
export interface Msg {
  k: MsgKind;
  text?: string;
  file?: AttachedFile;
  who?: string;
  role?: string;
  /** Backend messages: their id, the match (thread) they belong to, whether you sent them, and when. */
  id?: number;
  matchId?: number;
  mine?: boolean;
  at?: string;
  /** A shared resume (opened through the chat API, never a stored link). */
  resume?: boolean;
}

/** A backend chat (one per job seeker + recruiter, whatever jobs they matched for), by its oldest match's card id. */
export interface LiveChat {
  matchId: number;
  /** The jobs this chat is about (titles, oldest match first). */
  jobs: string[];
  status: 'active' | 'closed';
  unread: number;
  preview: string;
  updatedAt: string;
  /** Newest message loaded (polling asks for newer ones) and oldest (scrolling up asks for older). */
  lastId: number;
  oldestId: number;
  hasMore: boolean;
  loaded: boolean;
  /** The other side has read your messages up to this id. */
  seenUpTo: number;
}

export interface SysNote {
  title: string;
  text: string;
  /** Optional link inside the note. */
  link?: { label: string; action: 'openMerakiChat' };
}

export interface Meeting {
  opts: Array<[string, number[]]>;
  st: 'proposed' | 'confirmed';
  pick: [string, number] | null;
  cand: string;
}

export interface Reminder {
  at: number;
  t: string;
  x: string;
  who: string;
  sent: boolean;
}

type ByRole<T> = Record<Role, T>;
export type FriendState = 'verified' | 'verifying' | 'invited' | 'removed';

export const TIMES = ['10:00', '11:30', '14:00', '16:30'];
/** Rows of `roles` before the recruiter's real jobs: none (the demo jobs are gone). */
export const ROLES_BASE = 0;
const CANDIDATE_WEEKLY = 10;

export interface AppState {
  credits: number;
  /** A recruiter's own Credits from the server (GET /account/standing), 0 until loaded. */
  recCredits: number;
  people: Profile[];
  companies: Profile[];
  req: ByRole<ReceivedRequest[]>;
  sent: ByRole<SentRequest[]>;
  roles: RoleRow[];
  idx: ByRole<number>;
  mIdx: ByRole<number>;
  seen: ByRole<string[]>;
  rejected: ByRole<string[]>;
  matched: ByRole<string[]>;

  reqSel: ByRole<number>;
  reqTab: 'in' | 'out';
  reqSort: 'auto' | 'expiry' | 'fit' | 'avail';
  reqOpen: string | null;
  reqJob: number | null;
  mTab: 'cards' | 'table' | 'rej';

  chatSel: ByRole<string>;
  threads: ByRole<Record<string, Msg[]>>;
  sys: ByRole<SysNote[]>;
  unread: ByRole<number>;
  notes: Record<string, string>;
  hired: Record<string, boolean>;
  conf: boolean;
  nh: Record<string, boolean>;
  nhC: Record<string, boolean>;
  attachOpen: boolean;

  filt: ByRole<string[]>;
  fadd: ByRole<Record<string, string[]>>;
  sal: ByRole<{ min: number; max: number; neg: boolean }>;

  ghost: boolean;
  ghostE: boolean;
  tier: number;
  warnN: number;

  mtg: Meeting | null;
  cal: { y: number; m: number; sel: string[]; tm: Record<string, number[]>; fade: boolean };
  pk: { y: number; m: number; d: string | null; t: number | null };
  reminders: Reminder[];

  inv: { friends: Array<[string, FriendState]>; bal: ByRole<number>; debt: number };
  cnt: { h: number; r: number; j: number };
  cntSeen: boolean;

  /** Profile being viewed, and whether it was opened from search (a "peer" of the same kind). */
  pid: string | null;
  peer: string | null;
  /** The match being revealed. */
  rid: string | null;
  /** Job description shown in the pop-up (index into roles). */
  jd: number;
  editJob: number | null;
  /** Discover search box. */
  srchOpen: boolean;

  /** Discover / Requests / Matches from the backend. */
  live: {
    loaded: ByRole<boolean>;
    /** Card ids of the Discover deck, best fit first. */
    deck: ByRole<string[]>;
    /** Job seekers: a published card is needed to send a request. */
    canRequest: boolean;
    /** Recruiters: the job they are hiring for on Discover, and the job id of each row of `roles`. */
    jobId: number | null;
    roleIds: number[];
    /** Founders in limited access: swipes used today, counted on the server (null = no daily limit). */
    swipesToday: number | null;
    /** Chats by card id, newest conversation first in chatOrder. */
    chats: Record<string, LiveChat>;
    chatOrder: string[];
    /** Every matched card's id → the id of its chat (two jobs with the same recruiter share one chat). */
    chatOf: Record<string, string>;
    /** The real-time socket is open (services/realtime.ts): the chat screen doesn't poll. */
    realtime: boolean;
    /** Chats (card id) where the other side is writing: shown as "typing…" until this time (ms). */
    typing: Record<string, number>;
  };
}

export type AppActions = {
  set: (fn: (s: AppState) => void) => void;
  spendCredit: (id: string) => boolean;
  sendRequest: (id: string) => void;
  recordSwipe: (dir: 'left' | 'right', id: string) => void;
  resetDeck: () => void;
  acceptReq: () => void;
  rejectReq: () => void;
  answerReq: (id: string, ok: boolean) => void;
  undoReject: (id: string) => void;
  ensureThread: (id: string) => void;
  openChat: (id: string) => void;
  sendMsg: (text: string) => void;
  attach: (kind: string) => void;
  attachFile: (f: AttachedFile) => void;
  markHired: () => void;
  confirmJoin: () => void;
  notHired: (id: string) => void;
  deleteChat: (id: string) => void;
  saveNote: (id: string, text: string) => void;
  setGhostE: (v: boolean) => void;
  invVerify: () => void;
  invLie: () => void;
  invReset: () => void;
  giveReferral: (id: string, note: string) => void;
  removeReferral: (id: string) => void;
  sendMeeting: () => void;
  confirmSlot: () => void;
  remTick: () => void;
  saveRole: (row: RoleRow) => void;
  deleteRole: (i: number) => void;
  resetFilters: () => void;
};

/* ---------- helpers that read the state ---------- */

const role = (): Role => useSession.getState().role;

export function findProfile(s: Pick<AppState, 'people' | 'companies'>, id: string | null | undefined): Profile | undefined {
  if (!id) return undefined;
  return s.companies.find((x) => x.id === id) || s.people.find((x) => x.id === id);
}
export const isCompany = (s: Pick<AppState, 'companies'>, x: Profile | undefined) => !!x && s.companies.some((c) => c.id === x.id);

/** Every card the user has: jobs for job seekers, job seekers for recruiters (deck, requests and matches). */
export function allDeck(s: AppState, r: Role): Profile[] {
  return r === 'candidate' ? s.companies : s.people;
}
export function ghostCo(s: AppState, r: Role, x: Profile | undefined) {
  return r === 'candidate' && x?.id === 'meraki' && s.ghostE;
}
/** The Discover deck (from the backend), best fit first, narrowed by the Filters pop-up (`all` = without the filters). */
export function deckOf(s: AppState, r: Role, all = false): Profile[] {
  const sn = s.seen[r];
  const cards = s.live.deck[r].map((id) => findProfile(s, id)).filter((x): x is Profile => !!x && sn.indexOf(x.id) < 0);
  return all ? cards : filterDeck(cards, r, s.filt[r], s.sal[r]);
}

/** Stands in when a profile is not loaded (a link to a card that is gone): never a real person. */
export const NOBODY: Profile = { id: '', ini: '?', name: 'This profile', sub: '', fit: 0, color: 'var(--ink-600)', desc: '', stats: [], tags: [], strengths: '', growth: '', ref: '', role: '' };
export function isClosedChat(s: AppState, r: Role, id: string) {
  if (s.live.chats[id]) return s.live.chats[id].status === 'closed';
  return r === 'employer' ? !!s.nh[id] : !!s.nhC[id];
}
export function anyHired(s: AppState) {
  return Object.values(s.hired).some(Boolean);
}

/* ---------- optional daily Credit limit (job seekers), kept in this browser ---------- */

export interface CreditLimit {
  wk: number;
  limit: number;
  used: number[];
}
export function weekStart() {
  const d = new Date();
  const k = (d.getDay() + 6) % 7;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - k);
  return d.getTime();
}
/** When this week's free Credits reset: next Monday, 00:00 ("Mon 7 Dec"). */
export function creditsResetText() {
  const d = new Date(weekStart() + 7 * 864e5);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
}
export const dayIndex = () => (new Date().getDay() + 6) % 7;
export function getCreditLimit(): CreditLimit {
  const c = lsGet<CreditLimit | null>('role_cl', null);
  if (!c || c.wk !== weekStart()) return { wk: weekStart(), limit: c ? c.limit : 0, used: [0, 0, 0, 0, 0, 0, 0] };
  return c;
}
export const saveCreditLimit = (c: CreditLimit) => lsSet('role_cl', c);

/* ---------- "send request" warning: shown until the first confirmed request, per role ---------- */
export function sendOk(r: Role) {
  return lsGet<string>('role-sendok-' + r, '') === '1';
}
export function markSendOk(r: Role) {
  lsSet('role-sendok-' + r, '1');
}

/* ---------- dates for meetings ---------- */
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function fmtDay(k: string) {
  const p = k.split('-');
  const d = new Date(+p[0], +p[1] - 1, +p[2]);
  return DAYS[d.getDay()] + ' ' + +p[2] + ' ' + MONTHS[+p[1] - 1].slice(0, 3);
}
export function fmtDateTime(d: Date) {
  const two = (n: number) => (n < 10 ? '0' : '') + n;
  return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) + ', ' + two(d.getHours()) + ':' + two(d.getMinutes());
}
export function meetingAt(m: Meeting | null): Date | null {
  if (!m || !m.pick) return null;
  const p = m.pick[0].split('-');
  const t = TIMES[m.pick[1]].split(':');
  return new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1]);
}

/* ---------- initial state ---------- */

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const FRIENDS: Array<[string, FriendState]> = [['Meera Iyer', 'verified'], ['Kabir Shah', 'verified'], ['Tara Nair', 'verified'], ['Dev Malhotra', 'verifying'], ['Anaya Rao', 'invited']];

function initialState(): AppState {
  return {
    credits: CANDIDATE_WEEKLY,
    recCredits: 0,
    people: [],
    companies: [],
    req: { candidate: [], employer: [] },
    sent: { candidate: [], employer: [] },
    roles: [],
    idx: { candidate: 0, employer: 0 },
    mIdx: { candidate: 0, employer: 0 },
    seen: { candidate: [], employer: [] },
    rejected: { candidate: [], employer: [] },
    matched: { candidate: [], employer: [] },
    reqSel: { candidate: 0, employer: 0 },
    reqTab: 'in',
    reqSort: 'auto',
    reqOpen: null,
    reqJob: null,
    mTab: 'cards',
    chatSel: { candidate: 'role', employer: 'role' },
    threads: { candidate: { role: [] }, employer: { role: [] } },
    // rôle.'s one-way notes: none until the server sends them (no made-up notifications)
    sys: { candidate: [], employer: [] },
    unread: { candidate: 0, employer: 0 },
    notes: {},
    hired: {},
    conf: false,
    nh: {},
    nhC: {},
    attachOpen: false,
    filt: { candidate: [], employer: [] },
    fadd: { candidate: {}, employer: {} },
    sal: { candidate: { ...SALARY.def.candidate }, employer: { ...SALARY.def.employer } },
    ghost: false,
    ghostE: false,
    tier: 1,
    warnN: 1,
    mtg: null,
    cal: { y: 0, m: 0, sel: [], tm: {}, fade: false },
    pk: { y: 0, m: 0, d: null, t: null },
    reminders: [],
    inv: { friends: clone(FRIENDS), bal: { candidate: 6, employer: 6 }, debt: 0 },
    cnt: { h: 38, r: 126, j: 842 },
    cntSeen: false,
    pid: null,
    peer: null,
    rid: null,
    jd: 0,
    editJob: null,
    srchOpen: false,
    live: { loaded: { candidate: false, employer: false }, deck: { candidate: [], employer: [] }, canRequest: false, jobId: null, roleIds: [], swipesToday: null, chats: {}, chatOrder: [], chatOf: {}, realtime: false, typing: {} },
  };
}

const NH_MSG =
  "Studio Meraki regrets to inform you that, in a highly competitive field, they won't be moving forward with your application. Thank you for your time, and we wish you the very best.";

/* ---------- the store ---------- */

export const useApp = create<AppState & AppActions>()(
  immer((set, get) => ({
    ...initialState(),

    set: (fn) => set(fn),

    spendCredit: (id) => {
      if (role() !== 'candidate') return true;
      const s = get();
      if (s.sent.candidate.some((x) => x.id === id)) return true;
      const c = getCreditLimit();
      if (c.limit && c.used[dayIndex()] >= c.limit) {
        toast('Daily limit reached: ' + c.limit + ' Credit' + (c.limit === 1 ? '' : 's') + '.', 'Tap your Credits to change or remove the limit.');
        return false;
      }
      if (s.credits <= 0) {
        toast('No Credits left this week.', 'They reset on Monday. Invite a friend to earn more.');
        return false;
      }
      set((d) => {
        d.credits--;
      });
      c.used[dayIndex()] += 1;
      saveCreditLimit(c);
      return true;
    },

    /** "Send a request" from a profile or a job description. */
    sendRequest: (id) => {
      const r = role();
      markSendOk(r);
      const s = get();
      const x = findProfile(s, id);
      if (x?.live) {
        if (r === 'candidate' && !s.live.canRequest) return toastPublishFirst();
        if (!get().spendCredit(id)) return;
        void liveSwipe(x, 'right');
        return;
      }
      if (!get().spendCredit(id)) return;
      if (r === 'candidate' && x && s.sent.candidate.every((q) => q.id !== x.id))
        set((d) => {
          d.sent.candidate.unshift({ id: x.id, st: 'Sent just now' });
        });
      const job = x && isCompany(s, x) ? (jdModalOpen() ? s.roles[s.jd]?.[0] : x.role) : '';
      toast(
        'Request sent to ' + (x ? x.name : 'them') + '.',
        r === 'candidate' ? (job ? 'Filed under their ' + job + ' rôle. ' : '') + 'It used 1 Credit. ' + get().credits + ' left this week.' : 'They have 15 days to reply.',
      );
    },

    /** A card left the Discover deck: rejected (left) or requested (right). Credits are spent by the caller. */
    recordSwipe: (dir, id) => {
      const r = role();
      const x = findProfile(get(), id);
      if (!x) return;
      // Browsing without a job: × just skips the card (nothing to pass on), ✓ asks for a job first
      if (x.browse) {
        if (dir === 'right') return toastPostJobFirst();
        set((d) => {
          d.live.deck[r] = d.live.deck[r].filter((cid) => cid !== x.id);
          const n = d.live.deck[r].length;
          d.idx[r] = n ? d.idx[r] % n : 0;
        });
        return;
      }
      if (x.live) {
        void liveSwipe(x, dir);
        return;
      }
      set((d) => {
        if (dir === 'right') {
          if (d.sent[r].every((q) => q.id !== x.id)) d.sent[r].unshift({ id: x.id, st: 'Sent just now' });
        } else d.rejected[r].push(x.id);
        d.seen[r].push(x.id);
      });
      const n = deckOf(get(), r).length;
      set((d) => {
        d.idx[r] = n ? d.idx[r] % n : 0;
      });
      if (dir === 'right') toast('Request sent to ' + x.name + '.', r === 'candidate' ? 'It used 1 Credit. ' + get().credits + ' left this week.' : 'Next: Open Requests to track it.');
      else toast(x.name + ' was rejected.', 'Nothing is sent to them.');
    },

    resetDeck: () => {
      const r = role();
      if (get().live.loaded[r]) {
        void syncMatching();
        return;
      }
      set((d) => {
        d.seen[r] = [];
        d.rejected[r] = [];
        d.idx[r] = 0;
      });
    },

    acceptReq: () => {
      const r = role();
      const s = get();
      const i = Math.min(s.reqSel[r], s.req[r].length - 1);
      const rq = s.req[r][i];
      if (!rq) return;
      const live = findProfile(s, rq.id)?.live;
      if (live?.applicationId && rq.applied) {
        void liveAnswer(rq.id, live.applicationId, true, true);
        return;
      }
      if (live?.requestId) {
        void liveAnswer(rq.id, live.requestId, true);
        return;
      }
      set((d) => {
        d.req[r].splice(i, 1);
        if (d.matched[r].indexOf(rq.id) < 0) d.matched[r].push(rq.id);
        d.rid = rq.id;
        d.reqOpen = null;
      });
      get().ensureThread(rq.id);
      navigate(ROUTES.reveal);
    },

    rejectReq: () => {
      const r = role();
      const s = get();
      const i = Math.min(s.reqSel[r], s.req[r].length - 1);
      const rq = s.req[r][i];
      if (!rq) return;
      const p = findProfile(s, rq.id);
      if (p?.live?.applicationId && rq.applied) {
        void liveAnswer(rq.id, p.live.applicationId, false, true);
        return;
      }
      if (p?.live?.requestId) {
        void liveAnswer(rq.id, p.live.requestId, false);
        return;
      }
      set((d) => {
        d.req[r].splice(i, 1);
        d.sys[r].push({ title: 'Request update', text: 'You rejected the request from ' + p?.name + '. They have been told so, gently, and thanked for their interest.' });
        d.unread[r]++;
        d.reqSel[r] = 0;
        d.reqOpen = null;
      });
      toast(p?.name + ' was rejected.', 'A note was added to your rôle. chat.');
    },

    answerReq: (id, ok) => {
      const r = role();
      const i = get().req[r].findIndex((x) => x.id === id);
      if (i < 0) return;
      set((d) => {
        d.reqSel[r] = i;
      });
      closeModal();
      if (ok) get().acceptReq();
      else get().rejectReq();
    },

    undoReject: (id) => {
      const r = role();
      const passId = findProfile(get(), id)?.live?.passId;
      if (passId) {
        void liveUndoPass(id, passId);
        return;
      }
      set((d) => {
        d.rejected[r] = d.rejected[r].filter((x) => x !== id);
      });
      toast('Restored to your deck.');
    },

    ensureThread: (id) => {
      const r = role();
      // a match's chat starts empty and loads from the backend
      if (findProfile(get(), id)?.live) {
        if (!get().threads[r][id]) set((d) => void (d.threads[r][id] = []));
        return;
      }
      if (!get().threads[r][id])
        set((d) => {
          d.threads[r][id] = [{ k: 'them', text: 'Thank you for connecting. Shall we find a time this week?' }];
        });
    },

    openChat: (card) => {
      const r = role();
      // another job with the same recruiter / job seeker: their one chat
      const id = get().live.chatOf[card] || card;
      get().ensureThread(id);
      set((d) => {
        d.chatSel[r] = id;
      });
      navigate(ROUTES.chat);
    },

    sendMsg: (text) => {
      const r = role();
      if (!text.trim()) return;
      const chat = get().live.chats[get().chatSel[r]];
      if (chat) {
        void liveSendText(get().chatSel[r], chat.matchId, text.trim());
        return;
      }
      set((d) => {
        d.threads[r][d.chatSel[r]].push({ k: 'me', text: text.trim() });
      });
    },

    attach: (kind) => {
      const r = role();
      const chat = get().live.chats[get().chatSel[r]];
      if (chat && kind === 'Resume from rôle.') {
        set((d) => void (d.attachOpen = false));
        void liveSendResume(get().chatSel[r], chat.matchId);
        return;
      }
      set((d) => {
        d.attachOpen = false;
        d.threads[r][d.chatSel[r]].push({ k: 'att', text: kind });
      });
      toast(kind + ' attached.');
    },

    attachFile: (f) => {
      const r = role();
      set((d) => {
        d.attachOpen = false;
        d.threads[r][d.chatSel[r]].push({ k: 'attf', file: f });
      });
      toast(f.name + ' sent.');
    },

    markHired: () => {
      const s = get();
      const id = s.chatSel.employer;
      if (s.hired[id]) {
        const strip = (t?: Msg[]) => (t ? t.filter((m) => ['hire', 'hireai', 'confai', 'confc'].indexOf(m.k) < 0) : t);
        set((d) => {
          d.hired[id] = false;
          d.conf = false;
          d.threads.employer[id] = strip(d.threads.employer[id]) || [];
          if (d.threads.candidate.meraki) d.threads.candidate.meraki = strip(d.threads.candidate.meraki) || [];
          d.sys.candidate = d.sys.candidate.filter((z) => z.title !== 'You are hired');
          d.sys.employer = d.sys.employer.filter((z) => z.title !== 'Hire confirmed');
        });
        toast('Hire undone.', 'The 3 Credits you earned were taken back. The chat stays open.');
        return;
      }
      const p = findProfile(s, id) || { name: 'the candidate' };
      set((d) => {
        d.hired[id] = true;
        d.conf = false;
        d.pid = id;
        d.chatSel.candidate = 'meraki';
        d.threads.employer[id].push({ k: 'hire' });
        d.threads.candidate.meraki = d.threads.candidate.meraki || [];
        d.threads.candidate.meraki.push({ k: 'hireai', role: 'Product Designer' });
        d.sys.candidate.unshift({ title: 'You are hired', text: 'Studio Meraki marked you as hired.', link: { label: 'Open your chat to confirm', action: 'openMerakiChat' } });
        d.unread.candidate++;
      });
      navigate(ROUTES.hire);
      toast('Hire marked. ' + p.name + ' has been asked to confirm.', 'Post your announcement or skip it. You earned 3 Credits. Tap Undo hired if this was a mistake.');
    },

    confirmJoin: () => {
      const s = get();
      if (!anyHired(s) || s.conf) return;
      set((d) => {
        d.conf = true;
        d.threads.candidate.meraki.push({ k: 'confc' });
        Object.keys(d.hired).forEach((id) => {
          if (!d.hired[id] || !d.threads.employer[id]) return;
          const p = findProfile(d, id) || { name: 'The candidate', role: 'Product Designer' };
          d.threads.employer[id].push({ k: 'confai', who: p.name, role: p.role });
        });
        d.sys.employer.unshift({ title: 'Hire confirmed', text: 'Your new hire confirmed the rôle. Open the chat to see the message.' });
        d.unread.employer++;
      });
      navigate(ROUTES.hire);
      toast('Rôle confirmed', 'Your announcement is ready. Post it or skip it.');
    },

    notHired: (id) => {
      closeModal();
      const p = findProfile(get(), id) || { name: 'the candidate' };
      set((d) => {
        d.nh[id] = true;
        d.nhC.meraki = true;
        d.threads.employer[id].push({ k: 'nh', who: p.name });
        d.threads.candidate.meraki = d.threads.candidate.meraki || [];
        d.threads.candidate.meraki.push({ k: 'nhmsg', text: NH_MSG });
        d.sys.candidate.unshift({ title: 'Application update', text: 'Studio Meraki has closed your application. Open the chat to read their note.' });
        d.unread.candidate++;
      });
      toast('Marked as not selected.', 'You earned 3 Credits. The chat is now read-only.');
    },

    deleteChat: (id) => {
      closeModal();
      const r = role();
      set((d) => {
        if (r === 'employer') {
          delete d.threads.employer[id];
          delete d.nh[id];
          delete d.notes[id];
          d.matched.employer = d.matched.employer.filter((x) => x !== id);
        } else {
          delete d.threads.candidate[id];
          delete d.nhC[id];
          d.matched.candidate = d.matched.candidate.filter((x) => x !== id);
        }
        d.chatSel[r] = 'role';
      });
      toast('Chat deleted.', r === 'employer' ? 'The chat and your notes are gone. This cannot be undone.' : 'The chat is gone from your side. This cannot be undone.');
    },

    saveNote: (id, text) => {
      set((d) => {
        d.notes[id] = text;
      });
      closeModal();
      toast('Note saved');
    },

    setGhostE: (v) => {
      if (get().ghostE === v) return;
      const on = "Studio Meraki isn't hiring at the moment. This chat stays open, but replies may be slower.";
      const off = 'Studio Meraki is hiring again.';
      set((d) => {
        d.ghostE = v;
        (
          [
            ['candidate', 'meraki'],
            ['employer', 'aarav'],
          ] as Array<[Role, string]>
        ).forEach(([side, id]) => {
          const t = d.threads[side][id];
          const closed = side === 'employer' ? d.nh[id] : d.nhC[id];
          if (t && !closed) t.push({ k: 'ghost', text: v ? on : off });
        });
        d.sys.candidate.unshift(
          v
            ? { title: 'Hiring paused', text: "Studio Meraki isn't hiring at the moment. Your request is on hold." }
            : { title: 'Hiring again', text: 'Studio Meraki is hiring again. Your request is back in their queue.' },
        );
        d.unread.candidate++;
      });
      toast(v ? 'Ghost mode is on.' : 'Ghost mode is off.', v ? 'You are hidden from Discovery. No Credit penalties while it is on.' : 'Candidates were told you are hiring again.');
    },

    invVerify: () => {
      const r = role();
      const I = get().inv;
      const pay = Math.min(2, I.debt);
      const gain = 2 - pay;
      set((d) => {
        const f = d.inv.friends.find((x) => x[1] === 'verifying' || x[1] === 'invited');
        if (f) f[1] = 'verified';
        else d.inv.friends.push(['New friend ' + (d.inv.friends.length + 1), 'verified']);
        d.inv.debt -= pay;
        d.inv.bal[r] += gain;
      });
      toast('A friend verified.', gain ? 'You earned ' + gain + ' Credit' + (gain === 1 ? '' : 's') + '.' : 'The reward went to the Credits you owed.');
    },

    invLie: () => {
      const r = role();
      const I = get().inv;
      const fi = I.friends.map((f, i) => [f, i] as const).filter(([f]) => f[1] === 'verified').slice(-1)[0];
      if (!fi) {
        toast('No verified friend to remove.');
        return;
      }
      const P = r === 'candidate' ? 2 : 3;
      const b = I.bal[r];
      const take = Math.min(P, b);
      const owe = P - take;
      const cw = (n: number) => n + ' Credit' + (n === 1 ? '' : 's');
      set((d) => {
        d.inv.friends[fi[1]][1] = 'removed';
        d.inv.bal[r] = b - take;
        d.inv.debt += owe;
        d.sys[r].unshift({
          title: 'Invite update',
          text: owe
            ? "Your friend's profile was removed for false details. " + (take ? cw(take) + ' ' + (take === 1 ? 'was' : 'were') + ' taken back and ' : '') + cw(owe) + ' will come off your next Credits.'
            : "Your friend's profile was removed for false details. " + P + ' Credits were taken back.',
        });
        d.unread[r]++;
      });
      toast('A friend was removed.', 'Their account is deleted. ' + P + ' Credits come off your total.');
    },

    invReset: () =>
      set((d) => {
        d.inv = { friends: clone(FRIENDS), bal: { candidate: 6, employer: 6 }, debt: 0 };
      }),

    giveReferral: (id, note) => {
      const x = findProfile(get(), id);
      if (!x) return;
      set((d) => {
        const p = findProfile(d, id)!;
        p.ref = 'Studio Meraki has referred ' + p.name;
        p.refBy = 'Studio Meraki';
        p.refNote = note;
      });
      closeModal();
      toast('Referral given.', x.name + ' now shows your badge.');
    },

    removeReferral: (id) => {
      const x = findProfile(get(), id);
      if (!x) return;
      set((d) => {
        const p = findProfile(d, id)!;
        p.ref = '';
        p.refBy = '';
        p.refNote = '';
        d.sys.candidate.push({ title: 'Referral removed', text: 'Studio Meraki has removed a referral from your profile.' });
        d.unread.candidate++;
      });
      closeModal();
      toast('Referral removed.', x.name + ' was told in their rôle. chat.');
    },

    sendMeeting: () => {
      const c = get().cal;
      if (!c.sel.length) {
        toast('Pick at least 1 date.');
        return;
      }
      for (const k of c.sel)
        if (!c.tm[k].length) {
          toast('Add a time for ' + fmtDay(k) + '.');
          return;
        }
      const send = () => {
        const cc = get().cal;
        const o = cc.sel.map((k) => [k, cc.tm[k].slice()] as [string, number[]]);
        const id = get().chatSel.employer;
        set((d) => {
          d.mtg = { opts: o, st: 'proposed', pick: null, cand: id };
          d.pk = { y: 0, m: 0, d: null, t: null };
          d.threads.employer[id].push({ k: 'mtgp' });
          d.threads.candidate.meraki = d.threads.candidate.meraki || [];
          d.threads.candidate.meraki.push({ k: 'mtgp' });
          d.unread.candidate++;
          d.cal.sel = [];
          d.cal.tm = {};
          d.cal.fade = false;
        });
        closeModal();
        toast(o.length + ' meeting option' + (o.length === 1 ? '' : 's') + ' sent.', 'A summary is in both chats. They pick one.');
      };
      if (c.sel.length < 3) {
        set((d) => {
          d.cal.fade = true;
        });
        setTimeout(send, 650);
      } else send();
    },

    confirmSlot: () => {
      const { pk, mtg } = get();
      if (!mtg || pk.d == null || pk.t == null) {
        toast('Pick a date and a time.');
        return;
      }
      const id = mtg.cand;
      set((d) => {
        d.mtg!.st = 'confirmed';
        d.mtg!.pick = [pk.d!, pk.t!];
        d.threads.employer[id] = d.threads.employer[id] || [];
        d.threads.employer[id].push({ k: 'mtgc' });
        d.threads.candidate.meraki.push({ k: 'mtgc' });
        d.unread.employer++;
      });
      closeModal();
      toast('Meeting confirmed.', 'A summary is in the chat. Reminders are set for both of you.');
      const at = meetingAt(get().mtg);
      if (!at) return;
      const who = findProfile(get(), id)?.name || 'the candidate';
      const rem: Reminder[] = [
        { at: at.getTime() - 864e5, t: 'Reminder: meeting tomorrow', x: fmtDateTime(at) + ' IST', who, sent: false },
        { at: at.getTime() - 72e5, t: 'Reminder: meeting in 2 hours', x: fmtDateTime(at) + ' IST', who, sent: false },
      ].map((r) => ({ ...r, sent: r.at <= Date.now() }));
      set((d) => {
        d.reminders = rem;
      });
      try {
        if (window.Notification && Notification.permission === 'default') void Notification.requestPermission();
      } catch {
        /* ignore */
      }
    },

    remTick: () => {
      let changed = false;
      const due = get().reminders.filter((r) => !r.sent && Date.now() >= r.at);
      if (!due.length) return;
      set((d) => {
        d.reminders.forEach((r) => {
          if (r.sent || Date.now() < r.at) return;
          r.sent = true;
          changed = true;
          (['employer', 'candidate'] as Role[]).forEach((side) => {
            d.sys[side].push({ title: r.t, text: 'Your meeting with ' + (side === 'employer' ? r.who : 'Studio Meraki') + ' is on ' + r.x + '.' });
            d.unread[side]++;
          });
        });
      });
      due.forEach((r) => {
        toast(r.t, r.x);
        try {
          if (window.Notification && Notification.permission === 'granted') new Notification('rôle. · ' + r.t, { body: r.x });
        } catch {
          /* ignore */
        }
      });
    },

    saveRole: (row) => {
      const e = get().editJob;
      set((d) => {
        if (e != null) d.roles[e] = row;
        else d.roles.push(row);
        d.editJob = null;
      });
    },

    deleteRole: (i) => {
      // one of the recruiter's real jobs: deleted on the server, then the list is loaded again
      const jobId = get().live.roleIds[i];
      if (jobId != null) {
        void jobsService.remove(jobId).then((j) => {
          if (j.code !== 1) return toast(errMsg(j));
          toast('Job deleted.', 'Requests still waiting on it were declined.');
          void syncMatching();
        });
        return;
      }
    },

    resetFilters: () => {
      const r = role();
      set((d) => {
        d.filt[r] = [];
        d.fadd[r] = {};
        d.sal[r] = { ...SALARY.def[r] };
      });
    },
  })),
);

/* The job description pop-up is open: requests from it are filed under that rôle. */
function jdModalOpen() {
  return useUi.getState().modal?.kind === 'jd';
}

/** Open a profile page. */
export function openProfile(id: string, peer = false) {
  useApp.getState().set((d) => {
    d.pid = id;
    d.peer = peer ? id : null;
  });
  navigate(ROUTES.profile(id));
}

/** "Send a request": warns once per role before the first one. */
export function askSend(id: string) {
  if (findProfile(useApp.getState(), id)?.browse) return toastPostJobFirst();
  if (sendOk(role())) useApp.getState().sendRequest(id);
  else openModal('sendwarn', id);
}

/* ---------- Discover / Requests / Matches from the backend ---------- */

/** Recruiters browsing without an open job: a request is always for one of their jobs. */
export function toastPostJobFirst() {
  toast('Post a job first.', 'Every request is for one of your jobs. Post a job, then send requests from Discover.');
}

function toastPublishFirst() {
  toast('Publish your profile card first.', 'Recruiters read your card before they answer. Open Edit profile and press Save.');
}

/** A recruiter's job as a row of `roles`: [title, details, pay, description, what is expected]. */
function roleRow(j: MyJob): RoleRow {
  const city = (j.location || 'India').split(/[,(]/)[0].trim();
  const mode = { onsite: 'On-site', remote: 'Remote', hybrid: 'Hybrid' }[j.work_mode] || 'On-site';
  return [j.title, [JOB_TYPE[j.job_type], city, city.toLowerCase() === mode.toLowerCase() ? null : mode].filter(Boolean).join(' · '), payText(j), j.description || '', 'Experience: ' + expText(j)];
}

const agoText = (iso: string) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
  return days <= 0 ? 'today' : days === 1 ? '1 day ago' : days + ' days ago';
};

/** The line under a received request. */
function requestLine(card: MatchCard): string {
  if (card.kind === 'job') return 'Wants to talk to you about the ' + card.job.title + ' rôle at ' + card.job.company_name + '.';
  return 'Sent a request for your ' + (card.job?.title || '') + ' rôle.';
}

function sentLine(q: MatchRequest): Pick<SentRequest, 'st' | 'status'> {
  if (q.status === 'declined') return { st: 'Declined. They were thanked for their interest.', status: 'declined' };
  if (q.status === 'expired') return { st: 'Expired after 15 days without an answer.', status: 'expired' };
  return { st: 'Sent ' + agoText(q.created_at) + ' · expires in ' + q.days_left + ' day' + (q.days_left === 1 ? '' : 's'), status: 'pending' };
}

let syncing: Promise<void> | null = null;

/**
 * Loads the deck, both request boxes, the matches and the passed cards (and a recruiter's jobs) into the store.
 * The screens call it when they open; swipes and answers update the store at once and call it again when needed.
 */
export function syncMatching(): Promise<void> {
  if (syncing) return syncing;
  syncing = (async () => {
    const r = role();
    let jobId = useApp.getState().live.jobId;
    let myJobs: MyJob[] = [];
    if (r === 'employer') {
      const mj = await matchingService.myJobs();
      myJobs = mj.code === 1 && mj.data ? mj.data.jobs : [];
      if (!myJobs.some((j) => j.id === jobId)) jobId = myJobs[0]?.id ?? null;
    }
    const [deck, inbox, outbox, matches, passes] = await Promise.all([
      matchingService.deck(jobId),
      matchingService.requests('received'),
      matchingService.requests('sent'),
      matchingService.matches(),
      matchingService.passes(),
    ]);
    if (deck.code !== 1) toast(errMsg(deck));

    const profiles = new Map<string, Profile>();
    const put = (p: Profile) => {
      const old = profiles.get(p.id);
      profiles.set(p.id, old ? { ...old, ...p, live: { ...old.live!, ...p.live! } } : p);
    };
    const cards = deck.data?.cards || [];
    cards.forEach((c) => put(cardToProfile(c)));
    const received = inbox.data?.requests || [];
    const sent = outbox.data?.requests || [];
    received.forEach((q) => put(cardToProfile(q.card, q.source === 'application' ? { applicationId: q.id } : { requestId: q.id })));
    sent.forEach((q) => put(cardToProfile(q.card, { requestId: q.id })));
    (passes.data?.passes || []).forEach((p) => put(cardToProfile(p.card, { passId: p.id })));
    // matches last: their cards carry the name and contact details
    (matches.data?.matches || []).forEach((m) => put(cardToProfile(m.card, { matchId: m.id, matchedAt: m.matched_at })));

    const roleIds = myJobs.map((j) => j.id);
    useApp.getState().set((d) => {
      const list = [...profiles.values()];
      if (r === 'candidate') d.companies = list;
      else {
        d.people = list;
        d.roles = myJobs.map(roleRow);
        d.live.roleIds = roleIds;
        d.live.jobId = deck.data?.job_id ?? jobId;
        d.live.swipesToday = deck.data?.swipes_today ?? null;
      }
      d.live.deck[r] = cards.map((c) => c.card_id);
      d.live.canRequest = !!deck.data?.can_request;
      if (r === 'candidate' && deck.data?.credits) d.credits = deck.data.credits.left;
      d.live.loaded[r] = true;
      d.req[r] = received.map((q) => receivedRow(q, roleIds));
      d.sent[r] = sent.map((q) => ({ id: q.card.card_id, ...sentLine(q) }));
      d.matched[r] = (matches.data?.matches || []).map((m) => m.card.card_id);
      d.rejected[r] = (passes.data?.passes || []).map((p) => p.card.card_id);
      d.seen[r] = [];
      d.idx[r] = 0;
      if (d.reqSel[r] >= d.req[r].length) d.reqSel[r] = 0;
    });
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}

/** One line of Requests → Received (a request, or an application to a recruiter's job). */
function receivedRow(q: MatchRequest, roleIds: number[]) {
  return {
    id: q.card.card_id,
    d: q.source === 'application' ? 'Applied for your ' + (q.card.job?.title || '') + ' rôle.' : requestLine(q.card),
    exp: q.days_left ?? 99, // an application doesn't expire: last when sorted by expiry
    applied: q.source === 'application' || undefined,
    ago: Math.max(0, Math.floor((Date.now() - new Date(q.created_at).getTime()) / 864e5)),
    job: q.card.kind === 'candidate' && q.card.job ? roleIds.indexOf(q.card.job.id) : undefined,
  };
}

/** Real time (matching:changed): loads again only the lists that changed (never the deck), and merges their cards
    into the ones already here. Nothing to do before the matching screens loaded once: they load everything then. */
export async function refreshMatching(lists: MatchingList[]) {
  const r = role();
  if (!lists.length || !useApp.getState().live.loaded[r]) return;
  const want = new Set(lists);
  const [inbox, outbox, matches] = await Promise.all([
    want.has('received') ? matchingService.requests('received') : null,
    want.has('sent') ? matchingService.requests('sent') : null,
    want.has('matches') ? matchingService.matches() : null,
  ]);
  const received = inbox?.code === 1 && inbox.data ? inbox.data.requests : null;
  const sent = outbox?.code === 1 && outbox.data ? outbox.data.requests : null;
  const matched = matches?.code === 1 && matches.data ? matches.data.matches : null;

  const fresh: Profile[] = [];
  received?.forEach((q) => fresh.push(cardToProfile(q.card, q.source === 'application' ? { applicationId: q.id } : { requestId: q.id })));
  sent?.forEach((q) => fresh.push(cardToProfile(q.card, { requestId: q.id })));
  // matches last: their cards carry the name and contact details
  matched?.forEach((m) => fresh.push(cardToProfile(m.card, { matchId: m.id, matchedAt: m.matched_at })));

  useApp.getState().set((d) => {
    if (role() !== r) return; // switched account meanwhile
    const list = r === 'candidate' ? d.companies : d.people;
    fresh.forEach((p) => {
      const at = list.findIndex((x) => x.id === p.id);
      if (at < 0) list.push(p);
      else list[at] = { ...list[at], ...p, live: { ...list[at].live!, ...p.live! } };
    });
    if (received) d.req[r] = received.map((q) => receivedRow(q, d.live.roleIds));
    if (sent) d.sent[r] = sent.map((q) => ({ id: q.card.card_id, ...sentLine(q) }));
    if (matched) {
      d.matched[r] = matched.map((m) => m.card.card_id);
      // a card that just matched leaves the deck
      d.live.deck[r] = d.live.deck[r].filter((id) => !d.matched[r].includes(id));
    }
    if (d.reqSel[r] >= d.req[r].length) d.reqSel[r] = 0;
  });
}

/** Job seekers: this week's Credits from the server, for the top bar on any page (Discover also loads them). */
export async function loadCredits() {
  if (role() !== 'candidate') return;
  const j = await matchingService.credits();
  if (j.code === 1 && j.data) {
    const left = j.data.credits.left;
    useApp.getState().set((d) => void (d.credits = left));
  }
}

/** Recruiters: the job the Discover deck is for. */
export function setHiringFor(jobId: number) {
  useApp.getState().set((d) => void (d.live.jobId = jobId));
  return syncMatching();
}

/** Puts a match into the store (its card now has the name and contact details) and opens the reveal. */
function landMatch(oldId: string, match: { id: number; card: MatchCard }) {
  const r = role();
  const p = cardToProfile(match.card, { matchId: match.id });
  useApp.getState().set((d) => {
    const list = r === 'candidate' ? d.companies : d.people;
    const i = list.findIndex((x) => x.id === oldId);
    if (i >= 0) list[i] = p;
    else list.push(p);
    d.req[r] = d.req[r].filter((q) => q.id !== oldId);
    d.sent[r] = d.sent[r].filter((q) => q.id !== oldId);
    d.live.deck[r] = d.live.deck[r].filter((id) => id !== oldId);
    if (d.matched[r].indexOf(p.id) < 0) d.matched[r].unshift(p.id);
    d.rid = p.id;
    d.reqOpen = null;
  });
  navigate(ROUTES.reveal);
}

/** A swipe (or "Send a request") on a backend card. The deck drops it at once; a refusal reloads everything. */
async function liveSwipe(x: Profile, dir: 'left' | 'right') {
  const r = role();
  const live = x.live!;
  useApp.getState().set((d) => {
    d.live.deck[r] = d.live.deck[r].filter((id) => id !== x.id);
    const n = d.live.deck[r].length;
    d.idx[r] = n ? d.idx[r] % n : 0;
  });
  const j = await matchingService.swipe({ job_id: live.jobId, candidate_id: live.candidateId, action: dir === 'right' ? 'request' : 'pass' });
  // the server counts the Credits: take its number (the store spent one already, before asking)
  const credits = j.data?.credits;
  if (credits) useApp.getState().set((d) => void (d.credits = credits.left));
  // founders: the server's count of today's swipes (the store counted this one already, before asking)
  const used = j.data?.swipes_today;
  if (used != null) useApp.getState().set((d) => void (d.live.swipesToday = used));
  if (j.code !== 1 || !j.data) {
    toast(errMsg(j));
    void syncMatching();
    return;
  }
  if (j.data.match) {
    toast("It's a match with " + (r === 'candidate' ? x.name : 'this job seeker') + '.', 'They had asked you already. Their details are open now.');
    landMatch(x.id, j.data.match);
    return;
  }
  if (j.data.request) {
    const q = j.data.request;
    useApp.getState().set((d) => {
      const list = r === 'candidate' ? d.companies : d.people;
      const p = list.find((y) => y.id === x.id);
      if (p?.live) p.live.requestId = q.id;
      if (d.sent[r].every((y) => y.id !== x.id)) d.sent[r].unshift({ id: x.id, st: 'Sent just now · expires in ' + q.days_left + ' days', status: 'pending' });
    });
    toast(
      'Request sent to ' + (r === 'candidate' ? x.name : 'this job seeker') + '.',
      r === 'candidate' ? 'Filed under their ' + x.role + ' rôle. It used 1 Credit. ' + useApp.getState().credits + ' left this week.' : 'They have 15 days to reply. Track it in Requests.',
    );
    return;
  }
  // a pass: the Rejected tab needs its id to undo it
  const passes = await matchingService.passes();
  const found = passes.data?.passes.find((p) => p.card.card_id === x.id);
  useApp.getState().set((d) => {
    const list = r === 'candidate' ? d.companies : d.people;
    const p = list.find((y) => y.id === x.id);
    if (p?.live && found) p.live.passId = found.id;
    if (d.rejected[r].indexOf(x.id) < 0) d.rejected[r].unshift(x.id);
  });
  toast((r === 'candidate' ? x.name : 'This job seeker') + ' was passed.', 'Nothing is sent to them. You can undo it in Matches → Rejected.');
}

/** Accept (a match) or decline a request sent to you, or (recruiters) an application. */
async function liveAnswer(id: string, requestId: number, accept: boolean, application = false) {
  const r = role();
  const j = application
    ? accept ? await matchingService.acceptApplication(requestId) : await matchingService.declineApplication(requestId)
    : accept ? await matchingService.accept(requestId) : await matchingService.decline(requestId);
  if (j.code !== 1) {
    toast(errMsg(j));
    void syncMatching();
    return;
  }
  const match = accept ? (j.data as { match?: { id: number; card: MatchCard } } | undefined)?.match : undefined;
  if (match) {
    landMatch(id, match);
    return;
  }
  useApp.getState().set((d) => {
    d.req[r] = d.req[r].filter((q) => q.id !== id);
    d.reqSel[r] = 0;
    d.reqOpen = null;
  });
  toast(application ? 'Application declined.' : 'Request declined.', application ? 'They see it as not selected in their applications.' : 'They are told so, gently, and thanked for their interest.');
}

async function liveUndoPass(id: string, passId: number) {
  const r = role();
  const j = await matchingService.undoPass(passId);
  if (j.code !== 1) {
    toast(errMsg(j));
    return;
  }
  useApp.getState().set((d) => {
    d.rejected[r] = d.rejected[r].filter((x) => x !== id);
  });
  toast('Restored to your deck.');
  void syncMatching();
}

/* ---------- Chat from the backend (one thread per match) ---------- */

/** A backend message as a thread line. */
function toMsg(m: import('@/types/api').ChatMessage, matchId: number): Msg {
  const base = { id: m.id, matchId, mine: m.mine, at: m.created_at };
  if (m.kind === 'text') return { ...base, k: m.mine ? 'me' : 'them', text: m.text || '' };
  if (m.kind === 'resume') return { ...base, k: 'attf', resume: true, file: { name: 'Resume', size: 0, img: false, url: '' } };
  return { ...base, k: 'attf', file: { name: m.file!.name, size: m.file!.size, img: m.file!.type === 'jpg' || m.file!.type === 'png', url: '' } };
}

const previewOf = (m: Msg) => (m.k === 'attf' ? (m.resume ? 'Resume shared' : m.file?.name || 'File') : m.text || '');

/** Adds messages to a thread (no doubles: polling and sending can return the same one). */
function addMessages(id: string, matchId: number, list: Msg[], where: 'end' | 'start' = 'end') {
  const r = role();
  useApp.getState().set((d) => {
    const t = d.threads[r][id] || (d.threads[r][id] = []);
    const have = new Set(t.map((m) => m.id).filter(Boolean));
    const fresh = list.filter((m) => !have.has(m.id));
    if (where === 'end') t.push(...fresh);
    else t.unshift(...fresh);
    const c = d.live.chats[id];
    if (c && fresh.length) {
      const ids = t.map((m) => m.id || 0).filter(Boolean);
      c.lastId = Math.max(c.lastId, ...ids);
      c.oldestId = Math.min(...ids);
      if (where === 'end') {
        const last = fresh[fresh.length - 1];
        c.preview = previewOf(last);
        c.updatedAt = last.at || c.updatedAt;
        d.live.chatOrder = [id, ...d.live.chatOrder.filter((x) => x !== id)];
      }
    }
  });
}

/** The chat list: which matches have a thread, their unread counts and last message. */
export async function syncChats() {
  const j = await chatService.list();
  if (j.code !== 1 || !j.data) return;
  const r = role();
  const chats = j.data.chats;
  useApp.getState().set((d) => {
    const next: Record<string, LiveChat> = {};
    const chatOf: Record<string, string> = {};
    chats.forEach((c) => {
      const old = d.live.chats[c.card_id];
      (c.jobs || []).forEach((j) => (chatOf[j.card_id] = c.card_id));
      next[c.card_id] = {
        matchId: c.match_id,
        jobs: (c.jobs || []).map((j) => j.title || 'Job'),
        status: c.status,
        unread: c.unread,
        preview: c.last_message ? (c.last_message.mine ? 'You: ' : '') + c.last_message.preview : 'Say hello',
        updatedAt: c.updated_at,
        lastId: old?.lastId ?? 0,
        oldestId: old?.oldestId ?? 0,
        hasMore: old?.hasMore ?? false,
        loaded: old?.loaded ?? false,
        seenUpTo: old?.seenUpTo ?? 0,
      };
      if (!d.threads[r][c.card_id]) d.threads[r][c.card_id] = [];
    });
    d.live.chats = next;
    d.live.chatOrder = chats.map((c) => c.card_id);
    d.live.chatOf = chatOf;
    // the open chat was picked by another of the pair's cards: move to the chat's own id
    const open = d.chatSel[r];
    if (chatOf[open] && chatOf[open] !== open) d.chatSel[r] = chatOf[open];
  });
}

/** Opens a thread: its newest page, then marks it read. */
export async function loadChat(id: string) {
  const c = useApp.getState().live.chats[id];
  if (!c) return;
  const j = await chatService.messages(c.matchId);
  if (j.code !== 1 || !j.data) return toast(errMsg(j));
  const page = j.data;
  const r = role();
  useApp.getState().set((d) => {
    d.threads[r][id] = page.messages.map((m) => toMsg(m, c.matchId));
    const lc = d.live.chats[id];
    if (lc) {
      lc.loaded = true;
      lc.hasMore = page.has_more;
      lc.status = page.status;
      lc.seenUpTo = page.seen_up_to;
      lc.lastId = page.messages.length ? page.messages[page.messages.length - 1].id : 0;
      lc.oldestId = page.messages.length ? page.messages[0].id : 0;
    }
  });
  await markChatRead(id);
}

/** Older messages (scrolling up). */
export async function loadOlderChat(id: string) {
  const c = useApp.getState().live.chats[id];
  if (!c || !c.hasMore || !c.oldestId) return;
  const j = await chatService.messages(c.matchId, { before: c.oldestId });
  if (j.code !== 1 || !j.data) return toast(errMsg(j));
  const more = j.data.has_more;
  addMessages(id, c.matchId, j.data.messages.map((m) => toMsg(m, c.matchId)), 'start');
  useApp.getState().set((d) => {
    if (d.live.chats[id]) d.live.chats[id].hasMore = more;
  });
}

/** New messages in the open thread (the chat screen asks every few seconds). */
export async function pollChat(id: string) {
  const c = useApp.getState().live.chats[id];
  if (!c || !c.loaded) return;
  const j = await chatService.messages(c.matchId, { after: c.lastId });
  if (j.code !== 1 || !j.data) return;
  const seen = j.data.seen_up_to;
  const status = j.data.status;
  useApp.getState().set((d) => {
    const lc = d.live.chats[id];
    if (lc) {
      lc.seenUpTo = Math.max(lc.seenUpTo, seen); // never back: a chat:read event may have come in meanwhile
      lc.status = status;
    }
  });
  if (j.data.messages.length) {
    addMessages(id, c.matchId, j.data.messages.map((m) => toMsg(m, c.matchId)));
    await markChatRead(id);
  }
}

/** "typing…" stays this long after the last typing event (the other side sends one every 2.5 s while writing). */
const TYPING_SHOW_MS = 4000;

/** An event from the real-time socket (services/realtime.ts). */
export function handleRealtime(e: RealtimeEvent) {
  if (e.type === 'matching:changed') return; // features/chat/hooks.ts: refreshMatching, a moment later
  const s = useApp.getState();
  // (re)connected: catch up on whatever happened while the socket was down
  if (e.type === 'ready') {
    void syncChats().then(() => {
      const open = useApp.getState().chatSel[role()];
      if (open) void pollChat(open);
    });
    return;
  }
  const id = Object.keys(s.live.chats).find((k) => s.live.chats[k].matchId === e.chat_id);
  if (!id) {
    // a chat this tab doesn't know yet (a new match): load the list
    if (e.type === 'message:new') void syncChats();
    return;
  }
  if (e.type === 'chat:read') {
    s.set((d) => {
      const c = d.live.chats[id];
      if (c) c.seenUpTo = Math.max(c.seenUpTo, e.seen_up_to);
    });
    return;
  }
  if (e.type === 'typing') {
    const until = Date.now() + TYPING_SHOW_MS;
    s.set((d) => void (d.live.typing[id] = until));
    // gone when no new "typing" came meanwhile
    setTimeout(() => {
      if ((useApp.getState().live.typing[id] || 0) <= Date.now()) useApp.getState().set((d) => void delete d.live.typing[id]);
    }, TYPING_SHOW_MS + 50);
    return;
  }

  const c = s.live.chats[id];
  const msg = toMsg(e.message, c.matchId);
  if (c.loaded) {
    addMessages(id, c.matchId, [msg]);
  } else {
    s.set((d) => {
      const lc = d.live.chats[id];
      if (!lc) return;
      lc.preview = (msg.mine ? 'You: ' : '') + previewOf(msg);
      lc.updatedAt = msg.at || lc.updatedAt;
      d.live.chatOrder = [id, ...d.live.chatOrder.filter((x) => x !== id)];
    });
  }
  if (msg.mine) return;
  // their message arrived: they stopped typing, and they have read everything before it (the server moves their read
  // pointer to their own message), so your earlier messages get ✓✓
  s.set((d) => {
    delete d.live.typing[id];
    const lc = d.live.chats[id];
    if (lc && msg.id) lc.seenUpTo = Math.max(lc.seenUpTo, msg.id);
  });
  // their message in the chat that is open on screen: read at once; anywhere else: one more unread
  const onScreen = c.loaded && s.chatSel[role()] === id && document.visibilityState === 'visible'
    && window.location.pathname.startsWith(ROUTES.chat);
  if (onScreen) void markChatRead(id);
  else s.set((d) => void (d.live.chats[id].unread += 1));
}

/** Marks the thread read up to its newest loaded message. */
export async function markChatRead(id: string) {
  const c = useApp.getState().live.chats[id];
  if (!c || !c.lastId) return;
  if (c.unread) useApp.getState().set((d) => void (d.live.chats[id].unread = 0));
  await chatService.markRead(c.matchId, c.lastId);
}

async function liveSendText(id: string, matchId: number, text: string) {
  const j = await chatService.sendText(matchId, text);
  if (j.code !== 1 || !j.data) return toast(errMsg(j));
  addMessages(id, matchId, [toMsg(j.data.message, matchId)]);
}

async function liveSendResume(id: string, matchId: number) {
  const j = await chatService.sendResume(matchId);
  if (j.code !== 1 || !j.data) return toast(errMsg(j));
  addMessages(id, matchId, [toMsg(j.data.message, matchId)]);
  toast('Resume shared.', 'They see your default resume. Change it in Account → Resumes.');
}

/** Sends a file into the open backend chat. */
export async function sendChatFile(file: File, onProgress?: (percent: number) => void) {
  const s = useApp.getState();
  const id = s.chatSel[role()];
  const c = s.live.chats[id];
  if (!c) return false;
  const j = await chatService.sendFile(c.matchId, file, onProgress);
  if (j.code !== 1 || !j.data) {
    toast(errMsg(j));
    return true;
  }
  addMessages(id, c.matchId, [toMsg(j.data.message, c.matchId)]);
  toast(file.name + ' sent.');
  return true;
}

/** Opens a file or shared resume from a chat in a new tab. */
export async function openChatFile(m: Msg) {
  if (!m.matchId || !m.id) return;
  const tab = window.open('', '_blank');
  const r = await chatService.file(m.matchId, m.id);
  if ('url' in r) {
    if (tab) tab.location.href = r.url;
    return;
  }
  if ('error' in r) {
    tab?.close();
    toast(r.error);
    return;
  }
  const url = URL.createObjectURL(r.blob);
  if (tab && (r.blob.type === 'application/pdf' || r.blob.type.startsWith('image/'))) tab.location.href = url;
  else {
    tab?.close();
    const a = document.createElement('a');
    a.href = url;
    a.download = m.file?.name || 'file';
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
