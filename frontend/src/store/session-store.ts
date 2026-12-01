'use client';
/* Logged-in user, token and verification status. Saved in localStorage so a refresh keeps the session. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthData, OnboardingStatus, Role, User } from '@/types/api';
import { SESSION_COOKIE } from '@/constants/routes';

interface SessionState {
  token: string;
  deviceUid: string;
  user: User | null;
  /** Role picked on the public site before sign-up, or the logged-in user's role. */
  role: Role;
  status: OnboardingStatus | null;
  /** The face-match consent box on the verification screens. */
  faceOk: boolean;
  /** True once the saved session has been read from localStorage (after the first render). */
  hydrated: boolean;

  setRole: (r: Role) => void;
  setAuth: (d: AuthData) => void;
  setStatus: (s: OnboardingStatus) => void;
  setFaceOk: (v: boolean) => void;
  getDeviceUid: () => string;
  logout: () => void;
}

function setSessionCookie(on: boolean) {
  if (typeof document === 'undefined') return;
  document.cookie = on
    ? `${SESSION_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`
    : `${SESSION_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

export const useSession = create<SessionState>()(
  persist(
    (set, get) => ({
      token: '',
      deviceUid: '',
      user: null,
      role: 'candidate',
      status: null,
      faceOk: false,
      hydrated: false,

      setRole: (role) => {
        if (!get().token) set({ role });
      },
      setAuth: (d) => {
        setSessionCookie(true);
        set({ token: d.token, deviceUid: d.device_uid || get().deviceUid, user: d.user, role: d.user.role });
      },
      setStatus: (status) =>
        set((s) => ({ status, role: status.role || s.role, faceOk: s.faceOk || !!status.face_match_accepted })),
      setFaceOk: (faceOk) => set({ faceOk }),
      getDeviceUid: () => {
        let d = get().deviceUid;
        if (!d) {
          d = 'web-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
          set({ deviceUid: d });
        }
        return d;
      },
      logout: () => {
        setSessionCookie(false);
        set({ token: '', user: null, status: null, faceOk: false });
      },
    }),
    {
      name: 'role_session',
      partialize: (s) => ({ token: s.token, deviceUid: s.deviceUid, user: s.user, role: s.role, status: s.status, faceOk: s.faceOk }),
      // read in Providers after the first render, so server and browser render the same HTML
      skipHydration: true,
      onRehydrateStorage: () => (s) => {
        setSessionCookie(!!s?.token);
        useSession.setState({ hydrated: true });
      },
    },
  ),
);

export const useHydrated = () => useSession((s) => s.hydrated);
export const useSignedIn = () => useSession((s) => !!s.token);
export const useRole = () => useSession((s) => s.role);
