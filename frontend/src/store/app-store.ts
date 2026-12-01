'use client';
/* State of the in-app demo screens (discover, requests, matches, chat, invite…).
   These screens have no backend API yet, so this store plays the backend's part.
   Keyed by role where the job seeker and the recruiter each have their own copy. */
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import {
  COMPANIES, PEOPLE, REQ_SEED, SENT_SEED, RESUMES_SEED, ROLES_SEED, SALARY, FILTERS,
  type Profile, type ReceivedRequest, type SentRequest, type RoleRow,
} from '@/constants/demo-data';
import type { Role } from '@/types/api';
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
export const ROLES_BASE = ROLES_SEED.length;
const CANDIDATE_WEEKLY = 10;

export interface AppState {
  credits: number;
  people: Profile[];
  companies: Profile[];
  req: ByRole<ReceivedRequest[]>;
  sent: ByRole<SentRequest[]>;
  roles: RoleRow[];
  resumes: typeof RESUMES_SEED;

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

/** Profiles the user swipes through: companies for job seekers, job seekers for recruiters. */
export function allDeck(s: AppState, r: Role): Profile[] {
  return r === 'candidate' ? s.companies : s.people;
}
export function ghostCo(s: AppState, r: Role, x: Profile | undefined) {
  return r === 'candidate' && x?.id === 'meraki' && s.ghostE;
}
export function deckOf(s: AppState, r: Role): Profile[] {
  const sn = s.seen[r];
  return allDeck(s, r).filter((x) => !ghostCo(s, r, x) && sn.indexOf(x.id) < 0);
}
export function isClosedChat(s: AppState, r: Role, id: string) {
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
    people: clone(PEOPLE),
    companies: clone(COMPANIES),
    req: clone(REQ_SEED),
    sent: clone(SENT_SEED),
    roles: [...clone(ROLES_SEED), ...lsGet<RoleRow[]>('role_jobs', [])],
    resumes: clone(RESUMES_SEED),
    idx: { candidate: 0, employer: 0 },
    mIdx: { candidate: 0, employer: 0 },
    seen: { candidate: [], employer: [] },
    rejected: { candidate: [], employer: [] },
    matched: { candidate: ['meraki', 'kaleido', 'northline', 'supari'], employer: ['aarav', 'priya', 'kabir', 'zoya', 'ananya'] },
    reqSel: { candidate: 0, employer: 0 },
    reqTab: 'in',
    reqSort: 'auto',
    reqOpen: null,
    reqJob: null,
    mTab: 'cards',
    chatSel: { candidate: 'role', employer: 'aarav' },
    threads: {
      candidate: { role: [], meraki: [{ k: 'them', text: 'Thank you for connecting. Shall we find a time this week?' }] },
      employer: { role: [], aarav: [{ k: 'them', text: 'Thank you for connecting. I am free for a call any afternoon this week.' }] },
    },
    sys: {
      candidate: [
        { title: 'Welcome to rôle.', text: 'Your profile is verified. You get 10 free Credits every week. Browsing is free. A request costs 1 Credit.' },
        { title: 'Request expiring', text: 'Kaleido Films has not answered your request yet. It expires in 7 days.' },
        { title: 'Request expired', text: 'Your request to Northline Accounts expired after 15 days. They may be busy. You can try again later.' },
      ],
      employer: [
        { title: 'Welcome to rôle.', text: 'Your company is verified. Candidates see your badge on your profile and card.' },
        { title: 'Reply needed', text: 'Aarav Shah is waiting for your reply. A reply within 24 hours earns 2 Credits. No reply by 15 days costs 6 Credits in all.' },
        { title: 'Credits alert', text: 'Your Credits have halved. Not hiring right now? Switch on Ghost mode to protect the rest.' },
      ],
    },
    unread: { candidate: 1, employer: 2 },
    notes: {},
    hired: {},
    conf: false,
    nh: {},
    nhC: {},
    attachOpen: false,
    filt: { candidate: ['Hybrid'], employer: ['Design and Creative'] },
    fadd: { candidate: {}, employer: {} },
    sal: { candidate: { ...SALARY.def.candidate }, employer: { ...SALARY.def.employer } },
    ghost: false,
    ghostE: false,
    tier: 1,
    warnN: 1,
    mtg: null,
    cal: { y: 0, m: 0, sel: [], tm: {}, fade: false },
    pk: { y: 0, m: 0, d: null, t: null },
    reminders: lsGet<Reminder[]>('role_rem', []),
    inv: { friends: clone(FRIENDS), bal: { candidate: 6, employer: 6 }, debt: 0 },
    cnt: { h: 38, r: 126, j: 842 },
    cntSeen: false,
    pid: null,
    peer: null,
    rid: null,
    jd: 0,
    editJob: null,
    srchOpen: false,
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
      set((d) => {
        d.rejected[r] = d.rejected[r].filter((x) => x !== id);
      });
      toast('Restored to your deck.');
    },

    ensureThread: (id) => {
      const r = role();
      if (!get().threads[r][id])
        set((d) => {
          d.threads[r][id] = [{ k: 'them', text: 'Thank you for connecting. Shall we find a time this week?' }];
        });
    },

    openChat: (id) => {
      const r = role();
      get().ensureThread(id);
      set((d) => {
        d.chatSel[r] = id;
      });
      navigate(ROUTES.chat);
    },

    sendMsg: (text) => {
      const r = role();
      if (!text.trim()) return;
      set((d) => {
        d.threads[r][d.chatSel[r]].push({ k: 'me', text: text.trim() });
      });
    },

    attach: (kind) => {
      const r = role();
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
      lsSet('role_rem', rem);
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
      if (changed) lsSet('role_rem', get().reminders);
    },

    saveRole: (row) => {
      const e = get().editJob;
      set((d) => {
        if (e != null) d.roles[e] = row;
        else d.roles.push(row);
        d.editJob = null;
      });
      lsSet('role_jobs', get().roles.slice(ROLES_BASE));
    },

    deleteRole: (i) => {
      if (i < ROLES_BASE) return;
      set((d) => {
        d.roles.splice(i, 1);
        d.req.employer.forEach((r) => {
          if (r.job != null && r.job > i) r.job--;
        });
      });
      lsSet('role_jobs', get().roles.slice(ROLES_BASE));
      toast('Job deleted.');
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
  if (sendOk(role())) useApp.getState().sendRequest(id);
  else openModal('sendwarn', id);
}

export { FILTERS };
