'use client';
import { Loader } from '@/components/ui/Loader';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, Glyph } from '@/components/ui/Icon';
import { Pagination } from '@/components/shared/Pagination';
import { useJobs } from '../store';
import { useJobFacets, useJobsPage } from '../hooks';
import { EMPTY_FILTERS, JOB_CATEGORIES, JOB_TYPE, WORK_MODE, facetOptions, toQuery, type JobFilters } from '../lib/job-utils';
import { JobRow } from './JobCard';
import { fmtAgo } from '@/lib/utils';
import { registerJobFilters } from '../lib/filter-bus';
import { openModal } from '@/store/ui-store';

const PER_PAGE = 10;
const TYPES = Object.values(JOB_TYPE);
const MODES = Object.values(WORK_MODE);

type Draft = Pick<JobFilters, 'q' | 'loc' | 'cat' | 'min' | 'max' | 'mode' | 'smin' | 'smax'>;

/** The choices, plus the one picked if no job has it any more (so the box still shows it). */
const withPicked = (options: string[], picked: string) => (picked && !options.includes(picked) ? [...options, picked] : options);

/** Only whole numbers 0–50 in the years boxes. */
const yearsInput = (v: string) => v.replace(/\D/g, '').slice(0, 2);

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

  // the choices come from the listed jobs (only what has jobs); every value until they load
  const opts = facetOptions(facets);
  const locs = facets?.locations || [];
  const types = facets?.job_types ? opts.types.map((o) => o.label) : TYPES;
  const modes = facets?.work_modes ? opts.modes.map((o) => o.label) : MODES;

  // The Filters pop-up ("More filters") reads and sets these filters, and counts the jobs its picks give
  const live = useRef({ F, saved, appliedKeys, only });
  live.current = { F, saved, appliedKeys, only };
  useEffect(() => {
    registerJobFilters({
      get: () => live.current.F,
      apply: (patch) => {
        setF((f) => ({ ...f, ...patch }));
        setDraft({});
        setPage(1);
      },
      query: (patch) => {
        const l = live.current;
        return toQuery({ ...l.F, ...patch }, { saved: l.saved, applied: l.appliedKeys, only: l.only, page: 1, limit: 1 });
      },
    });
    return () => registerJobFilters(null);
  }, []);
  // filters set in the pop-up that the box on the left doesn't show
  const more = [F.sector, F.cat, F.loc, F.min, F.max].filter(Boolean).length;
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
          <Select value={val('cat')} label="All job types" ariaLabel="Job type" options={withPicked(types, val('cat'))} onChange={d('cat')} />
        </label>
        <div className="jexp" role="group" aria-label="Years of experience">
          <Glyph name="cap" size={16} />
          <span className="jexp-l">Exp</span>
          <input inputMode="numeric" placeholder="Min" aria-label="Minimum years of experience" value={val('min')} onChange={(e) => d('min')(yearsInput(e.target.value))} onKeyDown={(e) => e.key === 'Enter' && go()} />
          <span>to</span>
          <input inputMode="numeric" placeholder="Max" aria-label="Maximum years of experience" value={val('max')} onChange={(e) => d('max')(yearsInput(e.target.value))} onKeyDown={(e) => e.key === 'Enter' && go()} />
          <span>yrs</span>
        </div>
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
          <label>Work mode</label>
          <Select value={val('mode')} label="Any work mode" ariaLabel="Work mode" options={withPicked(modes, val('mode'))} onChange={d('mode')} />
          <label>Salary range (LPA)</label>
          <div className="row" style={{ gap: 8 }}>
            <input type="number" min={0} placeholder="Min LPA" aria-label="Minimum salary in LPA" value={val('smin')} onChange={(e) => d('smin')(e.target.value)} />
            <input type="number" min={0} placeholder="Max LPA" aria-label="Maximum salary in LPA" value={val('smax')} onChange={(e) => d('smax')(e.target.value)} />
          </div>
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
          <button className="btn line full mt8" onClick={() => openModal('jobfilters')}>
            More filters{more > 0 && ` (${more} on)`}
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
            {F.sector && (
              <span className="jtag">
                {F.sector}{' '}
                <button onClick={() => { setF((f) => ({ ...f, sector: undefined })); setPage(1); }} aria-label="Remove">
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
              <Loader label="Loading jobs…" />
            ) : list.length ? (
              list.map((j) => {
                const a = only === 'applied' ? applied.find((x) => x.key === j.key) : undefined;
                return <JobRow key={j.key} job={j} showApply={showApply} applied={a ? { at: a.at, ago: fmtAgo(a.at), status: a.status } : undefined} />;
              })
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
