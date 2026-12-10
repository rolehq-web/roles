'use client';
/* Toast message, the open pop-up and the side menu: UI state shared by every page. */
import { create } from 'zustand';

/** Every pop-up the app can show. Each one is a component in src/components/modals. */
export type ModalKind =
  | 'filters' | 'rules' | 'badge' | 'fit' | 'jd' | 'case' | 'report' | 'notes' | 'meeting' | 'slot'
  | 'sendwarn' | 'referral' | 'giveref' | 'delete' | 'nothired' | 'delchat' | 'cmenu' | 'climit'
  | 'job' | 'jobfilters' | 'verifypending' | 'verify' | 'changeemail' | 'changephone';

interface ToastState {
  msg: string;
  note?: string;
  on: boolean;
  seq: number;
}

interface UiState {
  toast: ToastState;
  modal: { kind: ModalKind; arg?: string | number } | null;
  sideHidden: boolean;
  navOpen: boolean;
  /** App pages visited, for the Back button. */
  history: string[];
  pushHistory: (path: string) => void;
  /** Drops the current page and returns the one before it (it is added again when opened). */
  popHistory: () => string | undefined;
  showToast: (msg: string, note?: string) => void;
  hideToast: (seq: number) => void;
  openModal: (kind: ModalKind, arg?: string | number) => void;
  closeModal: () => void;
  toggleSide: () => void;
  setNavOpen: (v: boolean) => void;
}

export const useUi = create<UiState>()((set, get) => ({
  toast: { msg: '', on: false, seq: 0 },
  modal: null,
  sideHidden: false,
  navOpen: false,
  history: [],
  pushHistory: (path) =>
    set((s) => (s.history[s.history.length - 1] === path ? s : { history: [...s.history, path].slice(-40) })),
  popHistory: () => {
    const h = get().history.slice();
    h.pop();
    const prev = h.pop();
    set({ history: h });
    return prev;
  },
  showToast: (msg, note) => set((s) => ({ toast: { msg, note, on: true, seq: s.toast.seq + 1 } })),
  hideToast: (seq) => set((s) => (s.toast.seq === seq ? { toast: { ...s.toast, on: false } } : s)),
  openModal: (kind, arg) => set({ modal: { kind, arg } }),
  closeModal: () => set({ modal: null }),
  toggleSide: () => set((s) => ({ sideHidden: !s.sideHidden })),
  setNavOpen: (navOpen) => set({ navOpen }),
}));

/** Show a toast from anywhere (also outside React). */
export const toast = (msg: string, note?: string) => useUi.getState().showToast(msg, note);
export const openModal = (kind: ModalKind, arg?: string | number) => useUi.getState().openModal(kind, arg);
export const closeModal = () => useUi.getState().closeModal();
