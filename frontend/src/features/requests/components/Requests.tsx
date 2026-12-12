'use client';
import { Loader } from '@/components/ui/Loader';
import { useEffect, useRef, useState } from 'react';
import { Icon, Glyph } from '@/components/ui/Icon';
import { Avatar } from '@/components/ui/Avatar';
import { useRole } from '@/store/session-store';
import { useApp, findProfile, type AppState } from '@/store/app-store';
import type { ReceivedRequest } from '@/constants/demo-data';
import type { Role } from '@/types/api';
import { ProfileView } from '@/features/profile/components/ProfileView';
import { useMatchingSync } from '@/features/matching/hooks';

type Sort = AppState['reqSort'];

function availDays(s: AppState, role: Role, r: ReceivedRequest): number {
  if (role === 'candidate') return r.start == null ? 30 : r.start;
  const n = parseInt(findProfile(s, r.id)?.stats[2][1] || '', 10);
  return isNaN(n) ? 0 : n;
}
function availText(s: AppState, role: Role, r: ReceivedRequest) {
  if (findProfile(s, r.id)?.live) return ''; // not on backend cards yet
  const n = availDays(s, role, r);
  return role === 'candidate' ? 'Wants a start within ' + n + ' days' : n === 0 ? 'Available immediately' : 'Available in ' + n + ' days';
}

function SortMenu() {
  const role = useRole();
  const sort = useApp((s) => s.reqSort);
  const set = useApp((s) => s.set);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, [open]);
  const opts: Array<[Sort, string, string]> = [
    ['expiry', 'Expiry', 'Soonest to expire first, most time left last'],
    ['fit', 'Fit %', 'Highest match first, lowest last'],
  ];
  void role;
  const cur = opts.find((o) => o[0] === sort);
  return (
    <div className={open ? 'sortw open' : 'sortw'} ref={box}>
      <button className="sortb" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Glyph name="sort" />
        Sort by{cur && <em>{cur[1]}</em>}
      </button>
      <div className="sortm">
        <div className="sh">{cur ? cur[2] : 'Latest request first (automatic)'}</div>
        {opts.map(([k, label, help]) => (
          <button
            key={k}
            className={sort === k ? 'on' : ''}
            onClick={() => {
              setOpen(false);
              setTimeout(() => set((d) => void (d.reqSort = d.reqSort === k ? 'auto' : k)), 260);
            }}
          >
            <span>
              {label} <i className="sorth">({help.charAt(0).toLowerCase() + help.slice(1)})</i>
            </span>
            {sort === k && <Icon name="check" size={15} />}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "Received 2 days ago · Expires in 13 days" (a request lasts 15 days; clocks may be a little apart, so never below 0). */
const receivedLine = (exp: number) => {
  const ago = Math.max(0, 15 - exp);
  return (ago ? 'Received ' + ago + ' day' + (ago === 1 ? '' : 's') + ' ago' : 'Received today') + ' · Expires in ' + exp + ' day' + (exp === 1 ? '' : 's');
};

const scrollTop = () => document.getElementById('main')?.scrollTo({ top: 0 });

export function Requests() {
  const role = useRole();
  const loaded = useMatchingSync();
  const s = useApp();
  const { reqTab: tab, reqOpen, reqJob, set } = s;
  const inl = s.req[role];
  const out = s.sent[role];
  const multi = role === 'employer' && s.roles.length > 1;

  // a request that was answered is no longer open
  useEffect(() => {
    if (reqOpen && !inl.some((r) => r.id === reqOpen)) set((d) => void (d.reqOpen = null));
  }, [reqOpen, inl, set]);

  if (tab === 'in' && reqOpen && inl.some((r) => r.id === reqOpen))
    return (
      <ProfileView
        id={reqOpen}
        top={
          <button className="link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 18, fontSize: 15 }} onClick={() => set((d) => void (d.reqOpen = null))}>
            <span style={{ display: 'inline-block', transform: 'rotate(180deg)' }}>
              <Icon name="chev" size={14} />
            </span>
            {multi && reqJob != null ? 'Back to ' + s.roles[reqJob][0] : 'Back to requests'}
          </button>
        }
      />
    );

  const header = (
    <div className="row">
      <div className="seg">
        <button className={tab === 'in' ? 'on' : ''} onClick={() => set((d) => void ((d.reqTab = 'in'), (d.reqOpen = null), (d.reqJob = null)))}>
          Received · {inl.length}
        </button>
        <button className={tab === 'out' ? 'on' : ''} onClick={() => set((d) => void (d.reqTab = 'out'))}>
          Sent · {out.length}
        </button>
      </div>
      <div className="grow" />
      {tab === 'in' && inl.length > 0 && !(multi && reqJob == null) && <SortMenu />}
    </div>
  );

  if (tab === 'out')
    return (
      <div className="wrap">
        {header}
        <div className="note mt24" style={{ maxWidth: 820 }}>
          You cannot withdraw a sent request. A request expires after 15 days if nobody answers.
        </div>
        <div className="mt16" style={{ maxWidth: 820 }}>
          {!out.length && (
            <div className="panel" style={{ textAlign: 'center', padding: 50 }}>
              {loaded ? (
                <>
                  <div className="h-m">No requests sent yet</div>
                  <p className="sub mt8">Swipe right on Discover to send one.</p>
                </>
              ) : (
                <Loader quote label="Loading the requests you sent…" />
              )}
            </div>
          )}
          {out.map((o) => {
            const p = findProfile(s, o.id);
            if (!p) return null;
            return (
              <div className="req" key={o.id}>
                <div className="row">
                  <Avatar ini={p.ini} color={p.color} />
                  <div className="grow">
                    <div className="nm">{p.name}</div>
                    <div className="rl">{role === 'candidate' ? p.role : p.sub}</div>
                  </div>
                  <span className={'stl ' + (o.status === 'declined' || o.status === 'expired' ? 'recv' : 'sent')}>
                    <i />
                    {o.status === 'declined' ? 'Declined' : o.status === 'expired' ? 'Expired' : 'Waiting'}
                  </span>
                </div>
                <div className="mt8" style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
                  {o.st}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );

  if (!inl.length && !multi)
    return (
      <div className="wrap">
        {header}
        <div className="panel mt24" style={{ textAlign: 'center', padding: 60 }}>
          {loaded ? (
            <>
              <div className="h-m">Nothing waiting</div>
              <p className="sub mt8">New requests land here.</p>
            </>
          ) : (
            <Loader quote label="Loading your requests…" />
          )}
        </div>
      </div>
    );

  // recruiter with several jobs: one folder per job
  if (multi && reqJob == null)
    return (
      <div className="wrap">
        {header}
        <div className="note mt24" style={{ maxWidth: 820 }}>
          Each applicant is filed under the rôle they applied to.
        </div>
        <div className="mt16" style={{ maxWidth: 820 }}>
          {s.roles.map((j, i) => {
            const rows = inl.filter((r) => r.job === i);
            return (
              <button
                key={i}
                className="jrow"
                onClick={() => {
                  set((d) => void (d.reqJob = i));
                  scrollTop();
                }}
              >
                <span className="grow">
                  <span className="jt">{j[0]}</span>
                  <span className="rl" style={{ display: 'block' }}>
                    {j[1].split(' · ')[0]}
                  </span>
                </span>
                <span className="jstack">
                  {rows.slice(0, 3).map((r) => {
                    const p = findProfile(s, r.id)!;
                    return (
                      <span key={r.id} className="jav" style={{ background: p.color }}>
                        {p.ini}
                      </span>
                    );
                  })}
                </span>
                <span className={rows.length ? 'badge clay' : 'badge'}>
                  {rows.length} applicant{rows.length === 1 ? '' : 's'}
                </span>
                <span className="jch">
                  <Icon name="chev" size={16} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );

  const vis = inl
    .map((r, k) => ({ r, k }))
    .filter((o) => !multi || o.r.job === reqJob)
    .sort((a, b) => {
      const m = s.reqSort;
      if (m === 'fit') return (findProfile(s, b.r.id)?.fit || 0) - (findProfile(s, a.r.id)?.fit || 0);
      if (m === 'expiry') return a.r.exp - b.r.exp;
      if (m === 'avail') return availDays(s, role, a.r) - availDays(s, role, b.r);
      return b.r.exp - a.r.exp;
    });

  return (
    <div className="wrap">
      {header}
      {multi && reqJob != null && (
        <div className="mt24" style={{ maxWidth: 820 }}>
          <button className="link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 15 }} onClick={() => set((d) => void (d.reqJob = null))}>
            <span style={{ display: 'inline-block', transform: 'rotate(180deg)' }}>
              <Icon name="chev" size={14} />
            </span>
            All listings
          </button>
          <div className="h-m mt8" style={{ fontSize: 26 }}>
            {s.roles[reqJob][0]}
          </div>
          <p className="sub mt4">
            {vis.length} applicant{vis.length === 1 ? '' : 's'} in this file
          </p>
        </div>
      )}
      {multi && !vis.length ? (
        <div className="panel mt16" style={{ textAlign: 'center', padding: 50, maxWidth: 820 }}>
          <div className="h-m">No applicants yet</div>
          <p className="sub mt8">New requests for this rôle land here.</p>
        </div>
      ) : (
        <div className={multi ? 'mt16' : 'mt24'} style={{ maxWidth: 820 }}>
          {vis.map(({ r, k }) => {
            const p = findProfile(s, r.id);
            if (!p) return null;
            return (
              <button
                key={r.id}
                className="req"
                onClick={() => {
                  set((d) => void ((d.reqOpen = r.id), (d.reqSel[role] = k), (d.pid = r.id)));
                  scrollTop();
                }}
              >
                <div className="row">
                  <Avatar ini={p.ini} color={p.color} />
                  <div className="grow">
                    <div className="nm">{p.name}</div>
                    <div className="rl">{role === 'candidate' ? p.role : p.sub}</div>
                  </div>
                  <span className="badge clay">{p.fit}%</span>
                </div>
                <div className="mt8">
                  <span className="stl recv">
                    <i />
                    {r.applied ? 'Applied' : 'Request received'}
                  </span>
                </div>
                <p className="rl mt8">{r.d}</p>
                <div className="mt8 muted" style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
                  {r.applied
                    ? 'Applied ' + (r.ago ? r.ago + ' day' + (r.ago === 1 ? '' : 's') + ' ago' : 'today') + ' · Accept to match and chat, or decline'
                    : receivedLine(r.exp)}
                  {availText(s, role, r) ? ' · ' + availText(s, role, r) : ''}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
