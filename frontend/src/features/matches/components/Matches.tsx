'use client';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Avatar } from '@/components/ui/Avatar';
import { Segmented } from '@/components/ui/Segmented';
import { useRole } from '@/store/session-store';
import { openModal, useUi } from '@/store/ui-store';
import { useApp, allDeck, findProfile, openProfile } from '@/store/app-store';
import type { Profile } from '@/constants/demo-data';
import type { Role } from '@/types/api';
import { SwipeCard } from '@/features/app/components/SwipeCard';
import { DeckTable } from '@/features/discover/components/DeckTable';
import { replayClass, useCardDrag, useDeckGestures, useFitDeck } from '@/features/discover/hooks/useCardDrag';

function availability(x: Profile, role: Role, ghost: boolean) {
  if (role === 'candidate') return ghost ? 'Not hiring' : x.stats[3][1];
  const n = parseInt(x.stats[2][1], 10);
  return isNaN(n) ? 'Immediately' : n <= 30 ? 'Within a month' : n <= 60 ? 'Within 2 months' : 'In 3 months';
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
                {role === 'employer' && (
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
  const tab = useApp((s) => s.mTab);
  const matched = useApp((s) => s.matched[role]);
  const rejected = useApp((s) => s.rejected[role]);
  const people = useApp((s) => s.people);
  const companies = useApp((s) => s.companies);
  const ghostE = useApp((s) => s.ghostE);
  const undo = useApp((s) => s.undoReject);
  const set = useApp((s) => s.set);
  const st = { people, companies };

  const list = useMemo(() => matched.map((id) => findProfile(st, id)).filter(Boolean) as Profile[], [matched, people, companies]); // eslint-disable-line react-hooks/exhaustive-deps

  const seg = <Segmented value={tab} onChange={(v) => set((d) => void (d.mTab = v))} options={[{ value: 'cards', label: 'Cards' }, { value: 'table', label: 'Compare' }, { value: 'rej', label: 'Rejected' }]} />;

  if (tab === 'cards')
    return (
      <>
        <div className="mtop">
          <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
            {seg}
          </div>
        </div>
        {list.length ? (
          <MatchDeck list={list} />
        ) : (
          <div className="wrap" style={{ paddingTop: 20 }}>
            <div className="panel" style={{ textAlign: 'center', padding: 60, maxWidth: 720 }}>
              <div className="h-m">No matches yet</div>
              <p className="sub mt8">When a request is accepted on either side, the match shows up here as a card.</p>
            </div>
          </div>
        )}
      </>
    );

  const cand = role === 'candidate';
  const all = allDeck(useApp.getState(), role);
  return (
    <div className="wrap">
      <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
        {seg}
      </div>
      <div className="mt24">
        {tab === 'table' ? (
          <div className="tblw"><table className="tbl">
            <thead>
              <tr>
                <th>{cand ? 'Company' : 'Candidate'}</th>
                <th>Rôle</th>
                <th>{cand ? 'Pay' : 'Salary'}</th>
                <th>Location</th>
                <th>{cand ? 'Contract' : 'Notice'}</th>
                <th>Availability</th>
                <th>Fit</th>
                <th>Status</th>
                {!cand && <th>Notes</th>}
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
                    <td>{x.role}</td>
                    <td>{x.stats[0][1]}</td>
                    <td>{x.stats[1][1]}</td>
                    <td>{x.stats[2][1]}</td>
                    <td>{availability(x, role, cand && x.id === 'meraki' && ghostE)}</td>
                    <td>{x.fit}%</td>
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
                    {!cand && (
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
          <div className="panel" style={{ textAlign: 'center', padding: 60, maxWidth: 720 }}>
            <div className="h-m">No one rejected yet</div>
            <p className="sub mt8">Anyone you reject on Discover waits here. You can undo it.</p>
          </div>
        )}
      </div>
    </div>
  );
}
