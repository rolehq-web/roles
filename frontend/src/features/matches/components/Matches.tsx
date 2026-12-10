'use client';
import { Loader } from '@/components/ui/Loader';
import { useCallback, useEffect, useMemo, useRef } from 'react';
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
import { replayClass, useCardDrag, useDeckGestures, useFitDeck } from '@/features/discover/hooks/useCardDrag';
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

/** Your matches as cards on the table: swipe only browses them. */
function MatchDeck({ list }: { list: Profile[] }) {
  const role = useRole();
  const mIdx = useApp((s) => s.mIdx[role]);
  const openChat = useApp((s) => s.openChat);
  const card = useRef<HTMLDivElement>(null);
  const n = list.length;
  const i = ((mIdx % n) + n) % n;
  const x = list[i];
  const one = n < 2;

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
  useFitDeck([x?.id]);

  return (
    <DeckTable matches>
      <div className="dhint">{one ? 'Your match' : 'Swipe the card, tap the arrows, or use ← →'}</div>
      <div className="drow">
        <div className="dcol">
          <div id="mdeckwrap">
            <SwipeCard key={x.id} ref={card} x={x} id="msw" hideProfileLink>
              <div className="macts">
                <button className="btn clay sm grow" onClick={() => openChat(x.id)}>
                  Open chat
                </button>
                <button className="btn line sm" onClick={() => openProfile(x.id)}>
                  Profile
                </button>
                {role === 'employer' && FEATURES.notes && (
                  <button className="btn line sm" onClick={() => openModal('notes', x.id)}>
                    Notes
                  </button>
                )}
              </div>
            </SwipeCard>
          </div>
          {!one && (
            <div className="dacts">
              <button className="coin mnav" aria-label="Previous match" onClick={() => jump(-1)}>
                <span style={{ transform: 'rotate(180deg)' }}>
                  <Icon name="chev" size={22} />
                </span>
              </button>
              <button className="coin mnav" aria-label="Next match" onClick={() => jump(1)}>
                <span>
                  <Icon name="chev" size={22} />
                </span>
              </button>
            </div>
          )}
          <div className="mdots">
            {list.map((p, k) => (
              <i key={p.id} className={k === i ? 'on' : ''} />
            ))}
            <span>
              Match {i + 1} of {n}
            </span>
          </div>
        </div>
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
              <Loader label="Loading your matches…" />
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
          <Loader label={tab === 'table' ? 'Loading your cards…' : 'Loading the cards you rejected…'} />
        ) : tab === 'table' ? (
          <div className="tblw"><table className="tbl">
            <thead>
              <tr>
                <th>{cand ? 'Company' : 'Job seeker'}</th>
                <th>Rôle</th>
                <th>{cand ? 'Pay' : 'Experience'}</th>
                <th>Location</th>
                <th>{cand ? 'Contract' : 'Looking for'}</th>
                <th>Fit</th>
                <th>Status</th>
                {!cand && FEATURES.notes && <th>Notes</th>}
              </tr>
            </thead>
            <tbody>
              {all.map((x) => {
                const acc = matched.indexOf(x.id) >= 0;
                return (
                  <tr key={x.id} className="hov" tabIndex={0} onClick={() => openProfile(x.id)} onKeyDown={(e) => e.key === 'Enter' && openProfile(x.id)}>
                    <td>
                      <b>{x.name}</b>
                    </td>
                    <td>{x.role || '—'}</td>
                    <td>{x.stats[0]?.[1]}</td>
                    <td>{x.stats[1]?.[1]}</td>
                    <td>{x.stats[2]?.[1]}</td>
                    <td>{x.browse ? '—' : x.fit + '%'}</td>
                    <td>
                      <span className={'stp ' + (acc ? 'a' : 'p')}>
                        {acc ? (
                          <>
                            <Icon name="check" size={13} />
                            Matched
                          </>
                        ) : (
                          'Not yet'
                        )}
                      </span>
                    </td>
                    {!cand && FEATURES.notes && (
                      <td>
                        {acc ? (
                          <button
                            className="iconb"
                            style={{ color: 'var(--text)', borderColor: 'var(--line)' }}
                            aria-label={'Notes on ' + x.name}
                            onClick={(e) => {
                              e.stopPropagation();
                              openModal('notes', x.id);
                            }}
                          >
                            <Icon name="note" size={16} />
                          </button>
                        ) : (
                          <span className="muted" style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
                            After a match
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table></div>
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
