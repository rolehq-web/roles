'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { toast } from '@/store/ui-store';

type Demo = 'now' | 'tue' | 'fri' | 'sat';
const DEMO_AT: Record<Exclude<Demo, 'now'>, [number, number]> = { tue: [2, 20], fri: [5, 17], sat: [6, 11] };

function nowFor(demo: Demo): Date {
  const d = new Date();
  if (demo !== 'now') {
    const [dow, h] = DEMO_AT[demo];
    d.setDate(d.getDate() + (dow - d.getDay()));
    d.setHours(h, 0, 0, 0);
  }
  return d;
}

/** When a message sent at `n` gets a reply: within working hours (Mon–Fri, 9am–7pm) of the next working day. */
function replyBy(n: Date): Date {
  const d = new Date(n);
  const dow = d.getDay();
  const h = d.getHours() + d.getMinutes() / 60;
  const wk = dow >= 1 && dow <= 5;
  if (!(wk && h >= 9 && h < 19)) {
    if (wk && h < 9) d.setHours(9, 0, 0, 0);
    else {
      do d.setDate(d.getDate() + 1);
      while (d.getDay() === 0 || d.getDay() === 6);
      d.setHours(9, 0, 0, 0);
    }
  }
  do d.setDate(d.getDate() + 1);
  while (d.getDay() === 0 || d.getDay() === 6);
  return d;
}

const fmt = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long' }) + ' at ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** Floating "Message our team" box (Help center). */
export function SupportChatBox() {
  const [open, setOpen] = useState(false);
  const [demo, setDemo] = useState<Demo>('now');
  const [msg, setMsg] = useState('');
  const n = nowFor(demo);
  const h = n.getHours() + n.getMinutes() / 60;
  const isOpen = h >= 9 && h < 19;
  const by = fmt(replyBy(n));

  return (
    <div id="cbox" style={{ position: 'fixed', right: 28, bottom: 28, zIndex: 30, width: 'min(340px, calc(100vw - 56px))', textAlign: 'left' }}>
      {open && (
        <div id="cbpanel" style={{ background: 'var(--sand)', color: 'var(--text)', borderRadius: 20, padding: 20, marginBottom: 12, boxShadow: '0 24px 60px rgba(0,0,0,.45)' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b style={{ fontSize: 16 }}>Message our team</b>
            <button className="link" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <p className="sub mt8" style={{ fontSize: 13.5 }}>
            Our team works Monday to Friday, 9am to 7pm. You will hear back within 24 hours of a working day.
          </p>
          <div className="note mt12">
            {isOpen ? (
              <>
                Send now and expect a reply by <b>{by}</b>.
              </>
            ) : (
              <>
                The chat box opens at 9am and takes messages until 7pm, every day. You can also email yashvi@rolehq.co. Sent now, expect a reply by <b>{by}</b>.
              </>
            )}
          </div>
          <div className="fld mt12" style={{ marginBottom: 8 }}>
            <textarea aria-label="Your question" style={{ height: 76 }} placeholder="Write your question" disabled={!isOpen} value={msg} onChange={(e) => setMsg(e.target.value)} />
          </div>
          <button
            className="btn clay full"
            disabled={!isOpen}
            onClick={() => {
              if (!msg.trim()) return toast('Write your question first.');
              setMsg('');
              toast('Message sent.', 'Expect a reply by ' + by + '.');
            }}
          >
            Send
          </button>
          <div className="mt12" style={{ fontSize: 12, color: 'var(--text-3)' }}>
            Demo time:{' '}
            <select aria-label="Demo time" value={demo} onChange={(e) => setDemo(e.target.value as Demo)} style={{ fontSize: 12 }}>
              <option value="now">Right now</option>
              <option value="tue">Tuesday 8pm</option>
              <option value="fri">Friday 5pm</option>
              <option value="sat">Saturday 11am</option>
            </select>
          </div>
        </div>
      )}
      <button className="btn clay" style={{ marginLeft: 'auto', display: 'flex', boxShadow: '0 12px 30px rgba(0,0,0,.4)' }} onClick={() => setOpen((o) => !o)}>
        <Icon name="chat" size={18} />
        Chat
      </button>
    </div>
  );
}
