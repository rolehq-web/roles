'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useRole } from '@/store/session-store';
import { useApp, deckOf, findProfile, ghostCo, isCompany, openProfile } from '@/store/app-store';

/** Search box in Discover's top bar: jump to a card, or open the profile of anyone else. */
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
    const v = q.toLowerCase();
    return companies.concat(people).filter((x) => x.name.toLowerCase().indexOf(v) >= 0 || x.sub.toLowerCase().indexOf(v) >= 0).slice(0, 7);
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
    const L = deckOf(s, role);
    const i = L.findIndex((x) => x.id === id);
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
      <input ref={input} placeholder="Search any job seeker or recruiter" aria-label="Search any job seeker or recruiter" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="dres">
        <div className="dhd">Job seekers and recruiters</div>
        {results.length ? (
          results.map((x) => {
            const co = companies.some((c) => c.id === x.id);
            return (
              <button key={x.id} onClick={() => pick(x.id)}>
                <b>
                  {x.name}
                  <i className="ttag">{co ? 'Recruiter' : 'Job seeker'}</i>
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
