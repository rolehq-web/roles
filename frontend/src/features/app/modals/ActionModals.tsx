'use client';
/* Pop-ups that change something: notes, referrals, chat outcome, delete, send warning, daily Credit limit. */
import { useState } from 'react';
import { useRole } from '@/store/session-store';
import { closeModal, openModal, toast } from '@/store/ui-store';
import { useApp, findProfile, getCreditLimit, saveCreditLimit, dayIndex, markSendOk } from '@/store/app-store';
import { decideFromOutside } from '@/features/discover/lib/deck-bus';
import type { ModalProps } from '@/components/modals/ModalRoot';

const CANCEL_STYLE = { color: 'var(--text)', borderColor: 'rgba(31,41,55,.25)' };

function Cancel({ label = 'Cancel' }: { label?: string }) {
  return (
    <button className="btn line" style={CANCEL_STYLE} onClick={closeModal}>
      {label}
    </button>
  );
}

const useP = (arg: ModalProps['arg']) => useApp((s) => findProfile(s, String(arg ?? '')) || s.people[0]);

export function NotesModal({ arg }: ModalProps) {
  const x = useP(arg);
  const matched = useApp((s) => s.matched.employer.indexOf(x.id) >= 0);
  const saved = useApp((s) => s.notes[x.id] || '');
  const save = useApp((s) => s.saveNote);
  const [text, setText] = useState(saved);
  if (!matched)
    return (
      <>
        <h2>
          Notes unlock <em>after a match</em>
        </h2>
        <div className="ss">Notes are for candidates you have matched with and interviewed. Match with {x.name} first.</div>
        <div className="row">
          <button className="btn clay grow" onClick={closeModal}>
            Got it
          </button>
        </div>
      </>
    );
  return (
    <>
      <h2>
        Notes on <em>{x.name}</em>
      </h2>
      <div className="ss">Private to you. Keep notes about work, not personal traits. They are deleted with the chat.</div>
      <div className="fld">
        <textarea aria-label={'Notes on ' + x.name} style={{ height: 150 }} placeholder="What stood out? What do you want to ask next?" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <div className="row">
        <button className="btn clay grow" onClick={() => save(x.id, text)}>
          Save note
        </button>
        <button className="btn line" onClick={closeModal}>
          Cancel
        </button>
      </div>
    </>
  );
}

export function SendWarnModal({ arg }: ModalProps) {
  const role = useRole();
  const send = () => {
    closeModal();
    markSendOk(role);
    if (arg === 'deck') decideFromOutside('right', true);
    else useApp.getState().sendRequest(String(arg));
  };
  return (
    <>
      <h2>
        Send this <em>request</em>?
      </h2>
      <div className="ss">{role === 'candidate' ? 'It uses 1 Credit.' : 'They have 15 days to reply.'}</div>
      <div className="warn">You cannot withdraw a sent request. Be careful.</div>
      <div className="row mt20">
        <button className="btn clay grow" onClick={send}>
          Send request
        </button>
        <Cancel />
      </div>
    </>
  );
}

export function ReferralModal({ arg }: ModalProps) {
  const role = useRole();
  const x = useP(arg);
  const mine = role === 'employer' && x.refBy === 'Studio Meraki';
  return (
    <>
      <h2>
        <em>Referral</em>
      </h2>
      <div className="ss">{x.ref}</div>
      {x.refNote ? (
        <>
          <div className="lbl">Their note</div>
          <div className="auto" style={{ fontStyle: 'normal' }}>
            {x.refNote}
          </div>
        </>
      ) : (
        <p className="muted">They added no note.</p>
      )}
      <p className="muted mt16" style={{ fontSize: 13 }}>
        A referral is a recommendation from a verified company. No money and no Credits change hands. The candidate cannot hide it. The company can remove it at any time.
      </p>
      {mine ? (
        <button className="btn full mt16" style={{ background: 'var(--red)', color: '#fff' }} onClick={() => useApp.getState().removeReferral(x.id)}>
          Remove my referral
        </button>
      ) : (
        <button
          className="btn line full mt16"
          style={CANCEL_STYLE}
          onClick={() => {
            closeModal();
            openModal('report');
          }}
        >
          Report this referral
        </button>
      )}
      <button className="btn ink full mt12" onClick={closeModal}>
        Close
      </button>
    </>
  );
}

export function GiveRefModal({ arg }: ModalProps) {
  const x = useP(arg);
  const [note, setNote] = useState('');
  return (
    <>
      <h2>
        Refer <em>{x.name}</em>
      </h2>
      <div className="ss">Any verified company can give a referral. A badge shows on their card and profile.</div>
      <div className="fld">
        <label htmlFor="rftx">One line note (optional)</label>
        <textarea id="rftx" style={{ height: 90 }} placeholder="Be honest and factual." value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="note">Notes must be honest and factual. Anyone can report a note. You can remove your referral at any time.</div>
      <div className="row mt16">
        <button className="btn clay grow" onClick={() => useApp.getState().giveReferral(x.id, note.trim())}>
          Give referral
        </button>
        <Cancel />
      </div>
    </>
  );
}

export function DeleteAccountModal() {
  const role = useRole();
  return (
    <>
      <h2>
        Delete your <em>account</em>?
      </h2>
      <div className="ss">This cannot be undone.</div>
      <div className="lbl">You will lose</div>
      <p>Your profile, your chats, your Credits{role === 'candidate' ? '' : ' and your badge'}.</p>
      <div className="lbl">Want the other side?</div>
      <p>The live app has no switch between recruiter and job seeker. Delete this account and open a new one.</p>
      <div className="warn mt12">Deleting does not end a suspension.</div>
      <div className="row mt20">
        <button
          className="btn grow"
          style={{ background: 'var(--red)', color: '#fff' }}
          onClick={() => {
            closeModal();
            toast('Deleting is simulated in this mockup.');
          }}
        >
          Delete my account
        </button>
        <Cancel label="Keep it" />
      </div>
    </>
  );
}

export function NotHiredModal({ arg }: ModalProps) {
  const x = useP(arg);
  return (
    <>
      <h2>
        Mark <em>{x.name}</em> as not selected?
      </h2>
      <div className="ss">You earn 3 Credits for recording the outcome.</div>
      <p>We send them a short, polite note and close the chat. It becomes read-only for both of you. Your notes stay until you delete the chat.</p>
      <div className="warn mt12">You cannot undo this.</div>
      <div className="row mt20">
        <button className="btn clay grow" onClick={() => useApp.getState().notHired(x.id)}>
          Mark as not selected
        </button>
        <Cancel />
      </div>
    </>
  );
}

export function DeleteChatModal({ arg }: ModalProps) {
  const role = useRole();
  const x = useP(arg);
  return (
    <>
      <h2>
        Delete this <em>chat</em>?
      </h2>
      <div className="ss">{x.name}</div>
      <p>{role === 'employer' ? 'This removes the chat and your notes on ' + x.name + '. It cannot be undone.' : 'This removes the chat from your side. It cannot be undone.'}</p>
      <div className="row mt20">
        <button className="btn grow" style={{ background: 'var(--red)', color: '#fff' }} onClick={() => useApp.getState().deleteChat(x.id)}>
          Delete
        </button>
        <Cancel label="Keep it" />
      </div>
    </>
  );
}

export function ChatMenuModal({ arg }: ModalProps) {
  const x = useP(arg);
  const hasNote = useApp((s) => !!s.notes[x.id]);
  return (
    <>
      <h2>{x.name}</h2>
      <div className="ss">{x.role}</div>
      <button className="opt" onClick={() => openModal('notes', x.id)}>
        <div className="t">{hasNote ? 'View or edit note' : 'Add a note'}</div>
        <div className="s">Private to you. Nobody else sees it.</div>
      </button>
      <button className="btn line full" onClick={closeModal}>
        Cancel
      </button>
    </>
  );
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Optional daily Credit limit for job seekers. */
export function CreditLimitModal() {
  const c = getCreditLimit();
  const [v, setV] = useState(c.limit);
  const t = dayIndex();
  const top = Math.max(1, ...c.used);
  const save = (limit: number) => {
    const n = getCreditLimit();
    n.limit = limit;
    saveCreditLimit(n);
    closeModal();
    toast(limit ? 'Daily limit set: ' + limit + '.' : 'Daily limit removed.');
  };
  return (
    <>
      <h2>
        Daily <em>Credit limit</em>
      </h2>
      <div className="ss">Optional. Set how many Credits you want to use each day. Without a limit you can spend freely.</div>
      <div className="clbox">
        <button aria-label="Less" disabled={v <= 0} onClick={() => setV(Math.max(0, v - 1))}>
          −
        </button>
        <div className="n">
          {v || '∞'}
          <small>{v ? 'Credit' + (v === 1 ? '' : 's') + ' a day' : 'No limit'}</small>
        </div>
        <button aria-label="More" disabled={v >= 10} onClick={() => setV(Math.min(10, v + 1))}>
          +
        </button>
      </div>
      <div className="lbl">Used this week</div>
      <div className="clweek">
        {WEEK.map((d, i) => (
          <div key={d} className={(i === t ? 'on' : '') + (i > t ? ' fut' : '')}>
            <i style={{ height: Math.round((c.used[i] / top) * 44) + 'px' }} />
            <b>{c.used[i]}</b>
            <span>{d}</span>
          </div>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>
        The list resets every Monday.
      </p>
      <div className="row mt16" style={{ gap: 10 }}>
        <button className="btn clay grow" onClick={() => save(v)}>
          Save
        </button>
        {c.limit ? (
          <button className="btn line" onClick={() => save(0)}>
            Remove limit
          </button>
        ) : (
          <button className="btn line" onClick={closeModal}>
            Cancel
          </button>
        )}
      </div>
    </>
  );
}
