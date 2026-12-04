'use client';
import { useEffect, useRef, useState } from 'react';
import { fmtNum } from '@/lib/utils';
import { useApp } from '@/store/app-store';

type Key = 'h' | 'r' | 'j';

/** A number that "pops" each time it goes up. */
function Num({ v, pop }: { v: number; pop: number }) {
  return (
    <span key={pop} className={pop ? 'cnt-n pop' : 'cnt-n'}>
      {fmtNum(v)}
    </span>
  );
}

/** Live counter: hires, verified recruiters and job seekers. Counts up on first view, then ticks. */
export function Counter() {
  const cnt = useApp((s) => s.cnt);
  const seen = useApp((s) => s.cntSeen);
  const set = useApp((s) => s.set);
  const [shown, setShown] = useState(() => (seen ? cnt : { h: 0, r: 0, j: 0 }));
  const [pops, setPops] = useState({ h: 0, r: 0, j: 0 });
  const counting = useRef(!seen);

  const add = (k: Key) => {
    set((d) => void d.cnt[k]++);
    setPops((p) => ({ ...p, [k]: p[k] + 1 }));
  };

  // count up from zero the first time
  useEffect(() => {
    if (!counting.current) return;
    set((d) => void (d.cntSeen = true));
    const target = useApp.getState().cnt;
    const t0 = performance.now();
    const D = 1700;
    const ease = (x: number) => 1 - Math.pow(1 - x, 3);
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / D);
      setShown({ h: Math.round(target.h * ease(p)), r: Math.round(target.r * ease(p)), j: Math.round(target.j * ease(p)) });
      if (p < 1) raf = requestAnimationFrame(step);
      else counting.current = false;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [set]);

  // after counting up, show the live numbers
  useEffect(() => {
    if (!counting.current) setShown(cnt);
  }, [cnt]);

  // new hires and sign-ups arrive every few seconds
  useEffect(() => {
    const id = setInterval(() => {
      const r = Math.random();
      add(r < 0.18 ? 'h' : r < 0.5 ? 'r' : 'j');
    }, 6500);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="cnt">
      <div className="cnt-orb" />
      <div className="cnt-mark">
        rôle<b>.</b>
      </div>
      <div className="cnt-stack">
        <div className="cnt-stat">
          <div className="cnt-big">
            <Num v={shown.h} pop={pops.h} />
          </div>
          <div className="cnt-lbl">
            <span className="cnt-live" />
            Total number of hires
          </div>
        </div>
        <div className="cnt-row">
          <div className="cnt-stat">
            <div className="cnt-sm">
              <Num v={shown.r} pop={pops.r} />
            </div>
            <div className="cnt-sl">Verified recruiters</div>
          </div>
          <div className="cnt-stat">
            <div className="cnt-sm">
              <Num v={shown.j} pop={pops.j} />
            </div>
            <div className="cnt-sl">Verified job seekers</div>
          </div>
        </div>
      </div>
      <div className="cnt-foot">Updates as people verify and get hired.</div>
      <div className="cnt-demo">
        <span>Mockup figures</span>
        <button onClick={() => add('h')}>Add a hire</button>
        <button onClick={() => add('r')}>Add a recruiter</button>
        <button onClick={() => add('j')}>Add a job seeker</button>
      </div>
    </div>
  );
}
