'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { FILTERS, FILTER_SEARCH, SALARY } from '@/constants/demo-data';
import { useRole } from '@/store/session-store';
import { closeModal, toast } from '@/store/ui-store';
import { useApp } from '@/store/app-store';
import type { Role } from '@/types/api';

const clampSal = (v: number) => Math.max(SALARY.lo, Math.min(SALARY.hi, Math.round(v / SALARY.step) * SALARY.step));
const pct = (v: number) => ((v - SALARY.lo) / (SALARY.hi - SALARY.lo)) * 100;

/** Two boxes joined by a two-handle slider; the maximum can be left open to negotiation. */
function SalaryRange({ role }: { role: Role }) {
  const s = useApp((st) => st.sal[role]);
  const set = useApp((st) => st.set);
  const [typing, setTyping] = useState<{ min?: string; max?: string }>({});
  const upd = (fn: (x: { min: number; max: number; neg: boolean }) => void) => set((d) => fn(d.sal[role]));

  const type = (k: 'min' | 'max', v: string) => {
    setTyping((t) => ({ ...t, [k]: v }));
    const n = parseFloat(v.replace(/[^\d.]/g, ''));
    if (isNaN(n)) return;
    const c = clampSal(n);
    upd((x) => {
      x[k] = c;
      if (!x.neg) {
        if (k === 'min' && x.max < c) x.max = c;
        if (k === 'max' && x.min > c) x.min = c;
      }
    });
  };
  const summary = s.neg ? `₹${s.min} LPA and up · maximum open to negotiation` : `₹${s.min} LPA to ₹${s.max} LPA`;

  return (
    <>
      <div className="lbl mt16">
        {role === 'candidate' ? 'Pay range' : 'Salary range'}
        <span className="lblm">₹ lakh per year</span>
      </div>
      <div className="salr">
        <div className="salbox">
          <label htmlFor="salmin">Minimum</label>
          <div className="salin">
            <span>₹</span>
            <input id="salmin" inputMode="decimal" autoComplete="off" value={typing.min ?? String(s.min)} onChange={(e) => type('min', e.target.value)} onBlur={() => setTyping((t) => ({ ...t, min: undefined }))} />
            <em>LPA</em>
          </div>
        </div>
        <div className={s.neg ? 'saltrack neg' : 'saltrack'}>
          <div className="salbar">
            <i style={{ left: pct(s.min) + '%', right: (s.neg ? 0 : 100 - pct(s.max)) + '%' }} />
          </div>
          <input
            type="range"
            min={SALARY.lo}
            max={SALARY.hi}
            step={SALARY.step}
            value={s.min}
            aria-label="Minimum salary"
            style={{ zIndex: s.min > SALARY.hi - 2 ? 3 : undefined }}
            onChange={(e) => {
              const v = clampSal(+e.target.value);
              upd((x) => void (x.min = x.neg ? v : Math.min(v, x.max)));
            }}
          />
          <input
            type="range"
            min={SALARY.lo}
            max={SALARY.hi}
            step={SALARY.step}
            value={s.neg ? SALARY.hi : s.max}
            aria-label="Maximum salary"
            disabled={s.neg}
            onChange={(e) => {
              const v = clampSal(+e.target.value);
              upd((x) => void (x.max = Math.max(v, x.min)));
            }}
          />
          <div className="salscale">
            <span>₹{SALARY.lo}</span>
            <span>₹{SALARY.hi}+ LPA</span>
          </div>
        </div>
        <div className="salbox">
          <label htmlFor="salmax">Maximum</label>
          <div className={s.neg ? 'salin neg' : 'salin'}>
            <span>₹</span>
            <input
              id="salmax"
              inputMode="decimal"
              autoComplete="off"
              disabled={s.neg}
              placeholder={s.neg ? 'Negotiable' : undefined}
              value={s.neg ? '' : typing.max ?? String(s.max)}
              onChange={(e) => type('max', e.target.value)}
              onBlur={() => setTyping((t) => ({ ...t, max: undefined }))}
            />
            <em>LPA</em>
          </div>
        </div>
      </div>
      <label className="salneg">
        <input type="checkbox" checked={s.neg} onChange={(e) => upd((x) => void (x.neg = e.target.checked))} />
        Maximum is open to negotiation
      </label>
      <div className="salsum">{summary}</div>
    </>
  );
}

/** One shared empty list: a new [] on every read makes React re-render forever. */
const NO_FILTERS: string[] = [];

/** Search box under a filter group: adds a sector, profession or city that is not listed. */
function FilterSearch({ role, gi }: { role: Role; gi: number }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const group = FILTERS[role][gi][0];
  const added = useApp((s) => s.fadd[role][group]) ?? NO_FILTERS;
  const set = useApp((s) => s.set);
  const city = group !== 'Sector';
  const list = group === 'Sector' ? (role === 'employer' ? FILTER_SEARCH.professions : FILTER_SEARCH.sectors) : FILTER_SEARCH.cities;
  const ph = city ? 'Search cities' : role === 'employer' ? 'Search professions' : 'Search more sectors';
  const have = FILTERS[role][gi][1].concat(added).map((x) => x.replace(' (coming soon)', '').toLowerCase());
  const v = q.trim().toLowerCase();
  const hits = v ? list.filter((x) => x.toLowerCase().indexOf(v) >= 0 && have.indexOf(x.toLowerCase()) < 0).slice(0, 6) : [];
  const exact = list.some((x) => x.toLowerCase() === v) || have.indexOf(v) >= 0;

  const add = (raw: string) => {
    const val = raw.replace(/['"<>\\]/g, '').trim();
    if (!val) return;
    if (city && val !== 'Mumbai') {
      toast('Only Mumbai is live for now.', val + ' is coming soon.');
      return;
    }
    set((d) => {
      const a = (d.fadd[role][group] = d.fadd[role][group] || []);
      if (FILTERS[role][gi][1].indexOf(val) < 0 && a.indexOf(val) < 0) a.push(val);
      if (d.filt[role].indexOf(val) < 0) d.filt[role].push(val);
    });
    setQ('');
    setOpen(false);
  };

  return (
    <div className="fsrch">
      <input
        placeholder={ph}
        aria-label={ph}
        autoComplete="off"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(!!e.target.value.trim());
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          if (hits[0]) add(hits[0]);
          else if (!exact && !city && v.length > 2) add(q);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
      />
      <div className={open ? 'fres on' : 'fres'} onMouseDown={(e) => e.preventDefault()}>
        {hits.map((x) => (
          <button key={x} onClick={() => add(x)}>
            {x}
            {city && x !== 'Mumbai' && (
              <>
                {' '}
                <i>coming soon</i>
              </>
            )}
          </button>
        ))}
        {!exact && !city && v.length > 2 && (
          <button className="new" onClick={() => add(q)}>
            Add “{q.trim()}”
          </button>
        )}
        {!hits.length && (city || exact || v.length <= 2) && <div className="none">No matches. Try another word.</div>}
      </div>
    </div>
  );
}

export function FiltersModal() {
  const role = useRole();
  const filt = useApp((s) => s.filt[role]);
  const fadd = useApp((s) => s.fadd[role]);
  const set = useApp((s) => s.set);
  const reset = useApp((s) => s.resetFilters);
  const toggle = (c: string) => {
    if (c.indexOf('coming soon') >= 0) {
      toast('Only Mumbai is live for now.', 'More cities are coming soon.');
      return;
    }
    set((d) => {
      const f = d.filt[role];
      const i = f.indexOf(c);
      if (i >= 0) f.splice(i, 1);
      else f.push(c);
    });
  };
  return (
    <>
      <h2>
        Filter <em>{role === 'candidate' ? 'companies' : 'candidates'}</em>
      </h2>
      <div className="ss">Pick what matters. Your deck narrows as you choose.</div>
      {filt.length > 0 && (
        <>
          <div className="lbl">Selected</div>
          <div className="tags">
            {filt.map((c) => (
              <button key={c} className="chip on" onClick={() => toggle(c)}>
                {c} <Icon name="x" size={13} />
              </button>
            ))}
          </div>
        </>
      )}
      <SalaryRange role={role} />
      {FILTERS[role].map(([g, opts], gi) => {
        const all = opts.concat((fadd[g] || []).filter((a) => opts.indexOf(a) < 0));
        const searchable = g === 'Sector' || g === 'City' || g === 'City of work';
        return (
          <div key={g}>
            <div className="row mt16" style={{ gap: 14, flexWrap: 'wrap' }}>
              <div className="lbl" style={{ margin: 0 }}>
                {g}
              </div>
              {searchable && <FilterSearch role={role} gi={gi} />}
            </div>
            <div className="tags mt8">
              {all.map((c) => (
                <button key={c} className={filt.indexOf(c) >= 0 ? 'chip on' : 'chip'} onClick={() => toggle(c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <div className="row mt24">
        <button className="btn clay grow" onClick={closeModal}>
          Show {role === 'candidate' ? 4 : 5} matches
        </button>
        <button className="btn line" onClick={reset}>
          Clear
        </button>
      </div>
    </>
  );
}
