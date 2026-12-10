'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useRole } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import { useApp, deckOf, findProfile, ghostCo, isCompany, openProfile } from '@/store/app-store';
import { cardText, sectorOf } from '../lib/sector';

/** Search box in Discover's top bar: jump to a card, or open the profile of anyone else. Finds people and companies by
    name, role, skills or sector ("Marketing"); every word typed must appear. Each result shows its sector. */
export function DiscoverSearch({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const role = useRole();
  const people = useApp((s) => s.people);
  const companies = useApp((s) => s.companies);
  const ghostE = useApp((s) => s.ghostE);
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQ('');
    const t = setTimeout(() => input.current?.focus(), 200);
    return () => clearTimeout(t);
  }, [open]);

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return companies
      .concat(people)
      .map((x) => ({ x, sector: sectorOf(x) }))
      .filter(({ x, sector }) => {
        const text = cardText(x) + (sector ? sector.toLowerCase() : '');
        return words.every((w) => text.includes(w));
      })
      .slice(0, 7);
  }, [q, people, companies]);

  const pick = (id: string) => {
    const s = useApp.getState();
    const g = findProfile(s, id);
    const co = isCompany(s, g);
    setOpen(false);
    if (g && (ghostCo(s, role, g) || co !== (role === 'candidate'))) {
      openProfile(id, true);
      return;
    }
    let i = deckOf(s, role).findIndex((x) => x.id === id);
    // a card the Filters pop-up hides: clear the filters so it can be shown
    if (i < 0 && deckOf(s, role, true).some((x) => x.id === id)) {
      s.resetFilters();
      i = deckOf(useApp.getState(), role).findIndex((x) => x.id === id);
      toast('Filters cleared.', 'So you can see ' + (g?.name || 'this card') + '.');
    }
    s.set((d) => {
      d.peer = null;
      if (i >= 0) d.idx[role] = i;
    });
  };

  return (
    <span className={open ? 'dsrch open' : 'dsrch'}>
      <button aria-label="Search" onClick={() => setOpen(!open)}>
        <Icon name="search" size={18} />
      </button>
      <input ref={input} placeholder="Search by name, role or sector" aria-label="Search by name, role or sector" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="dres">
        <div className="dhd">Job seekers and recruiters</div>
        {results.length ? (
          results.map(({ x, sector }) => {
            const co = companies.some((c) => c.id === x.id);
            return (
              <button key={x.id} onClick={() => pick(x.id)}>
                <b>
                  {x.name}
                  <i className="ttag">{co ? 'Recruiter' : 'Job seeker'}</i>
                  {sector && <i className="ttag">{sector}</i>}
                </b>
                <span>{role === 'candidate' && x.id === 'meraki' && ghostE ? 'Not hiring at the moment' : x.sub}</span>
              </button>
            );
          })
        ) : (
          <div className="none">No matches found.</div>
        )}
      </div>
    </span>
  );
}
