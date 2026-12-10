/* The jobs list on screen hands its filters to the Filters pop-up (one list at a time). */
import type { ListJobsQuery } from '@/services/jobs.service';
import type { JobFilters } from './job-utils';

export interface JobFilterBus {
  /** The filters in use now. */
  get: () => JobFilters;
  /** Replace the filters the pop-up handles (the search box and the sort are kept). */
  apply: (patch: Partial<JobFilters>) => void;
  /** The backend query these filters would send (with the list's saved / applied limits), for the live count. */
  query: (patch: Partial<JobFilters>) => ListJobsQuery | null;
}

let bus: JobFilterBus | null = null;
export const registerJobFilters = (b: JobFilterBus | null) => {
  bus = b;
};
export const jobFilterBus = () => bus;
