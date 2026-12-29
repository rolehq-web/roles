'use client';
import { Loader } from '@/components/ui/Loader';
import { Fragment, useCallback, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Icon, type IconName } from '@/components/ui/Icon';
import { ROUTES } from '@/constants/routes';
import { Avatar } from '@/components/ui/Avatar';
import { Segmented } from '@/components/ui/Segmented';
import { useRole } from '@/store/session-store';
import { openModal, useUi } from '@/store/ui-store';
import { useApp, allDeck, findProfile, openProfile } from '@/store/app-store';
import type { Profile } from '@/constants/demo-data';
import { SwipeCard } from '@/features/app/components/SwipeCard';
import { DeckTable } from '@/features/discover/components/DeckTable';
import { replayClass, useCardDrag, useDeckGestures } from '@/features/discover/hooks/useCardDrag';
import { useMatchingSync } from '@/features/matching/hooks';
import { FEATURES } from '@/constants/features';

/** An empty tab: centred, says why, and points to where matches come from. */
function EmptyState({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <div className="panel mempty">
      <span className="mempty-ic">
        <Icon name={icon} size={24} />
      </span>
      <div className="h-m">{title}</div>
      <p className="sub mt8">{text}</p>
      <div className="row mt20" style={{ gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link className="btn clay sm" href={ROUTES.discover}>
          Go to Discover
        </Link>
        <Link className="btn line sm" href={ROUTES.requests}>
          See requests
        </Link>
      </div>
    </div>
  );
}

/** "11 Dec 2026" */
const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : null);

/** Who to reach after a match: the job seeker (recruiters see them) or the recruiter (job seekers see them). */
function contactOf(x: Profile): { name?: string; email?: string; phone?: string } | null {
  const card = x.live?.card;
  if (!card) return null;
  if (card.kind === 'job') return card.recruiter ? { name: card.recruiter.full_name, email: card.recruiter.email, phone: card.recruiter.phone } : null;
  return card.person.email || card.person.phone ? { email: card.person.email, phone: card.person.phone } : null;
}

/** Your matches: one card at full size on the table, and beside it what the match is about and what to do next.
 *  Swipe, the arrows or ← → only browse; nothing is accepted or rejected here. */
function MatchDeck({ list }: { list: Profile[] }) {
  const role = useRole();
  const mIdx = useApp((s) => s.mIdx[role]);
  const openChat = useApp((s) => s.openChat);
  const card = useRef<HTMLDivElement>(null);
  const n = list.length;
  const i = ((mIdx % n) + n) % n;
  const x = list[i];
  const one = n < 2;
  const cand = role === 'candidate';

  const jump = useCallback(
    (d: number) => {
      if (!d || n < 2) return;
      useApp.getState().set((s) => void (s.mIdx[role] += d));
      requestAnimationFrame(() => replayClass(document.querySelector('#mdeckwrap .swipe'), d > 0 ? 'slin-r' : 'slin-l', ['slin-l', 'slin-r']));
    },
    [n, role],
  );

  useEffect(() => {
    list.forEach((p) => useApp.getState().ensureThread(p.id));
  }, [list]);

  const enabled = useCallback(() => !useUi.getState().modal, []);
  const onLeft = useCallback(() => jump(1), [jump]);
  const onRight = useCallback(() => jump(-1), [jump]);
  useCardDrag(card, { enabled: () => enabled() && n > 1, onLeft, onRight });
  useDeckGestures({ enabled, onArrow: jump, onSlide: jump });

  const contact = contactOf(x);
  const matchedOn = day(x.live?.matchedAt);
  // the same job seeker matched for your other jobs (one chat for all of them)
  const alsoFor = cand ? [] : list.filter((p) => p.id !== x.id && p.live?.candidateId && p.live.candidateId === x.live?.candidateId).map((p) => p.role);

  return (
    <DeckTable matches>
      <div className="msp">
        {/* phones: browse the matches above the card (the side panel's arrows sit far down, under a long card) */}
        {!one && (
          <nav className="msp-nav" aria-label="Browse matches">
            <button className="msp-arrow" aria-label="Previous match" onClick={() => jump(-1)}>
              <span style={{ transform: 'rotate(180deg)', display: 'grid' }}>
                <Icon name="chev" size={18} />
              </span>
            </button>
            <div className="msp-navmid">
              <span className="msp-count">
                Match {i + 1} of {n}
              </span>
              <div className="mdots">
                {list.map((p, k) => (
                  <i key={p.id} className={k === i ? 'on' : ''} />
                ))}
              </div>
            </div>
            <button className="msp-arrow" aria-label="Next match" onClick={() => jump(1)}>
              <Icon name="chev" size={18} />
            </button>
          </nav>
        )}
        <div id="mdeckwrap" className="msp-card">
          <SwipeCard key={x.id} ref={card} x={x} id="msw" hideProfileLink />
        </div>

        <aside className="msp-side" aria-label="About this match">
          <div className="msp-top">
            <span className="msp-count">{one ? 'Your match' : `Match ${i + 1} of ${n}`}</span>
            {!one && (
              <div className="msp-arrows">
                <button className="msp-arrow" aria-label="Previous match" onClick={() => jump(-1)}>
                  <span style={{ transform: 'rotate(180deg)', display: 'grid' }}>
                    <Icon name="chev" size={18} />
                  </span>
                </button>
                <button className="msp-arrow" aria-label="Next match" onClick={() => jump(1)}>
                  <Icon name="chev" size={18} />
                </button>
              </div>
            )}
          </div>

          <div className="msp-badge">
            <Icon name="check" size={14} />
            Matched{matchedOn ? ' on ' + matchedOn : ''}
          </div>
          <h2 className="msp-name">{x.name}</h2>
          <p className="msp-for">
            {cand ? 'Rôle' : 'For your job'}: <b>{x.role || '—'}</b>
          </p>
          {alsoFor.length > 0 && <p className="msp-also">Also matched for {alsoFor.join(', ')}. One chat for all of them.</p>}

          {!x.browse && (
            <button className="msp-fit" onClick={() => openModal('fit', x.id)}>
              <span className="msp-fitbar">
                <i style={{ width: Math.max(4, x.fit) + '%' }} />
              </span>
              <b>{x.fit}% fit</b>
              <span className="msp-why">Why?</span>
            </button>
          )}

          {contact && (
            <div className="msp-contact">
              <div className="msp-lbl">{cand ? 'Recruiter' : 'Contact'}</div>
              {cand && contact.name && <div className="msp-line">{contact.name}</div>}
              {contact.email && (
                <a className="msp-line" href={'mailto:' + contact.email}>
                  {contact.email}
                </a>
              )}
              {contact.phone && (
                <a className="msp-line" href={'tel:' + contact.phone.replace(/\s+/g, '')}>
                  {contact.phone}
                </a>
              )}
            </div>
          )}

          <div className="msp-acts">
            <button className="btn clay full" onClick={() => openChat(x.id)}>
              <Icon name="chat" size={17} />
              Open chat
            </button>
            <div className="msp-row">
              <button className="btn line sm grow" onClick={() => (cand ? openModal('jd', x.id) : openProfile(x.id))}>
                {cand ? 'Job details' : 'Full profile'}
              </button>
              {role === 'employer' && FEATURES.notes && (
                <button className="btn line sm grow" onClick={() => openModal('notes', x.id)}>
                  Notes
                </button>
              )}
            </div>
          </div>

          {!one && (
            <div className="mdots msp-dots">
              {list.map((p, k) => (
                <i key={p.id} className={k === i ? 'on' : ''} />
              ))}
            </div>
          )}
        </aside>
      </div>
    </DeckTable>
  );
}

export function Matches() {
  const role = useRole();
  const loaded = useMatchingSync();
  const tab = useApp((s) => s.mTab);
  const matched = useApp((s) => s.matched[role]);
  const rejected = useApp((s) => s.rejected[role]);
  const people = useApp((s) => s.people);
  const companies = useApp((s) => s.companies);
  const undo = useApp((s) => s.undoReject);
  const set = useApp((s) => s.set);
  const st = { people, companies };

  const list = useMemo(() => matched.map((id) => findProfile(st, id)).filter(Boolean) as Profile[], [matched, people, companies]); // eslint-disable-line react-hooks/exhaustive-deps

  const seg = <Segmented value={tab} onChange={(v) => set((d) => void (d.mTab = v))} options={[{ value: 'cards', label: 'Cards' }, { value: 'table', label: 'Compare' }, { value: 'rej', label: 'Rejected' }]} />;

  if (tab === 'cards' && list.length)
    return (
      <>
        <div className="mtop">
          <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
            {seg}
          </div>
        </div>
        <MatchDeck list={list} />
      </>
    );
  // No match yet: the tabs and the message sit in the page column, like Compare and Rejected
  if (tab === 'cards')
    return (
      <div className="wrap">
        <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
          {seg}
        </div>
        <div className="mt24">
          {loaded ? (
            <EmptyState icon="pair" title="No matches yet" text="When a request is accepted on either side, the match shows up here as a card." />
          ) : (
            <div className="panel mempty">
              <Loader quote label="Loading your matches…" />
            </div>
          )}
        </div>
      </div>
    );

  const cand = role === 'candidate';
  // matches first, then the rest of your cards (deck and requests)
  const all = [...list, ...allDeck(useApp.getState(), role).filter((x) => matched.indexOf(x.id) < 0)];
  return (
    <div className="wrap">
      <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
        {seg}
      </div>
      <div className="mt24">
        {!loaded ? (
          <Loader quote label={tab === 'table' ? 'Loading your cards…' : 'Loading the cards you rejected…'} />
        ) : tab === 'table' ? (
          <div className="tblw">
            <table className="tbl ctbl">
              <thead>
                <tr>
                  <th>{cand ? 'Company' : 'Job seeker'}</th>
                  <th>Rôle</th>
                  <th>{cand ? 'Pay' : 'Experience'}</th>
                  <th>Location</th>
                  <th>{cand ? 'Contract' : 'Looking for'}</th>
                  <th>Fit</th>
                  <th>Status</th>
                  {!cand && FEATURES.notes && <th className="c">Notes</th>}
                </tr>
              </thead>
              <tbody>
                {all.map((x, k) => {
                  const acc = matched.indexOf(x.id) >= 0;
                  // a heading row where the matches end and the rest of your cards begin
                  const head = k === 0 ? (acc ? 'Your matches' : 'Not matched yet') : acc !== (matched.indexOf(all[k - 1].id) >= 0) ? 'Not matched yet' : null;
                  return (
                    <Fragment key={x.id}>
                      {head && (
                        <tr className="tsec">
                          <td colSpan={!cand && FEATURES.notes ? 8 : 7}>
                            {head}
                            <span>{head === 'Your matches' ? list.length : all.length - list.length}</span>
                          </td>
                        </tr>
                      )}
                      <tr className={acc ? 'hov tm' : 'hov'} tabIndex={0} onClick={() => openProfile(x.id)} onKeyDown={(e) => e.key === 'Enter' && openProfile(x.id)}>
                        <td>
                          <div className="tnm">
                            <Avatar ini={x.ini} color={x.color} round size="s" />
                            <b>{x.name}</b>
                          </div>
                        </td>
                        <td className="tro">{x.role || '—'}</td>
                        <td>{x.stats[0]?.[1]}</td>
                        <td>{x.stats[1]?.[1]}</td>
                        <td>{x.stats[2]?.[1]}</td>
                        <td>
                          {x.browse ? (
                            '—'
                          ) : (
                            <span className="fitc">
                              <span className="fitc-bar">
                                <i style={{ width: Math.max(4, x.fit) + '%' }} />
                              </span>
                              {x.fit}%
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={'stp ' + (acc ? 'a' : 'p')}>
                            {acc && <Icon name="check" size={13} />}
                            {acc ? 'Matched' : 'Not yet'}
                          </span>
                        </td>
                        {!cand && FEATURES.notes && (
                          <td className="c">
                            {acc ? (
                              <button
                                className="tnote"
                                aria-label={'Notes on ' + x.name}
                                title={'Notes on ' + x.name}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openModal('notes', x.id);
                                }}
                              >
                                <Icon name="note" size={15} />
                              </button>
                            ) : (
                              <span className="tdim">After a match</span>
                            )}
                          </td>
                        )}
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : rejected.length ? (
          <div style={{ maxWidth: 720 }}>
            {rejected.map((id) => {
              const x = findProfile(st, id);
              if (!x) return null;
              return (
                <div className="req" key={id}>
                  <div className="row">
                    <Avatar ini={x.ini} color={x.color} />
                    <div className="grow">
                      <div className="nm">{x.name}</div>
                      <div className="rl">{x.role}</div>
                    </div>
                    <button className="link" onClick={() => undo(id)}>
                      Undo
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState icon="x" title="No one rejected yet" text="Anyone you reject on Discover waits here. You can undo it." />
        )}
      </div>
    </div>
  );
}
