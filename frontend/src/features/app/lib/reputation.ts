import { REP_TIERS } from '@/constants/demo-data';

export interface Tier {
  i: number;
  name: string;
  from: number;
  next: string | null;
  to: number | null;
  left: number;
  pct: number;
}

/** Recruiter badge for a Credit balance, and how far it is to the next one. */
export function repTier(n: number): Tier {
  let i = 0;
  REP_TIERS.forEach((t, k) => {
    if (n >= t[0]) i = k;
  });
  const nx = REP_TIERS[i + 1];
  return {
    i,
    name: REP_TIERS[i][1],
    from: REP_TIERS[i][0],
    next: nx ? nx[1] : null,
    to: nx ? nx[0] : null,
    left: nx ? nx[0] - n : 0,
    pct: nx ? Math.round(((n - REP_TIERS[i][0]) / (nx[0] - REP_TIERS[i][0])) * 100) : 100,
  };
}

/** The demo recruiter's own live Credits. */
export const MY_RECRUITER_CREDITS = 12;
