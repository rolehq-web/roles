'use client';
import { ROUTES } from '@/constants/routes';
import { useJobsPage } from '@/features/jobs/hooks';
import { JobCard } from '@/features/jobs/components/JobCard';
import { BrandWord } from './Brand';
import { SectionHeader } from './sections';

/** Home page: the six newest jobs from the backend. */
const LATEST = { page: 1, limit: 6, sort: 'new' } as const;

export function LatestJobs() {
  const { jobs, loading } = useJobsPage(LATEST);
  return (
    <section className="lpsec">
      <SectionHeader eyebrow="Jobs" title={<>Latest <BrandWord suffix="s" /></>} href={ROUTES.jobs} cta="All jobs →" />
      <div className="jgrid">
        {jobs.map((j) => (
          <JobCard key={j.key} job={j} />
        ))}
        {!loading && !jobs.length && (
          <div className="lpempty" style={{ gridColumn: '1/-1' }}>
            <b>No open rôles yet</b>
            <p>New rôles are added as verified companies post them.</p>
          </div>
        )}
      </div>
    </section>
  );
}
