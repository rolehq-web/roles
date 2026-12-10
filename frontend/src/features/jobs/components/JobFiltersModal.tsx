'use client';
import { useState } from 'react';
import { Field, SelectField } from '@/components/ui/Field';
import { closeModal } from '@/store/ui-store';
import { SECTORS } from '@/features/discover/lib/sector';
import { JOB_TYPE, WORK_MODE, facetOptions, type FacetOption, type JobFilters } from '../lib/job-utils';
import { jobFilterBus } from '../lib/filter-bus';
import { useJobFacets, useJobsPage } from '../hooks';

type Draft = Pick<JobFilters, 'sector' | 'cat' | 'mode' | 'loc' | 'min' | 'max' | 'smin' | 'smax' | 'saved'>;

const ANY_CITY = 'Any city';
/** Whole years 0–50, or lakh per year with one decimal. */
const years = (v: string) => v.replace(/\D/g, '').slice(0, 2);
const lakhs = (v: string) => v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 6);
/** Before the facets load: every value, without a count. */
const all = (labels: readonly string[]): FacetOption[] => labels.map((label) => ({ label, jobs: 0 }));

/** One choice per group (the jobs list asks the backend for one value); tap again to drop it. A value picked
 *  earlier that no job has any more stays on screen, so it can be dropped. */
function Choice({ label, options, value, onPick }: { label: string; options: FacetOption[]; value?: string; onPick: (v?: string) => void }) {
  const list = value && !options.some((o) => o.label === value) ? [...options, { label: value, jobs: 0 }] : options;
  if (!list.length) return null;
  return (
    <>
      <div className="lbl mt16">{label}</div>
      <div className="tags mt8">
        {list.map((o) => (
          <button key={o.label} className={value === o.label ? 'chip on' : 'chip'} aria-pressed={value === o.label} onClick={() => onPick(value === o.label ? undefined : o.label)}>
            {o.label}
            {o.jobs > 0 && <span className="ccount">{o.jobs}</span>}
          </button>
        ))}
      </div>
    </>
  );
}

/** The Filters pop-up of the jobs list. Its choices come from the listed jobs (only what has jobs, with how many),
 *  and the button counts the jobs the picks give before they are applied. Opened from "More filters". */
export function JobFiltersModal() {
  const bus = jobFilterBus();
  const facets = useJobFacets();
  const [d, setD] = useState<Draft>(() => {
    const F = bus?.get();
    return { sector: F?.sector, cat: F?.cat, mode: F?.mode, loc: F?.loc, min: F?.min, max: F?.max, smin: F?.smin, smax: F?.smax, saved: F?.saved };
  });
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  // the jobs these picks give, asked for one job only (the total comes with it)
  const { total, loading } = useJobsPage(bus ? bus.query(d) : null);

  if (!bus) {
    return (
      <>
        <h2>
          Filter <em>jobs</em>
        </h2>
        <div className="ss">Open the Jobs page to filter jobs.</div>
        <button className="btn line full mt16" onClick={closeModal}>
          Close
        </button>
      </>
    );
  }

  const o = facetOptions(facets);
  const ready = !!facets?.job_types;
  const cities = o.cities.map((c) => c.label);
  if (d.loc && !cities.includes(d.loc)) cities.push(d.loc);

  const apply = (draft: Draft) => {
    bus.apply(draft);
    closeModal();
  };
  const clear = () => apply({ sector: undefined, cat: undefined, mode: undefined, loc: undefined, min: undefined, max: undefined, smin: undefined, smax: undefined, saved: false });

  return (
    <>
      <h2>
        Filter <em>jobs</em>
      </h2>
      <div className="ss">Only what the listed jobs have, with how many. The list shows only jobs that fit all of it.</div>

      <Choice label="Sector" options={ready ? o.sectors : all(SECTORS)} value={d.sector} onPick={(sector) => set({ sector })} />
      <Choice label="Job type" options={ready ? o.types : all(Object.values(JOB_TYPE))} value={d.cat} onPick={(cat) => set({ cat })} />
      <Choice label="Work mode" options={ready ? o.modes : all(Object.values(WORK_MODE))} value={d.mode} onPick={(mode) => set({ mode })} />

      <SelectField
        label="City"
        style={{ marginTop: 16 }}
        options={[ANY_CITY, ...cities]}
        value={d.loc || ANY_CITY}
        onChange={(e) => set({ loc: e.target.value === ANY_CITY ? undefined : e.target.value })}
      />

      <div className="row mt16" style={{ gap: 12 }}>
        <Field label="Experience from (years)" className="grow" inputMode="numeric" placeholder="0" value={d.min || ''} onChange={(e) => set({ min: years(e.target.value) || undefined })} />
        <Field
          label="to (years)"
          className="grow"
          inputMode="numeric"
          placeholder={o.experienceMax ? 'Up to ' + o.experienceMax : 'Any'}
          value={d.max || ''}
          onChange={(e) => set({ max: years(e.target.value) || undefined })}
        />
      </div>
      <div className="row mt8" style={{ gap: 12 }}>
        <Field label="Salary from (LPA)" className="grow" inputMode="decimal" placeholder="0" value={d.smin || ''} onChange={(e) => set({ smin: lakhs(e.target.value) || undefined })} />
        <Field
          label="to (LPA)"
          className="grow"
          inputMode="decimal"
          placeholder={o.salaryMax ? 'Up to ' + o.salaryMax : 'Any'}
          value={d.smax || ''}
          onChange={(e) => set({ smax: lakhs(e.target.value) || undefined })}
        />
      </div>
      <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
        Jobs that don’t state their experience or salary are left out when you fill these.
      </p>

      <label className="salneg">
        <input type="checkbox" checked={!!d.saved} onChange={(e) => set({ saved: e.target.checked })} />
        Saved jobs only
      </label>

      <div className="row mt24">
        <button className="btn clay grow" onClick={() => apply(d)}>
          {loading ? 'Counting jobs…' : total ? `Show ${total} ${total === 1 ? 'job' : 'jobs'}` : 'No job matches yet'}
        </button>
        <button className="btn line" onClick={clear}>
          Clear
        </button>
      </div>
    </>
  );
}
