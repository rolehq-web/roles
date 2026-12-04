'use client';
import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { closeModal, toast } from '@/store/ui-store';
import { useApp, fmtDay, MONTHS, TIMES } from '@/store/app-store';

const GREY = '#d9d4cc';
const dkey = (y: number, m: number, d: number) => y + '-' + (m + 1 < 10 ? '0' : '') + (m + 1) + '-' + (d < 10 ? '0' : '') + d;

/** Month grid (Monday first). `cell` draws each day. */
function CalendarGrid({ y, m, cell }: { y: number; m: number; cell: (d: number, k: string, past: boolean, today: boolean) => ReactNode }) {
  const off = (new Date(y, m, 1).getDay() + 6) % 7;
  const dim = new Date(y, m + 1, 0).getDate();
  const td = new Date();
  const t0 = new Date(td.getFullYear(), td.getMonth(), td.getDate()).getTime();
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, textAlign: 'center', fontSize: 11, fontWeight: 600, color: 'var(--text-3)', marginBottom: 4 }}>
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', rowGap: 4, columnGap: 2 }}>
        {Array.from({ length: off }, (_, i) => (
          <span key={'o' + i} />
        ))}
        {Array.from({ length: dim }, (_, i) => {
          const d = i + 1;
          const t = new Date(y, m, d).getTime();
          return <span key={d} style={{ display: 'contents' }}>{cell(d, dkey(y, m, d), t < t0, t === t0)}</span>;
        })}
      </div>
    </>
  );
}

function CalendarHead({ y, m, onMove }: { y: number; m: number; onMove: (n: number) => void }) {
  const nav = (n: number, label: string) => (
    <button className="iconb" style={{ color: 'var(--text)', borderColor: 'var(--line)', width: 34, height: 34 }} aria-label={label} onClick={() => onMove(n)}>
      <Icon name="chev" size={14} style={n < 0 ? { transform: 'rotate(180deg)' } : undefined} />
    </button>
  );
  return (
    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
      {nav(-1, 'Previous month')}
      <b style={{ fontSize: 15 }}>
        {MONTHS[m]} {y}
      </b>
      {nav(1, 'Next month')}
    </div>
  );
}

const box: CSSProperties = { background: '#fff', border: '1px solid var(--line)', borderRadius: 14, padding: '12px 14px' };
const shift = (y: number, m: number, n: number) => {
  let mm = m + n;
  let yy = y;
  if (mm < 0) {
    mm = 11;
    yy--;
  }
  if (mm > 11) {
    mm = 0;
    yy++;
  }
  return { y: yy, m: mm };
};

/** Recruiter: offer up to 3 dates, with times on each. */
export function MeetingModal() {
  const cal = useApp((s) => s.cal);
  const set = useApp((s) => s.set);
  const send = useApp((s) => s.sendMeeting);
  const now = new Date();
  const y = cal.y || now.getFullYear();
  const m = cal.y ? cal.m : now.getMonth();
  const ok = cal.sel.length >= 1 && cal.sel.every((k) => cal.tm[k].length);

  const pick = (k: string) => {
    const i = cal.sel.indexOf(k);
    if (i < 0 && cal.sel.length >= 3) {
      toast('You can pick up to 3 dates.', 'Unselect one to choose another.');
      return;
    }
    set((d) => {
      d.cal.y = y;
      d.cal.m = m;
      if (i < 0) {
        d.cal.sel.push(k);
        d.cal.tm[k] = d.cal.tm[k] || [];
      } else {
        d.cal.sel.splice(i, 1);
        delete d.cal.tm[k];
      }
      d.cal.fade = false;
      d.cal.sel.sort();
    });
  };
  const time = (k: string, i: number) =>
    set((d) => {
      const a = d.cal.tm[k];
      const j = a.indexOf(i);
      if (j < 0) a.push(i);
      else a.splice(j, 1);
      a.sort();
    });

  return (
    <>
      <h2>
        Schedule a <em>meeting</em>
      </h2>
      <div className="ss">Pick up to 3 dates, then add times on each. They choose one.</div>
      <div className="lbl">Dates</div>
      <div style={box}>
        <CalendarHead y={y} m={m} onMove={(n) => set((d) => Object.assign(d.cal, shift(y, m, n)))} />
        <CalendarGrid
          y={y}
          m={m}
          cell={(d, k, past, today) => {
            const on = cal.sel.indexOf(k) >= 0;
            return (
              <button
                className="dcell"
                disabled={past}
                onClick={() => pick(k)}
                aria-label={d + ' ' + MONTHS[m]}
                style={{
                  fontWeight: on ? 700 : 500,
                  background: on ? GREY : 'transparent',
                  color: 'var(--text)',
                  border: '1.5px solid ' + (today && !on ? 'var(--clay-light)' : 'transparent'),
                  opacity: past ? 0.25 : (cal.sel.length >= 3 || cal.fade) && !on ? 0.45 : 1,
                }}
              >
                {d}
              </button>
            );
          }}
        />
      </div>
      <p className="sub mt8" style={{ fontSize: 13 }}>
        {cal.sel.length} of 3 dates picked{cal.sel.length ? '. Add a time on each.' : '.'}
      </p>
      {cal.sel.length > 0 && (
        <>
          <div className="lbl">Times for each date</div>
          {cal.sel.map((k) => (
            <div key={k} className="row" style={{ justifyContent: 'space-between', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
              <b style={{ fontSize: 14, minWidth: 84 }}>{fmtDay(k)}</b>
              <div className="tags" style={{ margin: 0 }}>
                {TIMES.map((t, i) => (
                  <button key={t} className={cal.tm[k].indexOf(i) >= 0 ? 'chip on' : 'chip'} onClick={() => time(k, i)}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
      <div className="warn mt16">Cancel up to 24 hours before. A reason is required.</div>
      <button className="btn clay full mt16" style={ok ? undefined : { opacity: 0.45 }} onClick={send}>
        Send options
      </button>
    </>
  );
}

/** Job seeker: pick one of the offered dates and times. */
export function SlotModal() {
  const g = useApp((s) => s.mtg);
  const pk = useApp((s) => s.pk);
  const set = useApp((s) => s.set);
  const confirm = useApp((s) => s.confirmSlot);
  if (!g || g.st !== 'proposed')
    return (
      <>
        <h2>
          No <em>meeting options</em> yet
        </h2>
        <div className="ss">When a recruiter proposes dates, you pick one here.</div>
        <button className="btn ink full mt16" onClick={closeModal}>
          Close
        </button>
      </>
    );
  const first = g.opts[0][0].split('-');
  const y = pk.y || +first[0];
  const m = pk.y ? pk.m : +first[1] - 1;
  const offered = Object.fromEntries(g.opts);
  return (
    <>
      <h2>
        Choose a <em>date and time</em>
      </h2>
      <div className="ss">Studio Meraki offered {g.opts.length} dates.</div>
      <div className="lbl">Date</div>
      <div style={box}>
        <CalendarHead y={y} m={m} onMove={(n) => set((d) => Object.assign(d.pk, shift(y, m, n)))} />
        <CalendarGrid
          y={y}
          m={m}
          cell={(d, k) => {
            const off = !offered[k];
            const on = pk.d === k;
            return (
              <button
                className="dcell"
                disabled={off}
                onClick={() => set((s) => Object.assign(s.pk, { y, m, d: k, t: null }))}
                aria-label={d + ' ' + MONTHS[m] + (off ? ', not offered' : '')}
                style={{ fontWeight: on || !off ? 700 : 500, background: on ? 'var(--clay)' : off ? 'transparent' : GREY, color: on ? '#fff' : 'var(--text)', border: 0, opacity: off ? 0.28 : 1 }}
              >
                {d}
              </button>
            );
          }}
        />
      </div>
      {pk.d ? (
        <>
          <div className="lbl">Time on {fmtDay(pk.d)}</div>
          <div className="tags">
            {offered[pk.d].map((i) => (
              <button key={i} className={pk.t === i ? 'chip on' : 'chip'} onClick={() => set((s) => void (s.pk.t = i))}>
                {TIMES[i]} IST
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="sub mt8" style={{ fontSize: 13 }}>
          Grey dates are the ones offered. Pick one to see its times.
        </p>
      )}
      <div className="warn mt16">Cancel up to 24 hours before. A reason is required.</div>
      <button className="btn clay full mt16" style={pk.d && pk.t != null ? undefined : { opacity: 0.45 }} onClick={confirm}>
        Confirm
      </button>
    </>
  );
}
