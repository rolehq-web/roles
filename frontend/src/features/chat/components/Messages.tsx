'use client';
import { Loader } from '@/components/ui/Loader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { fmtSize } from '@/lib/utils';
import { useRole } from '@/store/session-store';
import { openModal } from '@/store/ui-store';
import { useApp, fmtDay, fmtDateTime, meetingAt, findProfile, openChatFile, TIMES, type Msg } from '@/store/app-store';
import { chatService } from '@/services/chat.service';

const OK_STYLE = { background: 'var(--olive-tint)', color: 'var(--olive)' };

function MeetingProposed() {
  const role = useRole();
  const g = useApp((s) => s.mtg);
  if (!g) return null;
  const cand = role === 'candidate';
  const done = g.st === 'confirmed';
  const n = g.opts.length;
  return (
    <div className="mtgc">
      <div className="al">{cand ? 'Studio Meraki sent ' + n + ' meeting option' + (n === 1 ? '' : 's') : 'Summary · you sent ' + n + ' meeting option' + (n === 1 ? '' : 's')}</div>
      {g.opts.map(([d, ts]) => (
        <div className="ln" key={d}>
          <b>{fmtDay(d)}</b>
          <span>{ts.map((i) => TIMES[i]).join(' · ')} IST</span>
        </div>
      ))}
      <div className="wn">{done ? 'Answered. See the confirmation below.' : cand ? 'Pick one date and time.' : 'Waiting for them to pick one.'}</div>
      {cand && !done && (
        <button className="btn clay sm mt8" onClick={() => openModal('slot')}>
          Choose a date and time
        </button>
      )}
    </div>
  );
}

function MeetingConfirmed() {
  const role = useRole();
  const g = useApp((s) => s.mtg);
  const who = useApp((s) => (role === 'candidate' ? 'Studio Meraki' : findProfile(s, g?.cand)?.name || 'Candidate'));
  if (!g || !g.pick) return null;
  const at = meetingAt(g);
  return (
    <div className="mtgc" style={{ background: 'var(--olive-tint)', borderColor: 'transparent' }}>
      <div className="al" style={{ color: 'var(--olive)' }}>
        Meeting confirmed
      </div>
      <div className="ln">
        <span>With</span>
        <b>{who}</b>
      </div>
      <div className="ln">
        <span>Date</span>
        <b>{fmtDay(g.pick[0])}</b>
      </div>
      <div className="ln">
        <span>Time</span>
        <b>{TIMES[g.pick[1]]} IST</b>
      </div>
      {at && (
        <div className="ln">
          <span>Reminders</span>
          <b>
            {fmtDateTime(new Date(at.getTime() - 864e5))} and {fmtDateTime(new Date(at.getTime() - 72e5))}
          </b>
        </div>
      )}
      <div className="wn">{at && 'Both of you get a reminder 1 day and 2 hours before. '}Cancel up to 24 hours before. A reason is required.</div>
    </div>
  );
}

/** A file or shared resume from the backend: images load with the login token, the rest open on click. */
function LiveAttachment({ m, seen }: { m: Msg; seen?: boolean }) {
  const [src, setSrc] = useState('');
  const img = !!m.file?.img;
  useEffect(() => {
    if (!img || !m.matchId || !m.id) return;
    let url = '';
    let live = true;
    void chatService.file(m.matchId, m.id).then((r) => {
      if (!live) return;
      if ('url' in r) setSrc(r.url);
      else if ('blob' in r) setSrc((url = URL.createObjectURL(r.blob)));
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [img, m.matchId, m.id]);
  return (
    <div className={m.mine === false ? 'bub attb' : 'bub me attb'}>
      {img ? (
        <button className="attimg" onClick={() => void openChatFile(m)} aria-label={'Open ' + m.file?.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src ? <img src={src} alt={m.file?.name} /> : <Loader variant="inline" label="Loading image…" />}
        </button>
      ) : (
        <button className="attf" onClick={() => void openChatFile(m)}>
          <Icon name={m.resume ? 'user' : 'file'} size={20} />
          <span>
            <b>{m.resume ? (m.mine ? 'Your resume' : 'Their resume') : m.file?.name}</b>
            <small>{m.resume ? 'Default resume · Open' : fmtSize(m.file?.size || 0) + ' · Open'}</small>
          </span>
        </button>
      )}
      {seen !== undefined && <Ticks seen={seen} />}
    </div>
  );
}

/** Under your own messages: ✓ sent (not read yet), ✓✓ read by the other side. */
function Ticks({ seen }: { seen: boolean }) {
  return (
    <span className={seen ? 'ticks seen' : 'ticks'} role="img" aria-label={seen ? 'Seen' : 'Sent, not seen yet'} title={seen ? 'Seen' : 'Sent'}>
      <svg viewBox="0 0 18 11" width="17" height="11" aria-hidden="true">
        <path d="M1 6l3.2 3.2L11 2.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        {seen && <path d="M7.4 9.2L14.4 2.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
      </svg>
    </span>
  );
}

/** One message in a chat thread. seen: your own backend message has been read (undefined = no ticks). */
export function Message({ m, seen }: { m: Msg; seen?: boolean }) {
  const router = useRouter();
  const conf = useApp((s) => s.conf);
  const confirmJoin = useApp((s) => s.confirmJoin);
  const toHire = (label: string) => (
    <button className="link" onClick={() => router.push(ROUTES.hire)}>
      {label}
    </button>
  );
  switch (m.k) {
    case 'attf': {
      if (m.id) return <LiveAttachment m={m} seen={seen} />;
      const a = m.file!;
      return (
        <div className="bub me attb">
          {a.img ? (
            <a href={a.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.url} alt={a.name} />
            </a>
          ) : (
            <a className="attf" href={a.url} download={a.name}>
              <Icon name="file" size={20} />
              <span>
                <b>{a.name}</b>
                <small>{fmtSize(a.size)} · Download</small>
              </span>
            </a>
          )}
        </div>
      );
    }
    case 'att':
      return (
        <div className="bub me" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Icon name={m.text === 'Photo' ? 'image' : m.text === 'File' ? 'file' : 'user'} size={18} />
          <span>{m.text} attached</span>
        </div>
      );
    case 'mtgp':
      return <MeetingProposed />;
    case 'mtgc':
      return <MeetingConfirmed />;
    case 'ghost':
    case 'nhmsg':
      return (
        <div className="auto">
          <div className="al">Automatic message from Studio Meraki</div>
          {m.text}
        </div>
      );
    case 'nh':
      return (
        <div className="auto" style={OK_STYLE}>
          <div className="al" style={{ color: 'var(--olive)' }}>
            Outcome recorded
          </div>
          You earned 3 Credits. This chat is now read-only. Keep it for reference, or delete it from your side whenever you like.
        </div>
      );
    case 'hire':
      return (
        <div className="auto" style={OK_STYLE}>
          <div className="al" style={{ color: 'var(--olive)' }}>
            Hire recorded
          </div>
          Your hire announcement is ready. Post it or skip it. The candidate has been asked to confirm the rôle. {toHire('View announcement')}
        </div>
      );
    case 'hireai':
      return (
        <div className="auto">
          <div className="al">Written by rôle. for Studio Meraki</div>
          Congratulations. Studio Meraki has hired you as <b>{m.role}</b>. Your announcement is ready. Confirm your rôle to open it.
          {!conf && (
            <>
              {' '}
              <button className="link" onClick={confirmJoin}>
                Confirm rôle
              </button>
            </>
          )}
        </div>
      );
    case 'confai':
      return (
        <div className="auto" style={OK_STYLE}>
          <div className="al" style={{ color: 'var(--olive)' }}>
            Written by rôle. for {m.who}
          </div>
          {m.who} has confirmed the <b>{m.role}</b> rôle at Studio Meraki. Your hire is now complete on both sides, and the verified employment record is added to both profiles. {toHire('View announcement')}
        </div>
      );
    case 'confc':
      return (
        <div className="auto" style={OK_STYLE}>
          <div className="al" style={{ color: 'var(--olive)' }}>
            Rôle confirmed
          </div>
          Your hire is recorded on both profiles. Your announcement is ready. Post it or skip it. {toHire('View your announcement')}
        </div>
      );
    default:
      return (
        <div className={m.k === 'me' ? 'bub me' : 'bub'}>
          {m.text}
          {seen !== undefined && <Ticks seen={seen} />}
        </div>
      );
  }
}

/** Short text for a chat in the list. */
export function lastPreview(msgs: Msg[] | undefined): string {
  if (!msgs || !msgs.length) return '';
  const l = msgs[msgs.length - 1];
  const lab: Partial<Record<Msg['k'], string>> = { hire: 'Hire recorded', confc: 'Rôle confirmed', nh: 'Outcome recorded', nhmsg: 'Application closed' };
  if (lab[l.k]) return lab[l.k]!;
  if (l.k === 'hireai') return 'Congratulations. Studio Meraki has hired you.';
  if (l.k === 'confai') return (l.who || '') + ' has confirmed the rôle.';
  if (l.k === 'attf') return l.resume ? 'Resume shared' : l.file?.name || 'Attachment';
  if (l.k === 'att') return (l.text || '') + ' attached';
  if (l.k === 'mtgp') return 'Meeting options';
  if (l.k === 'mtgc') return 'Meeting confirmed';
  return l.text || '';
}
