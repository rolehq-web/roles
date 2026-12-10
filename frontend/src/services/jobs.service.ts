import { api } from './api-client';
import type { ApiJob, JobFacets, JobsPage, NextStep } from '@/types/api';

/** GET /jobs/guest filters (all optional, combined with AND). Salaries in ₹ per year. */
export interface ListJobsQuery {
  page?: number;
  limit?: number;
  search?: string;
  location?: string;
  company?: string;
  job_type?: ApiJob['job_type'];
  exclude_job_type?: ApiJob['job_type'];
  work_mode?: ApiJob['work_mode'];
  /** media_creative / marketing / finance / technology (features/discover/lib/sector.ts SECTOR_KEY). */
  sector?: string;
  salary_min?: number;
  salary_max?: number;
  /** Years of experience the job seeker has: jobs whose range reaches into it (jobs that don't state it are left out). */
  experience_min?: number;
  experience_max?: number;
  /** Comma-separated job ids (saved / applied jobs). */
  ids?: string;
  sort?: 'new' | 'salary' | 'experience';
}

export interface CreateJobBody {
  title: string;
  company_name: string;
  location: string;
  job_type: ApiJob['job_type'];
  work_mode: ApiJob['work_mode'];
  salary_min?: number;
  salary_max?: number;
  experience_min?: number | null;
  experience_max?: number | null;
  description: string;
  company_industry?: string | null;
  team_size?: number | null;
  skills?: string[];
  strengths?: string | null;
  growth_areas?: string | null;
}

type StepData = { is_steps?: 0 | 1; next_step?: NextStep; current_step?: string | null };

function qs(q: ListJobsQuery): string {
  const p = new URLSearchParams();
  Object.entries(q).forEach(([k, v]) => {
    if (v !== undefined && v !== '') p.set(k, String(v));
  });
  const s = p.toString();
  return s ? '?' + s : '';
}

export const jobsService = {
  /** One page of listed jobs; filtering, sorting and paging happen on the backend. */
  list: (q: ListJobsQuery = {}) => api<JobsPage>('GET', '/jobs/guest' + qs(q)),
  /** Total, cities for the location filter, and companies with their open jobs. */
  facets: () => api<JobFacets>('GET', '/jobs/guest/facets'),
  get: (id: number) => api<{ job: ApiJob }>('GET', `/jobs/guest/${id}`),
  /** Not verified → code 0 with the step to open. Card not published yet → code 0, profile_required + the step (build_profile). */
  apply: (id: number) =>
    api<{ application: { id: number; job_id: number; status: string; applied_at: string } } & StepData & { profile_required?: boolean }>('POST', `/jobs/${id}/apply`),
  create: (body: CreateJobBody) => api<{ job: ApiJob } & StepData & { job_listings?: number }>('POST', '/jobs', body),
  /** Job seekers: their saved jobs and their applications (the same on every device). */
  saved: () => api<{ saved: Array<{ job_id: number; saved_at: string }> }>('GET', '/jobs/saved'),
  applications: () => api<{ applications: Array<{ job_id: number; status: string; applied_at: string }> }>('GET', '/jobs/applications'),
  save: (id: number) => api<{ job_id: number; saved: boolean }>('PUT', `/jobs/${id}/save`),
  unsave: (id: number) => api<{ job_id: number; saved: boolean }>('DELETE', `/jobs/${id}/save`),
  /** Recruiters: edit one of their open jobs (the same body as posting). */
  update: (id: number, body: CreateJobBody) => api<{ job: ApiJob }>('PUT', `/jobs/${id}`, body),
  /** Recruiters: delete one of their jobs (requests still waiting on it are declined). */
  remove: (id: number) => api<{ job_id: number; deleted: boolean }>('DELETE', `/jobs/${id}`),
};
