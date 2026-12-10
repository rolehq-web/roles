'use client';
import { useMemo, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { SALARY, type Profile } from '@/constants/demo-data';
import { useRole } from '@/store/session-store';
import { closeModal } from '@/store/ui-store';
import { useApp } from '@/store/app-store';
import { useDeck } from '@/features/app/hooks';
import { textHas } from '@/features/discover/lib/sector';
import { deckFacets, payCeiling, payFilterOn, pickKey, pickValue, type FacetGroup } from '@/features/discover/lib/deck-filter';
import type { Role } from '@/types/api';

const clampSal = (v: number, hi: number) => Math.max(SALARY.lo, Math.min(hi, Math.round(v / SALARY.step) * SALARY.step));
const pct = (v: number, hi: number) => ((Math.min(v, hi) - SALARY.lo) / (hi - SALARY.lo)) * 100;

/** Two boxes joined by a two-handle slider; the maximum can be left open. `hi` = the best-paid job in the deck. */
function SalaryRange({ role, hi }: { role: Role; hi: number }) {
  const s = useApp((st) => st.sal[role]);
  const set = useApp((st) => st.set);
  const [typing, setTyping] = useState<{ min?: string; max?: string }>({});
  const upd = (fn: (x: { min: number; max: number; neg: boolean }) => void) => set((d) => fn(d.sal[role]));

  const type = (k: 'min' | 'max', v: string) => {
    setTyping((t) => ({ ...t, [k]: v }));
    const n = parseFloat(v.replace(/[^\d.]/g, ''));
    if (isNaN(n)) return;
    const c = clampSal(n, hi);
    upd((x) => {
      x[k] = c;
      if (!x.neg) {
        if (k === 'min' && x.max < c) x.max = c;
        if (k === 'max' && x.min > c) x.min = c;
      }
    });
  };
  const summary = !payFilterOn(s) ? 'Any pay (jobs that don’t state it are shown too)' : s.neg ? `₹${s.min} LPA and up` : `₹${s.min} LPA to ₹${s.max} LPA`;

  return (
    <>
      <div className="lbl mt16">
        Pay range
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
            <i style={{ left: pct(s.min, hi) + '%', right: (s.neg ? 0 : 100 - pct(s.max, hi)) + '%' }} />
          </div>
          <input
            type="range"
            min={SALARY.lo}
            max={hi}
            step={SALARY.step}
            value={Math.min(s.min, hi)}
            aria-label="Minimum salary"
            style={{ zIndex: s.min > hi - 2 ? 3 : undefined }}
            onChange={(e) => {
              const v = clampSal(+e.target.value, hi);
              upd((x) => void (x.min = x.neg ? v : Math.min(v, x.max)));
            }}
          />
          <input
            type="range"
            min={SALARY.lo}
            max={hi}
            step={SALARY.step}
            value={s.neg ? hi : Math.min(s.max, hi)}
            aria-label="Maximum salary"
            disabled={s.neg}
            onChange={(e) => {
              const v = clampSal(+e.target.value, hi);
              upd((x) => void (x.max = Math.max(v, x.min)));
            }}
          />
          <div className="salscale">
            <span>₹{SALARY.lo}</span>
            <span>₹{hi} LPA</span>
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
        No maximum
      </label>
      <div className="salsum">{summary}</div>
    </>
  );
}

/** Words for the sector search box, from the deck itself: job titles, industries and skills (jobs), or headlines,
 *  past job titles and skills (job seekers). Each counted the way the filter finds it; most cards first. */
function deckWords(cards: Profile[]): Array<[string, number]> {
  const seen = new Map<string, string>();
  for (const p of cards) {
    const card = p.live?.card;
    const words =
      card?.kind === 'job'
        ? [card.job.title, card.job.company_industry, ...(card.job.skills || [])]
        : card?.kind === 'candidate'
          ? [card.person.headline, ...card.person.experience.map((e) => e.title), ...card.person.skills]
          : [];
    for (const w of words) {
      const v = (w || '').replace(/['"<>\|]/g, '').trim();
      if (v.length >= 2 && v.length <= 40 && !seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v);
    }
  }
  return [...seen.values()]
    .map((w): [string, number] => [w, cards.filter((p) => textHas(p, w)).length])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Search box of the Sector group: adds a skill, title or industry from the deck (or any word of 3+ letters). */
function SectorSearch({ role, cards, have }: { role: Role; cards: Profile[]; have: string[] }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const set = useApp((s) => s.set);
  const words = useMemo(() => deckWords(cards), [cards]);
  const ph = role === 'employer' ? 'Search skills or job titles' : 'Search skills, titles or industries';
  const taken = have.map((x) => x.toLowerCase());
  const v = q.trim().toLowerCase();
  const hits = v ? words.filter(([w]) => w.toLowerCase().includes(v) && !taken.includes(w.toLowerCase())).slice(0, 6) : [];
  const exact = words.some(([w]) => w.toLowerCase() === v) || taken.includes(v);
  const typedCount = v.length > 2 ? cards.filter((p) => textHas(p, v)).length : 0;

  const add = (raw: string) => {
    const val = raw.replace(/['"<>\\|]/g, '').trim();
    if (!val) return;
    set((d) => {
      const a = (d.fadd[role].Sector = d.fadd[role].Sector || []);
      if (!a.includes(val)) a.push(val);
      const key = pickKey('Sector', val);
      if (!d.filt[role].includes(key)) d.filt[role].push(key);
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
          if (hits[0]) add(hits[0][0]);
          else if (!exact && v.length > 2) add(q);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
      />
      <div className={open ? 'fres on' : 'fres'} onMouseDown={(e) => e.preventDefault()}>
        {hits.map(([w, n]) => (
          <button key={w} onClick={() => add(w)}>
            {w} <i>{n}</i>
          </button>
        ))}
        {!exact && v.length > 2 && (
          <button className="new" onClick={() => add(q)}>
            Add “{q.trim()}” <i>{typedCount}</i>
          </button>
        )}
        {!hits.length && (exact || v.length <= 2) && <div className="none">No matches. Try another word.</div>}
      </div>
    </div>
  );
}

/**
 * Discover's Filters pop-up. Every choice comes from the cards in the deck, with how many cards it would show next
 * to your other picks; a choice that would show none is greyed out. The pay range runs up to the best-paid job.
 */
export function FiltersModal() {
  const role = useRole();
  const cand = role === 'candidate';
  const filt = useApp((s) => s.filt[role]);
  const fadd = useApp((s) => s.fadd[role]);
  const sal = useApp((s) => s.sal[role]);
  const set = useApp((s) => s.set);
  const reset = useApp((s) => s.resetFilters);
  // every card in the deck, and those that pass right now
  const cards = useDeck(true);
  const shown = useDeck().length;
  const total = cards.length;
  const groups: FacetGroup[] = useMemo(() => deckFacets(cards, role, filt, fadd, sal), [cards, role, filt, fadd, sal]);
  const payTop = useMemo(() => (cand ? payCeiling(cards) : null), [cand, cards]);

  const toggle = (key: string) =>
    set((d) => {
      const f = d.filt[role];
      const i = f.indexOf(key);
      if (i >= 0) f.splice(i, 1);
      else f.push(key);
    });

  return (
    <>
      <h2>
        Filter <em>{cand ? 'jobs' : 'job seekers'}</em>
      </h2>
      <div className="ss">
        {total
          ? `Only what the ${total} ${total === 1 ? 'card' : 'cards'} in your deck have, with how many each choice shows.`
          : 'Your deck is empty, so there is nothing to filter yet.'}
      </div>
      {filt.length > 0 && (
        <>
          <div className="lbl">Selected</div>
          <div className="tags">
            {filt.map((k) => (
              <button key={k} className="chip on" onClick={() => toggle(k)}>
                {pickValue(k)} <Icon name="x" size={13} />
              </button>
            ))}
          </div>
        </>
      )}
      {cand && payTop != null && <SalaryRange role={role} hi={payTop} />}
      {cand && payTop == null && payFilterOn(sal) && (
        <p className="muted" style={{ fontSize: 12.5, marginTop: 12 }}>
          No job in your deck states its pay, so the pay range hides them all. Clear it to see them.
        </p>
      )}
      {groups.map((g) => (
        <div key={g.name}>
          <div className="row mt16" style={{ gap: 14, flexWrap: 'wrap' }}>
            <div className="lbl" style={{ margin: 0 }}>
              {g.name}
            </div>
            {g.search && total > 0 && <SectorSearch role={role} cards={cards} have={g.options.map((o) => o.value)} />}
          </div>
          {g.options.length > 0 && (
            <div className="tags mt8">
              {g.options.map((o) => (
                <button
                  key={o.key}
                  className={o.on ? 'chip on' : 'chip'}
                  aria-pressed={o.on}
                  disabled={!o.on && o.count === 0}
                  title={!o.on && o.count === 0 ? 'No card would show with your other choices' : undefined}
                  onClick={() => toggle(o.key)}
                >
                  {o.value}
                  <span className="ccount">{o.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
      <div className="row mt24">
        <button className="btn clay grow" onClick={closeModal}>
          {shown === total ? `Show all ${total} ${total === 1 ? 'card' : 'cards'}` : shown ? `Show ${shown} of ${total} ${total === 1 ? 'card' : 'cards'}` : 'No card matches yet'}
        </button>
        <button className="btn line" onClick={reset}>
          Clear
        </button>
      </div>
    </>
  );
}
