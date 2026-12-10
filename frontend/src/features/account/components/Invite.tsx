'use client';
import { CoinIcon } from '@/components/ui/Icon';
import { Avatar } from '@/components/ui/Avatar';
import { initials } from '@/lib/utils';
import { toast } from '@/store/ui-store';
import { useApp, type FriendState } from '@/store/app-store';
import { useMe } from '@/features/app/hooks';
import { RepBadge } from '@/features/app/components/badges';
import { repTier } from '@/features/app/lib/reputation';
import { useMyRecruiterCredits } from '@/features/app/lib/my-credits';

const cw = (n: number) => n + ' Credit' + (n === 1 ? '' : 's');

function FriendChip({ st, cand }: { st: FriendState; cand: boolean }) {
  const m: Record<FriendState, [string, string]> = {
    verified: ['ok', 'Verified · +2 Credits'],
    verifying: ['', 'Verifying · reward after they verify'],
    invited: ['', 'Invited · waiting for them to sign up'],
    removed: ['', 'Removed · ' + (cand ? 2 : 3) + ' Credits taken back'],
  };
  return <span className={'badge ' + m[st][0]}>{m[st][1]}</span>;
}

export function Invite() {
  const me = useMe();
  const cand = me.role === 'candidate';
  const inv = useApp((s) => s.inv);
  const { invVerify, invLie, invReset } = useApp.getState();
  const bal = inv.bal[me.role];
  const link = 'role.app/invite/' + me.invite;
  const verified = inv.friends.filter((f) => f[1] === 'verified').length;
  const recCredits = useMyRecruiterCredits();
  const t = repTier(recCredits);

  const copy = () => {
    navigator.clipboard?.writeText('https://' + link).then(
      () => toast('Link copied.'),
      () => toast('Copy the link above.'),
    ) ?? toast('Copy the link above.');
  };

  return (
    <div className="wrap" style={{ maxWidth: 1040 }}>
      <div className="cols c-eq" style={{ alignItems: 'start' }}>
        <div>
          <div className="eyebrow">Invite a friend</div>
          <h1 className="h-l">
            Bring someone <em className="c">you trust</em>.
          </h1>
          <p className="sub mt8" style={{ marginBottom: 16 }}>
            Each friend who completes verification earns you 2 Credits. Nothing is paid before that.
          </p>
          <div className="panel">
            <div className="lbl" style={{ color: 'var(--on-ink-3)', margin: '0 0 8px' }}>
              Your invite link
            </div>
            <div className="row" style={{ gap: 10 }}>
              <div className="grow" style={{ background: 'rgba(247,241,232,.06)', border: '1px solid var(--line-ink)', borderRadius: 12, padding: '12px 14px', fontSize: 14.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {link}
              </div>
              <button className="btn clay" onClick={copy}>
                Copy
              </button>
            </div>
          </div>
          <div className="mt16">
            {cand ? (
              <div className="ccard">
                <div className="eyebrow row" style={{ gap: 8 }}>
                  <CoinIcon size={20} />
                  Invite Credits
                </div>
                <div className="big mt8">
                  {bal}
                  <small>used after your weekly Credits</small>
                </div>
              </div>
            ) : (
              <div className="ccard">
                <div className="eyebrow row" style={{ gap: 8 }}>
                  <CoinIcon size={20} />
                  From invites
                </div>
                <div className="big mt8">
                  {bal}
                  <small>of your {recCredits} Credits</small>
                </div>
                <div className="row mt12" style={{ gap: 12 }}>
                  <RepBadge n={recCredits} />
                  <span className="sub" style={{ fontSize: 13.5 }}>
                    {t.left} more Credits to reach {t.next}
                  </span>
                </div>
                <p className="sub mt12" style={{ fontSize: 13 }}>
                  Invite Credits add to your reputation score and your badge.
                </p>
              </div>
            )}
          </div>
          {inv.debt > 0 && (
            <div className="warn mt12" style={{ color: 'var(--red)' }}>
              <b>You owe {cw(inv.debt)}.</b> They come off your next Credits.
            </div>
          )}
          <div className="panel mt16">
            <div className="lbl" style={{ color: 'var(--on-ink-3)', margin: '0 0 6px' }}>
              How it works
            </div>
            <div className="lg">
              <div>A friend verifies</div>
              <div className="a pos">+2</div>
            </div>
            <div className="lg">
              <div>A friend is found to have lied</div>
              <div className="a neg">-{cand ? 2 : 3}</div>
            </div>
            <p className="sub mt12" style={{ fontSize: 13 }}>
              If a friend lies about their qualifications, their account is deleted and you lose {cand ? 2 : 3} Credits, even if you have spent them. If you do not have enough, the rest comes off your next Credits.
            </p>
          </div>
        </div>
        <div>
          <div className="lbl" style={{ color: 'var(--on-ink-3)', marginBottom: 10 }}>
            Your friends · {verified} verified
          </div>
          <div className="panel" style={{ padding: '8px 22px' }}>
            {inv.friends.map(([name, st], i) => (
              <div className="lg" key={name + i}>
                <div className="row" style={{ gap: 12 }}>
                  <Avatar ini={initials(name)} round size="s" style={{ background: 'var(--ink-700)', color: 'var(--sand)' }} />
                  <div>{name}</div>
                </div>
                <div>
                  <FriendChip st={st} cand={cand} />
                </div>
              </div>
            ))}
          </div>
          <div className="cnt-demo" style={{ position: 'static', marginTop: 20, flexWrap: 'wrap' }}>
            <span>Mockup controls</span>
            <button onClick={invVerify}>A friend verifies</button>
            <button onClick={invLie}>A friend is found lying</button>
            <button onClick={invReset}>Reset</button>
          </div>
        </div>
      </div>
    </div>
  );
}
