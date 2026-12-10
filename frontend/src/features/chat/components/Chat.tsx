'use client';
import { Loader } from '@/components/ui/Loader';
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Avatar } from '@/components/ui/Avatar';
import { repTier } from '@/features/app/lib/reputation';
import { useMyRecruiterCredits } from '@/features/app/lib/my-credits';
import { useRole } from '@/store/session-store';
import { openModal, toast } from '@/store/ui-store';
import { useApp, anyHired, findProfile, isClosedChat, openProfile, syncChats, loadChat, loadOlderChat, pollChat, sendChatFile } from '@/store/app-store';
import { useMatchingSync } from '@/features/matching/hooks';
import { lastPreview, Message } from './Messages';
import { FEATURES } from '@/constants/features';

const ATTACH_ACCEPT: Record<string, string> = { Photo: 'image/*', File: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip' };

/** A chat in the list: swipe left to delete a closed chat, long-press (recruiters) for notes. */
function ChatItem({ id, on }: { id: string; on: boolean }) {
  const role = useRole();
  const p = useApp((s) => findProfile(s, id));
  const msgs = useApp((s) => s.threads[role][id]);
  const live = useApp((s) => s.live.chats[id]);
  const hasNote = useApp((s) => !!s.notes[id]);
  const closed = useApp((s) => isClosedChat(s, role, id));
  const set = useApp((s) => s.set);
  const slide = useRef<HTMLDivElement>(null);
  const sw = useRef<{ x: number; dx: number; on: boolean } | null>(null);
  const lp = useRef<{ t?: ReturnType<typeof setTimeout>; fired: boolean }>({ fired: false });
  const [swiping, setSwiping] = useState(false);
  if (!p) return null;

  const longPressOpen = () => {
    if (closed && !live) {
      openModal('delchat', id);
      return true;
    }
    if (role === 'employer' && FEATURES.notes) {
      openModal('cmenu', id);
      return true;
    }
    return false;
  };
  const lpEnd = () => clearTimeout(lp.current.t);

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    lp.current.fired = false;
    lpEnd();
    lp.current.t = setTimeout(() => {
      if (longPressOpen()) lp.current.fired = true;
    }, 550);
    sw.current = closed ? { x: e.clientX, dx: 0, on: false } : null;
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const s = sw.current;
    if (!s || !slide.current) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 8) lpEnd();
    if (dx < -8) {
      if (!s.on) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
      s.on = true;
      s.dx = dx;
      setSwiping(true);
      slide.current.style.transition = 'none';
      slide.current.style.transform = `translateX(${Math.max(dx, -360)}px)`;
    }
  };
  const up = () => {
    lpEnd();
    const s = sw.current;
    sw.current = null;
    const el = slide.current;
    if (!s || !s.on || !el) return;
    lp.current.fired = true;
    setTimeout(() => (lp.current.fired = false), 60);
    if (s.dx < -110) {
      el.style.transition = 'transform .26s ease,opacity .26s ease';
      el.style.transform = 'translateX(-115%)';
      el.style.opacity = '0';
      setTimeout(() => useApp.getState().deleteChat(id), 250);
    } else {
      el.style.transition = 'transform .2s ease';
      el.style.transform = '';
      setTimeout(() => setSwiping(false), 210);
    }
  };

  return (
    <div
      className={swiping ? 'cwrap swp' : 'cwrap'}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerLeave={lpEnd}
      onPointerCancel={up}
      onContextMenu={(e) => {
        e.preventDefault();
        lpEnd();
        if (longPressOpen()) lp.current.fired = true;
      }}
    >
      <div className="cdel">Delete</div>
      <div className="cslide" ref={slide}>
        <button
          className={on ? 'citem on' : 'citem'}
          onClick={() => {
            if (lp.current.fired) {
              lp.current.fired = false;
              return;
            }
            set((d) => void (d.chatSel[role] = id));
          }}
        >
          <Avatar ini={p.ini} color={p.color} />
          <div className="grow">
            <div className="nm">{p.name}</div>
            <div className="pv">{live && !live.loaded ? live.preview : lastPreview(msgs) || live?.preview}</div>
          </div>
          {live && live.unread > 0 && !on && <span className="unread">{live.unread}</span>}
        </button>
        {role === 'employer' && FEATURES.notes && (
          <button className={hasNote ? 'cnote has' : 'cnote'} title={'Notes on ' + p.name} aria-label={'Notes on ' + p.name} onClick={() => openModal('notes', id)}>
            <Icon name="note" size={17} />
          </button>
        )}
      </div>
    </div>
  );
}

function LogoAvatar({ round }: { round?: boolean }) {
  return (
    <div className={round ? 'avatar round' : 'avatar'} style={{ background: 'var(--ink-700)', fontFamily: 'var(--display)', fontStyle: 'normal', fontSize: 22 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-av" src="/assets/logo-avatar.svg" alt="" />
    </div>
  );
}

/** Message box with attachments (and meeting scheduling for recruiters). */
function Composer() {
  const role = useRole();
  const live = useApp((s) => !!s.live.chats[s.chatSel[role]]);
  const attachOpen = useApp((s) => s.attachOpen);
  const set = useApp((s) => s.set);
  const [text, setText] = useState('');
  const send = () => {
    if (!text.trim()) return;
    useApp.getState().sendMsg(text);
    setText('');
  };
  const pick = (kind: 'Photo' | 'File') => {
    set((d) => void (d.attachOpen = false));
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = ATTACH_ACCEPT[kind];
    i.onchange = () => {
      const f = i.files?.[0];
      if (!f) return;
      if (f.size > 10 * 1048576) return toast(f.name + ' is larger than 10 MB.');
      if (kind === 'Photo' && !/^image\//.test(f.type)) return toast('Choose an image file.');
      if (live) {
        void sendChatFile(f);
        return;
      }
      useApp.getState().attachFile({ name: f.name, size: f.size, img: /^image\//.test(f.type), url: URL.createObjectURL(f) });
    };
    i.click();
  };
  return (
    <div className="comp" style={{ position: 'relative' }}>
      {attachOpen && (
        <div className="attm">
          <button onClick={() => pick('Photo')}>
            <Icon name="image" size={18} />
            Photo
          </button>
          <button onClick={() => pick('File')}>
            <Icon name="file" size={18} />
            File
          </button>
          {(!live || role === 'candidate') && (
            <button onClick={() => useApp.getState().attach('Resume from rôle.')}>
              <Icon name="user" size={18} />
              Resume (from rôle.)
            </button>
          )}
        </div>
      )}
      <button
        className="iconb"
        style={{ color: 'var(--text)', borderColor: 'var(--line)' }}
        aria-label="Attach a photo, file or resume"
        aria-expanded={attachOpen}
        onClick={() => set((d) => void (d.attachOpen = !d.attachOpen))}
      >
        <Icon name="clip" size={18} />
      </button>
      {role === 'employer' && !live && (
        <button className="iconb" style={{ color: 'var(--text)', borderColor: 'var(--line)' }} aria-label="Schedule a meeting" onClick={() => openModal('meeting')}>
          <Icon name="cal" size={18} />
        </button>
      )}
      <input placeholder="Write a message" aria-label="Write a message" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
      <button className="btn clay" onClick={send}>
        Send
      </button>
    </div>
  );
}

function ClosedBar({ id }: { id: string }) {
  const role = useRole();
  const live = useApp((s) => !!s.live.chats[id]);
  if (live) return <div className="closedbar">This chat is closed and read-only. The other account is no longer on rôle.</div>;
  return (
    <div className="closedbar">
      This chat is closed and read-only.{role === 'employer' ? ' Your notes stay until you delete the chat.' : ''} Swipe left or long-press it in the list to delete it, or{' '}
      <button className="link" onClick={() => openModal('delchat', id)}>
        delete it now
      </button>
      .
    </div>
  );
}

/** Buttons at the top of a chat: recruiter records the outcome, job seeker confirms the rôle. */
function ThreadActions({ id }: { id: string }) {
  const role = useRole();
  const live = useApp((s) => !!s.live.chats[id]);
  const closed = useApp((s) => isClosedChat(s, role, id));
  const hired = useApp((s) => !!s.hired[id]);
  const someoneHired = useApp((s) => anyHired(s));
  const conf = useApp((s) => s.conf);
  const markHired = useApp((s) => s.markHired);
  const confirmJoin = useApp((s) => s.confirmJoin);
  const ink = { color: 'var(--sand)', borderColor: 'var(--line-ink)' };
  // backend chats: hire / not selected / confirm rôle are not saved on the server yet, so only notes show
  if (live)
    return role === 'employer' && FEATURES.notes ? (
      <button className="btn line sm" style={ink} onClick={() => openModal('notes', id)}>
        <Icon name="note" size={15} />
        Notes
      </button>
    ) : null;
  if (role === 'employer')
    return (
      <>
        <button className="btn line sm" style={ink} onClick={() => openModal('notes', id)}>
          <Icon name="note" size={15} />
          Notes
        </button>
        {!closed && (
          <>
            {!hired && (
              <button className="btn line sm" style={ink} onClick={() => openModal('nothired', id)}>
                Not selected
              </button>
            )}
            <button className="btn clay sm" onClick={markHired}>
              {hired ? 'Undo hired' : 'Hired'}
            </button>
          </>
        )}
      </>
    );
  if (closed) return null;
  if (!(id === 'meraki' && someoneHired))
    return (
      <button className="btn clay sm" disabled title="Opens when the recruiter marks you as hired">
        Confirm rôle
      </button>
    );
  if (conf)
    return (
      <button className="btn line sm" disabled style={ink}>
        Rôle confirmed
      </button>
    );
  return (
    <button className="btn clay sm" onClick={confirmJoin}>
      Confirm rôle
    </button>
  );
}

function Prompt({ id }: { id: string }) {
  const role = useRole();
  const live = useApp((s) => !!s.live.chats[id]);
  const closed = useApp((s) => isClosedChat(s, role, id));
  const hired = useApp((s) => !!s.hired[id]);
  const someoneHired = useApp((s) => anyHired(s));
  const conf = useApp((s) => s.conf);
  const recCredits = useMyRecruiterCredits();
  if (closed || live) return null;
  if (role === 'employer') {
    if (hired) return null;
    const t = repTier(recCredits);
    return (
      <div className="cprev">
        <span className="cdot" />
        <span>
          Tap <b>Hired</b> or <b>Not selected</b> after the interview to earn <b>3 Credits</b>. {t.next ? t.left + ' more to reach ' + t.next + '.' : ''}
        </span>
      </div>
    );
  }
  if (id === 'meraki' && someoneHired && !conf)
    return (
      <div className="cprev">
        <span className="cdot" />
        <span>
          Your announcement is ready. Tap <b>Confirm rôle</b> to open it.
        </span>
      </div>
    );
  return null;
}

export function Chat() {
  const router = useRouter();
  const role = useRole();
  const chatsLoaded = useMatchingSync();
  const sel = useApp((s) => s.chatSel[role]);
  const threads = useApp((s) => s.threads[role]);
  const sys = useApp((s) => s.sys[role]);
  const unread = useApp((s) => s.unread[role]);
  const x = useApp((s) => findProfile(s, sel));
  const closed = useApp((s) => isClosedChat(s, role, sel));
  const order = useApp((s) => s.live.chatOrder);
  const liveChat = useApp((s) => s.live.chats[sel]);
  const set = useApp((s) => s.set);
  const tb = useRef<HTMLDivElement>(null);
  const older = useRef(false);
  // backend chats newest first, then any chat that only lives in this browser
  const ids = [...order.filter((k) => threads[k]), ...Object.keys(threads).filter((k) => k !== 'role' && order.indexOf(k) < 0)];
  const isSys = sel === 'role' || !x || !threads[sel];
  const msgs = isSys ? undefined : threads[sel];
  const liveLoaded = !!liveChat?.loaded;

  // the list (unread counts, new chats) every 15 s while the screen is open
  useEffect(() => {
    void syncChats();
    const t = setInterval(() => void syncChats(), 15000);
    return () => clearInterval(t);
  }, [role]);

  // the open thread: load it, then ask for new messages every 4 s
  useEffect(() => {
    if (!useApp.getState().live.chats[sel]) return;
    if (!liveLoaded) {
      void loadChat(sel);
      return;
    }
    const t = setInterval(() => void pollChat(sel), 4000);
    return () => clearInterval(t);
  }, [sel, liveLoaded, order.length]);

  useEffect(() => {
    // loading older messages keeps the place; anything else scrolls to the newest
    if (older.current) {
      older.current = false;
      return;
    }
    if (tb.current) tb.current.scrollTop = tb.current.scrollHeight;
  }, [msgs?.length, sel]);

  const lastMine = msgs ? [...msgs].reverse().find((m) => m.mine && m.id) : undefined;
  const seen = !!(liveChat && lastMine?.id && liveChat.seenUpTo >= lastMine.id);

  const last = sys[sys.length - 1];

  return (
    <div className="chat3">
      <div className="cl">
        <button className={isSys ? 'citem on' : 'citem'} onClick={() => set((d) => void ((d.chatSel[role] = 'role'), (d.unread[role] = 0)))}>
          <LogoAvatar />
          <div className="grow">
            <div className="nm">
              rôle.{' '}
              <span className="badge ink" style={{ height: 20, fontSize: 11, padding: '0 8px' }}>
                Official
              </span>
            </div>
            <div className="pv">{last ? last.title + '. ' + last.text : ''}</div>
          </div>
          {unread > 0 && <span className="unread">{unread}</span>}
          <span style={{ color: 'var(--on-ink-3)' }}>
            <Icon name="pin" size={15} />
          </span>
        </button>
        {!chatsLoaded && !ids.length && <Loader label="Loading your chats…" />}
        {ids.map((id) => (
          <ChatItem key={id} id={id} on={sel === id} />
        ))}
      </div>

      {isSys ? (
        <>
          <div className="thr">
            <div className="th">
              <LogoAvatar round />
              <div>
                <div style={{ fontWeight: 600, fontSize: 17 }}>rôle.</div>
                <div style={{ color: 'var(--on-ink-3)', fontSize: 13 }}>Official updates · one way</div>
              </div>
            </div>
            <div className="tb">
              {sys.map((s, i) => (
                <div className="auto" key={i}>
                  <div className="al">{s.title}</div>
                  {s.text}
                  {s.link && (
                    <>
                      {' '}
                      <button className="link" onClick={() => useApp.getState().openChat('meraki')}>
                        {s.link.label}
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="closedbar">
              This chat is one way. rôle. sends updates and warnings here, so you cannot reply. Questions or concerns?{' '}
              <button className="link" onClick={() => router.push(ROUTES.help)}>
                Open the Help center
              </button>
            </div>
          </div>
          <div className="side">
            <div className="lbl">About this chat</div>
            <p className="sub mt8">Warnings and bad news arrive here and nowhere else. A rejected request, an inactive account or a missed reply all show up as a note from rôle.</p>
            <button className="btn line sm full mt16" onClick={() => router.push(ROUTES.help)}>
              Help center
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="thr">
            <div className="th">
              <Avatar ini={x!.ini} color={x!.color} round />
              <div className="grow">
                <div style={{ fontWeight: 600, fontSize: 17 }}>{x!.name}</div>
                <div style={{ color: 'var(--on-ink-3)', fontSize: 13 }}>Matched · {x!.role}</div>
              </div>
              <ThreadActions id={sel} />
            </div>
            <Prompt id={sel} />
            <div className="tb" id="tb" ref={tb}>
              {liveChat?.hasMore && (
                <button
                  className="link"
                  style={{ alignSelf: 'center', fontSize: 13 }}
                  onClick={() => {
                    older.current = true;
                    void loadOlderChat(sel);
                  }}
                >
                  Load older messages
                </button>
              )}
              {liveChat && !liveChat.loaded && <Loader label="Loading messages…" />}
              {liveChat?.loaded && !msgs!.length && (
                <div className="auto">
                  <div className="al">You matched</div>
                  Say hello. Messages here are only between the two of you.
                </div>
              )}
              {msgs!.map((m, i) => (
                <Message key={m.id ?? 'l' + i} m={m} />
              ))}
              {seen && <div style={{ alignSelf: 'flex-end', fontSize: 12, color: 'var(--on-ink-3)' }}>Seen</div>}
            </div>
            {closed ? <ClosedBar id={sel} /> : <Composer />}
          </div>
          <div className="side">
            <div className="row">
              <Avatar ini={x!.ini} color={x!.color} size="l" />
              <div>
                <div className="h-m" style={{ fontSize: 24 }}>
                  {x!.name}
                </div>
                <div className="sub" style={{ fontSize: 13.5 }}>
                  {x!.sub}
                </div>
              </div>
            </div>
            <div className="mt16 row wrapr" style={{ gap: 8 }}>
              <span className="badge ok">
                <Icon name="check" size={13} />
                Verified
              </span>
              <span className="badge clay">{x!.fit}% match</span>
            </div>
            <div className="stats mt16">
              {x!.stats.map(([l, v]) => (
                <div className="stat" key={l}>
                  <div className="l">{l}</div>
                  <div className="v" style={{ fontSize: 14 }}>
                    {v}
                  </div>
                </div>
              ))}
            </div>
            <button className="btn line sm full mt16" onClick={() => openProfile(x!.id)}>
              View full profile
            </button>
            {role === 'employer' && FEATURES.notes && (
              <button className="btn line sm full mt12" onClick={() => openModal('notes', x!.id)}>
                Private notes
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

