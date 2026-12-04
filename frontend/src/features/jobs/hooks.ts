'use client';
import { useEffect, useState } from 'react';
import { jobsService, type ListJobsQuery } from '@/services/jobs.service';
import { useJobs } from './store';
import { toJob, type Job } from './lib/job-utils';

/**
 * One page of jobs from the backend (filtered, sorted and paged there). null = nothing can match: no request.
 * A new query replaces the old one; an answer that arrives late for an old query is ignored.
 */
export function useJobsPage(query: ListJobsQuery | null) {
  const key = query ? JSON.stringify(query) : '';
  const [state, setState] = useState<{ key: string; jobs: Job[]; total: number }>({ key: '', jobs: [], total: 0 });

  useEffect(() => {
    if (!key) return;
    let live = true;
    void jobsService.list(JSON.parse(key) as ListJobsQuery).then((j) => {
      if (!live) return;
      const jobs = j.code === 1 && j.data ? j.data.jobs.map(toJob) : [];
      useJobs.getState().remember(jobs);
      setState({ key, jobs, total: j.code === 1 && j.data ? Number(j.data.pagination.total) || 0 : 0 });
    });
    return () => {
      live = false;
    };
  }, [key]);

  if (!key) return { jobs: [] as Job[], total: 0, loading: false };
  const fresh = state.key === key;
  // while the next page loads, keep showing the last one
  return { jobs: state.jobs, total: state.total, loading: !fresh };
}

/** Total, cities and companies of all listed jobs (loaded once, shared by every page). */
export function useJobFacets() {
  const facets = useJobs((s) => s.facets);
  const loadFacets = useJobs((s) => s.loadFacets);
  useEffect(() => {
    void loadFacets();
  }, [loadFacets]);
  return facets;
}
