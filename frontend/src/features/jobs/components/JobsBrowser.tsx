'use client';
import { useMemo, useState } from 'react';
import { Icon, Glyph } from '@/components/ui/Icon';
import { Pagination } from '@/components/shared/Pagination';
import { useJobs } from '../store';
import { useJobFacets, useJobsPage } from '../hooks';
import { EMPTY_FILTERS, JOB_CATEGORIES, JOB_TYPE, toQuery, type JobFilters } from '../lib/job-utils';
import { JobRow } from './JobCard';

const PER_PAGE = 10;
const EDUCATION = ['10th / 12th / ITI', 'Pursuing graduation', 'Graduate'];
const TYPES = Object.values(JOB_TYPE);

type Draft = Pick<JobFilters, 'q' | 'loc' | 'cat' | 'min' | 'max' | 'ind' | 'mode' | 'collar' | 'smin' | 'smax' | 'edu'>;

function Select({ value, label, options, onChange, ariaLabel }: { value?: string; label: string; options: string[]; onChange: (v: string) => void; ariaLabel?: string }) {
  return (
    <select value={value || ''} aria-label={ariaLabel || label} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}

/**
 * Search bar + filter sidebar + job list. Used by the public Jobs page and the in-app Jobs page.
 * Filtering, sorting and paging happen on the backend: only the page shown is loaded.
 * `only` limits the list to applied or saved jobs; `showApply` adds an Apply button to each row.
 */
export function JobsBrowser({ initial, only, showApply }: { initial?: Partial<JobFilters>; only?: 'applied' | 'saved'; showApply?: boolean }) {
  const saved = useJobs((s) => s.saved);
  const applied = useJobs((s) => s.applied);
  const facets = useJobFacets();

  const [F, setF] = useState<JobFilters>({ ...EMPTY_FILTERS, ...initial });
  const [draft, setDraft] = useState<Draft>({});
  const [page, setPage] = useState(1);

  const appliedKeys = useMemo(() => applied.map((a) => a.key), [applied]);
  const query = useMemo(
    () => toQuery(F, { saved, applied: appliedKeys, only, page, limit: PER_PAGE }),
    [F, saved, appliedKeys, only, page],
  );
  const { jobs: list, total, loading } = useJobsPage(query);

  const locs = facets?.locations || [];
  const pages = Math.ceil(total / PER_PAGE);
  const cur = Math.min(page, Math.max(1, pages));

  const d = (k: keyof Draft) => (v: string) => setDraft((x) => ({ ...x, [k]: v }));
  const val = (k: keyof Draft) => (draft[k] ?? F[k] ?? '') as string;
  const go = () => {
    setF((f) => ({ ...f, ...draft }));
    setDraft({});
    setPage(1);
  };
  const clear = () => {
    setF({ sort: F.sort });
    setDraft({});
    setPage(1);
  };
  const tag = JOB_CATEGORIES.find((c) => c.key === F.tag);

  return (
    <section className="lpsec jpg">
      <h1 className="h-xl">
        Find your next <em className="c">opportunity</em>
      </h1>
      <p className="sub mt8">Explore verified rôles across industries and locations.</p>

      <div className="jbar">
        <label>
          <Icon name="search" size={16} />
          <input placeholder="Job title, company or skills" aria-label="Job title, company or skills" value={val('q')} onChange={(e) => d('q')(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
        </label>
        <label>
          <Glyph name="location" />
          <Select value={val('loc')} label="Location" options={locs} onChange={d('loc')} />
        </label>
        <label>
          <Glyph name="catAll" size={16} />
          <Select value={val('cat')} label="All categories" options={TYPES} onChange={d('cat')} />
        </label>
        <label className="jexp">
          ⚡
          <input type="number" min={0} placeholder="Min yrs" aria-label="Minimum years of experience" value={val('min')} onChange={(e) => d('min')(e.target.value)} />
          <span>—</span>
          <input type="number" min={0} placeholder="Max yrs" aria-label="Maximum years of experience" value={val('max')} onChange={(e) => d('max')(e.target.value)} />
        </label>
        <button className="btn clay" onClick={go}>
          Search jobs
        </button>
      </div>

      <div className="jlay">
        <aside className="jside">
          <div className="jsh">
            <b>Filters</b>
            <button className="link" onClick={clear}>
              Clear
            </button>
          </div>
          <label>Industry type</label>
          <Select value={val('ind')} label="All industries" ariaLabel="Industry type" options={TYPES} onChange={d('ind')} />
          <label>Job type</label>
          <Select value={val('mode')} label="Any type" ariaLabel="Job type" options={['Onsite', 'Hybrid', 'Remote']} onChange={d('mode')} />
          <label>Collar type</label>
          <Select value={val('collar')} label="All types" ariaLabel="Collar type" options={['White collar', 'Blue collar']} onChange={d('collar')} />
          <label>Salary range (LPA)</label>
          <div className="row" style={{ gap: 8 }}>
            <input type="number" min={0} placeholder="Min LPA" aria-label="Minimum salary in LPA" value={val('smin')} onChange={(e) => d('smin')(e.target.value)} />
            <input type="number" min={0} placeholder="Max LPA" aria-label="Maximum salary in LPA" value={val('smax')} onChange={(e) => d('smax')(e.target.value)} />
          </div>
          <label>Education</label>
          <Select value={val('edu')} label="Any education" ariaLabel="Education" options={EDUCATION} onChange={d('edu')} />
          <label className="jchk">
            <input
              type="checkbox"
              checked={!!F.saved}
              onChange={(e) => {
                setF((f) => ({ ...f, saved: e.target.checked }));
                setPage(1);
              }}
            />{' '}
            Saved jobs only
          </label>
          <button className="btn clay full mt16" onClick={go}>
            Apply filters
          </button>
        </aside>

        <div className="jmain">
          <div className="jtop">
            <span>
              <b>{total}</b> opportunit{total === 1 ? 'y' : 'ies'} found
            </span>
            {tag && tag.key !== 'all' && (
              <span className="jtag">
                {tag.short}{' '}
                <button onClick={() => { setF((f) => ({ ...f, tag: null })); setPage(1); }} aria-label="Remove">
                  ×
                </button>
              </span>
            )}
            {F.co && (
              <span className="jtag">
                {F.co}{' '}
                <button onClick={() => { setF((f) => ({ ...f, co: null })); setPage(1); }} aria-label="Remove">
                  ×
                </button>
              </span>
            )}
            <label className="jsort">
              Sort by:
              <select value={F.sort} onChange={(e) => { setF((f) => ({ ...f, sort: e.target.value as JobFilters['sort'] })); setPage(1); }}>
                <option value="new">Newest</option>
                <option value="sal">Salary: high to low</option>
                <option value="exp">Experience: low to high</option>
              </select>
            </label>
          </div>

          <div className="jlist">
            {loading && !list.length ? (
              <div className="lpempty">
                <b>Loading jobs…</b>
              </div>
            ) : list.length ? (
              list.map((j) => <JobRow key={j.key} job={j} showApply={showApply} />)
            ) : (
              <div className="lpempty">
                <b>No jobs match these filters</b>
                <p>Try removing a filter.</p>
                <button className="btn line sm" onClick={clear}>
                  Clear all filters
                </button>
              </div>
            )}
          </div>
          <Pagination
            page={cur}
            pages={pages}
            onPage={(n) => {
              setPage(n);
              document.querySelector('.jlist')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        </div>
      </div>
    </section>
  );
}
