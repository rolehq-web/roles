/* Discover's Filters pop-up, built from the deck itself: each group lists only the values the loaded cards have,
   with how many cards each would show given the other picks (so a choice that gives nothing is never offered).
   Within a group any choice may match; across groups all must. Job seekers filter jobs, recruiters filter job seekers. */
import { SALARY, type Profile } from '@/constants/demo-data';
import { companyCredits, repTier } from '@/features/app/lib/reputation';
import { JOB_TYPE, WORK_MODE } from '@/features/jobs/lib/job-utils';
import type { Role } from '@/types/api';
import { inSector, SECTORS, textHas } from './sector';

export type PayFilter = { min: number; max: number; neg: boolean };

/** The pay filter is on once it is narrower than "from 0, no maximum". */
export const payFilterOn = (s: PayFilter) => s.min > SALARY.lo || !s.neg;

const LOOKING_FOR: Record<string, string> = { full_time: 'Full-time', freelancer: 'Freelance', intern: 'Internship' };
/** Company size: [team size up to, name], smallest first. */
const SIZES: Array<[number, string]> = [[10, 'Startup (up to 10)'], [50, 'Small (11 to 50)'], [250, 'Mid-size (51 to 250)'], [Infinity, 'Large (over 250)']];
/** Experience: [months under, name], least first. */
const EXPERIENCE: Array<[number, string]> = [[12, 'Fresher (under 1 year)'], [36, '1 to 3 years'], [72, '3 to 6 years'], [Infinity, 'Over 6 years']];

const sizeOf = (n: number | null | undefined) => (n == null || n < 1 ? [] : [SIZES.find(([upTo]) => n <= upTo)![1]]);
const yearsOf = (months: number | null | undefined) => (months == null ? [] : [EXPERIENCE.find(([under]) => months < under)![1]]);
/** Every city a place names, as the jobs list counts them: "Hybrid - Pune, Gurugram" → Pune, Gurugram. A work
 *  mode on its own ("Remote") is not a city. */
const citiesOf = (text: string | null | undefined): string[] => {
  const out: string[] = [];
  for (const part of (text || '').split(/\s*[,;]\s*/)) {
    const c = part.replace(/^\s*(hybrid|remote|on-?site|wfh)\s*[-–:]\s*/i, '').replace(/\(.*$/, '').trim();
    if (!c || /^(remote|hybrid|on-?site|wfh|anywhere|india)$/i.test(c)) continue;
    const name = c.charAt(0).toUpperCase() + c.slice(1);
    if (!out.some((x) => x.toLowerCase() === name.toLowerCase())) out.push(name);
  }
  return out;
};

interface Group {
  name: string;
  /** The values of this group a card has (none = the card can't pass a pick in this group). */
  values: (p: Profile) => string[];
  /** Values in a fixed order (sizes, years, tiers); otherwise most cards first. */
  order?: string[];
  /** Words can be added with a search box (matched against the card's text). */
  search?: boolean;
}

const sectorGroup: Group = { name: 'Sector', values: (p) => SECTORS.filter((s) => inSector(p, s)), order: [...SECTORS], search: true };
const job = (p: Profile) => (p.live?.card.kind === 'job' ? p.live.card.job : null);
const person = (p: Profile) => (p.live?.card.kind === 'candidate' ? p.live.card.person : null);

export const GROUPS: Record<Role, Group[]> = {
  candidate: [
    sectorGroup,
    { name: 'Work mode', values: (p) => (job(p) && WORK_MODE[job(p)!.work_mode] ? [WORK_MODE[job(p)!.work_mode]] : []) },
    { name: 'City', values: (p) => citiesOf(job(p)?.location) },
    { name: 'Job type', values: (p) => (job(p) && JOB_TYPE[job(p)!.job_type] ? [JOB_TYPE[job(p)!.job_type]] : []) },
    { name: 'Company size', values: (p) => sizeOf(job(p)?.team_size), order: SIZES.map(([, n]) => n) },
    { name: 'Recruiter badge', values: (p) => (job(p) ? [repTier(companyCredits(job(p)!.company_name)).name] : []) },
  ],
  employer: [
    sectorGroup,
    { name: 'City', values: (p) => citiesOf(person(p)?.city) },
    { name: 'Looking for', values: (p) => (person(p)?.candidate_type ? [LOOKING_FOR[person(p)!.candidate_type!]] : []) },
    { name: 'Experience', values: (p) => yearsOf(person(p)?.experience_months), order: EXPERIENCE.map(([, n]) => n) },
    { name: 'Documents', values: (p) => (person(p)?.verified ? ['Verified'] : []) },
  ],
};

/* A pick is stored as "Group|Value", so the same word in two groups stays apart. */
export const pickKey = (group: string, value: string) => group + '|' + value;
export const pickValue = (key: string) => key.slice(key.indexOf('|') + 1);
const pickGroup = (key: string) => key.slice(0, key.indexOf('|'));

/** Does the card have this value of the group? A sector word added with the search box is looked for in its text. */
function has(p: Profile, g: Group, value: string): boolean {
  if (!p.live?.card) return true; // not from the backend: nothing to read, never hidden
  if (g.search && !(SECTORS as readonly string[]).includes(value)) return textHas(p, value);
  return g.values(p).includes(value);
}

/** A job's pay (₹ per year) reaches into the range asked for (lakh per year). Jobs that don't state it are left out. */
function payMatches(p: Profile, s: PayFilter): boolean {
  const j = job(p);
  if (!j) return true;
  const lo = Number(j.salary_min ?? j.salary_max) || 0;
  const hi = Number(j.salary_max ?? j.salary_min) || 0;
  if (!lo && !hi) return false;
  return hi / 1e5 >= s.min && (s.neg || lo / 1e5 <= s.max);
}

/** The picks of each group (picks of a group this role doesn't have are ignored). */
function byGroup(role: Role, picked: string[]): Map<Group, string[]> {
  const out = new Map<Group, string[]>();
  for (const key of picked) {
    const g = GROUPS[role].find((x) => x.name === pickGroup(key));
    if (g) out.set(g, [...(out.get(g) || []), pickValue(key)]);
  }
  return out;
}

const passes = (p: Profile, groups: Map<Group, string[]>, payOn: boolean, pay: PayFilter, skip?: Group) => {
  if (payOn && !payMatches(p, pay)) return false;
  for (const [g, values] of groups) if (g !== skip && !values.some((v) => has(p, g, v))) return false;
  return true;
};

/** The cards that pass the Filters pop-up. */
export function filterDeck(cards: Profile[], role: Role, picked: string[], pay: PayFilter): Profile[] {
  const groups = byGroup(role, picked);
  const payOn = role === 'candidate' && payFilterOn(pay);
  if (!groups.size && !payOn) return cards;
  return cards.filter((p) => passes(p, groups, payOn, pay));
}

export interface FacetGroup {
  name: string;
  search: boolean;
  options: Array<{ value: string; key: string; count: number; on: boolean }>;
}

/**
 * The choices of each group from the cards: every value a card has, plus the words added with the search box and
 * anything picked. count = the cards it would show with the other groups' picks. A group no card has a value of is
 * left out (unless something in it is picked).
 */
export function deckFacets(cards: Profile[], role: Role, picked: string[], added: Record<string, string[]>, pay: PayFilter): FacetGroup[] {
  const groups = byGroup(role, picked);
  const payOn = role === 'candidate' && payFilterOn(pay);
  const out: FacetGroup[] = [];
  for (const g of GROUPS[role]) {
    const pool = cards.filter((p) => passes(p, groups, payOn, pay, g));
    const counts = new Map<string, number>();
    for (const p of cards) for (const v of g.values(p)) counts.set(v, counts.get(v) || 0); // every value the deck has
    for (const p of pool) for (const v of g.values(p)) counts.set(v, (counts.get(v) || 0) + 1);
    const mine = groups.get(g) || [];
    for (const v of [...(added[g.name] || []), ...mine]) if (!counts.has(v)) counts.set(v, pool.filter((p) => has(p, g, v)).length);
    let values = [...counts.keys()];
    values = g.order
      ? values.sort((a, b) => (g.order!.indexOf(a) + 1 || 99) - (g.order!.indexOf(b) + 1 || 99))
      : values.sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b));
    if (!values.length && !g.search) continue;
    out.push({ name: g.name, search: !!g.search, options: values.map((v) => ({ value: v, key: pickKey(g.name, v), count: counts.get(v)!, on: mine.includes(v) })) });
  }
  return out;
}

/** The pay slider's top (lakh per year): the best-paid job in the deck, rounded up to 5; null when no job states pay. */
export function payCeiling(cards: Profile[]): number | null {
  let top = 0;
  for (const p of cards) {
    const j = job(p);
    if (j) top = Math.max(top, Number(j.salary_max ?? j.salary_min) || 0);
  }
  return top ? Math.max(5, Math.ceil(top / 1e5 / 5) * 5) : null;
}

/** How many filters are on (the number on the Filters button). */
export const filterCount = (role: Role, picked: string[], pay: PayFilter) =>
  [...byGroup(role, picked).values()].flat().length + (role === 'candidate' && payFilterOn(pay) ? 1 : 0);
