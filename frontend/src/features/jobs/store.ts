'use client';
/* Jobs seen on the pages (for the job pop-up), the filter options, and the visitor's saved and applied jobs
   (kept in this browser). Each page loads only its own page of jobs from the backend (see hooks.ts). */
import { create } from 'zustand';
import { jobsService } from '@/services/jobs.service';
import { errMsg } from '@/services/api-client';
import { lsGet, lsSet, lsRemove, lsRaw } from '@/lib/storage';
import { navigate } from '@/lib/navigation';
import { ROUTES } from '@/constants/routes';
import { useSession } from '@/store/session-store';
import { closeModal, toast } from '@/store/ui-store';
import { routeFor } from '@/features/onboarding/lib/flow';
import type { Job } from './lib/job-utils';
import type { JobFacets } from '@/types/api';

interface Applied {
  key: string;
  at: number;
}

interface JobsState {
  /** Every job shown so far, by key (the job pop-up reads it from here). */
  byKey: Record<string, Job>;
  facets: JobFacets | null;
  saved: string[];
  applied: Applied[];
  remember: (jobs: Job[]) => void;
  loadFacets: (force?: boolean) => Promise<void>;
  toggleSave: (key: string) => void;
  isApplied: (key: string) => boolean;
  apply: (key: string) => Promise<void>;
  takePendingApply: () => void;
  clearPersonal: () => void;
}

const PENDING = 'role_pending_apply';
let facetsLoading = false;

export const useJobs = create<JobsState>()((set, get) => ({
  byKey: {},
  facets: null,
  saved: lsGet<string[]>('role_saved', []),
  applied: lsGet<Applied[]>('role_applied', []),

  remember: (jobs) => {
    if (!jobs.length) return;
    const byKey = { ...get().byKey };
    jobs.forEach((j) => (byKey[j.key] = j));
    set({ byKey });
  },

  loadFacets: async (force) => {
    if (facetsLoading || (get().facets && !force)) return;
    facetsLoading = true;
    const j = await jobsService.facets();
    facetsLoading = false;
    if (j.code === 1 && j.data) set({ facets: j.data });
  },

  toggleSave: (key) => {
    const saved = get().saved.slice();
    const i = saved.indexOf(key);
    if (i < 0) saved.push(key);
    else saved.splice(i, 1);
    lsSet('role_saved', saved);
    set({ saved });
    toast(i < 0 ? 'Job saved.' : 'Removed from saved jobs.');
  },

  isApplied: (key) => get().applied.some((a) => a.key === key),

  apply: async (key) => {
    const { token, role } = useSession.getState();
    const job = get().byKey[key];

    // Not a logged-in job seeker: remember the job, send them to sign up, apply right after.
    if (!token || role !== 'candidate') {
      try {
        localStorage.setItem(PENDING, key);
      } catch {
        /* ignore */
      }
      closeModal();
      useSession.getState().setRole('candidate');
      toast('Create your account or log in to apply.', 'We will send your application right after.');
      navigate(token ? ROUTES.home : ROUTES.signup);
      return;
    }
    if (get().isApplied(key)) {
      toast('You already applied to this job.');
      return;
    }

    const j = await jobsService.apply(Number(key.replace('api-', '')));
    const record = () => {
      if (get().isApplied(key)) return;
      const applied = [{ key, at: Date.now() }, ...get().applied];
      lsSet('role_applied', applied);
      set({ applied });
    };
    if (j.code === 1) {
      record();
      closeModal();
      toast('Applied to ' + (job ? job.title : 'the job') + '.', 'You can track it in Jobs → Applied.');
      return;
    }
    if (j.data && j.data.next_step) {
      closeModal();
      toast(errMsg(j), 'Finish your verification to apply.');
      navigate(routeFor(j.data));
      return;
    }
    if (/already/i.test(j.message || '')) record();
    toast(errMsg(j));
  },

  takePendingApply: () => {
    const { token, role } = useSession.getState();
    if (!token || role !== 'candidate') return;
    const k = lsRaw(PENDING);
    lsRemove(PENDING);
    if (k) setTimeout(() => get().apply(k), 400);
  },

  clearPersonal: () => {
    lsRemove('role_applied', PENDING);
    set({ applied: [] });
  },
}));
