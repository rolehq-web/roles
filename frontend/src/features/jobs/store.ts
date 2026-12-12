'use client';
/* Jobs seen on the pages (for the job pop-up), the filter options, and the job seeker's saved and applied jobs
   (from the server: the same on every device, nothing kept in this browser). Each page loads only its own page
   of jobs from the backend (see hooks.ts). */
import { create } from 'zustand';
import { jobsService } from '@/services/jobs.service';
import { errMsg } from '@/services/api-client';
import { lsRemove, lsRaw } from '@/lib/storage';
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
  /** applied (under review) · shortlisted (the recruiter accepted: a match) · rejected · hired */
  status?: string;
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
  /** Loads the logged-in job seeker's saved and applied jobs from the server. */
  loadPersonal: () => Promise<void>;
  /** Only the applied jobs and their status (real time: a recruiter answered). */
  loadApplied: () => Promise<void>;
  apply: (key: string) => Promise<void>;
  takePendingApply: () => void;
  clearPersonal: () => void;
}

const PENDING = 'role_pending_apply';
let facetsLoading = false;

export const useJobs = create<JobsState>()((set, get) => ({
  byKey: {},
  facets: null,
  saved: [],
  applied: [],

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
    const { token, role } = useSession.getState();
    if (!token || role !== 'candidate') {
      closeModal();
      useSession.getState().setRole('candidate');
      toast('Log in as a job seeker to save jobs.', 'Saved jobs follow you to every device.');
      navigate(token ? ROUTES.home : ROUTES.login);
      return;
    }
    const before = get().saved;
    const adding = before.indexOf(key) < 0;
    // shown at once; put back if the server says no
    set({ saved: adding ? [...before, key] : before.filter((k) => k !== key) });
    const id = Number(key.replace('api-', ''));
    void (adding ? jobsService.save(id) : jobsService.unsave(id)).then((j) => {
      if (j.code !== 1) {
        set({ saved: before });
        toast(errMsg(j));
        return;
      }
      toast(adding ? 'Job saved.' : 'Removed from saved jobs.');
    });
  },

  loadPersonal: async () => {
    const { token, role } = useSession.getState();
    if (!token || role !== 'candidate') return set({ saved: [], applied: [] });
    const [s, a] = await Promise.all([jobsService.saved(), jobsService.applications()]);
    set({
      saved: s.code === 1 && s.data ? s.data.saved.map((x) => 'api-' + x.job_id) : get().saved,
      applied: a.code === 1 && a.data ? a.data.applications.map((x) => ({ key: 'api-' + x.job_id, at: Date.parse(x.applied_at), status: x.status })) : get().applied,
    });
  },

  loadApplied: async () => {
    const { token, role } = useSession.getState();
    if (!token || role !== 'candidate') return;
    const a = await jobsService.applications();
    if (a.code === 1 && a.data) {
      set({ applied: a.data.applications.map((x) => ({ key: 'api-' + x.job_id, at: Date.parse(x.applied_at), status: x.status })) });
    }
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
      set({ applied: [{ key, at: Date.now() }, ...get().applied] });
    };
    if (j.code === 1) {
      record();
      closeModal();
      toast('Applied to ' + (job ? job.title : 'the job') + '.', 'You can track it in Jobs → Applied.');
      return;
    }
    if (j.data && j.data.profile_required) {
      closeModal();
      toast(errMsg(j), 'Recruiters read your card before your application. Build it and press Save.');
      navigate(routeFor(j.data));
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
    // role_saved / role_applied: what older versions kept in the browser
    lsRemove(PENDING, 'role_saved', 'role_applied');
    set({ saved: [], applied: [] });
  },
}));
