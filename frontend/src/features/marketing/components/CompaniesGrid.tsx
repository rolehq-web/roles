'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon, Glyph } from '@/components/ui/Icon';
import { Pagination, pageSlice } from '@/components/shared/Pagination';
import { useJobFacets } from '@/features/jobs/hooks';
import { JOB_TYPE, colorFor } from '@/features/jobs/lib/job-utils';
import { initials } from '@/lib/utils';
import { BrandLogo } from './Brand';

const PER_PAGE = 12;

/** Recruiters page: every company with open jobs (grouped on the backend: GET /jobs/guest/facets). */
export function CompaniesGrid() {
  const facets = useJobFacets();
  const [page, setPage] = useState(1);

  const companies = useMemo(
    () =>
      (facets?.companies || []).map((c) => ({
        name: c.name,
        ini: initials(c.name),
        color: colorFor(c.name),
        size: '',
        inds: c.job_types.map((t) => JOB_TYPE[t] || t),
        cities: c.cities.filter(Boolean),
        n: Number(c.jobs) || 0,
      })),
    [facets],
  );

  const pages = Math.ceil(companies.length / PER_PAGE);

  return (
    <section className="lpsec">
      <div className="eyebrow">Companies</div>
      <h2 className="h-l">
        Companies hiring on <BrandLogo />
      </h2>
      <p className="sub mt8">Every company here is verified. Tap one to see its open rôles.</p>
      <div className="cogrid">
        {pageSlice(companies, Math.min(page, Math.max(1, pages)), PER_PAGE).map((c) => (
          <Link key={c.name} className="cocard" href={`${ROUTES.jobs}?co=${encodeURIComponent(c.name)}`}>
            <div className="row" style={{ gap: 12, alignItems: 'center' }}>
              <span className="jcl" style={{ background: c.color, width: 50, height: 50 }}>
                {c.ini}
              </span>
              <div style={{ minWidth: 0 }}>
                <b>
                  {c.name}{' '}
                  <i className="vt">
                    <Icon name="check" size={10} />
                  </i>
                </b>
                <small>{Array.from(c.inds).join(' · ')}</small>
              </div>
            </div>
            <div className="comet">
              <span>
                <Glyph name="location" />
                {Array.from(c.cities).join(', ')}
              </span>
              {c.size && (
                <span>
                  <Icon name="user" size={13} />
                  {c.size}
                </span>
              )}
            </div>
            <div className="cofoot">
              <span className="badge clay">
                {c.n} open rôle{c.n === 1 ? '' : 's'}
              </span>
              <i>View jobs →</i>
            </div>
          </Link>
        ))}
      </div>
      <Pagination page={Math.min(page, Math.max(1, pages))} pages={pages} onPage={setPage} />
    </section>
  );
}
