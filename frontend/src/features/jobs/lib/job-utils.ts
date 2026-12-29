/* Turns backend jobs into what the job cards and filters show. */
import type { ApiJob, JobFacets } from '@/types/api';
import type { ListJobsQuery } from '@/services/jobs.service';
import { fmtAgo, initials } from '@/lib/utils';
import { SECTOR_KEY, type Sector } from '@/features/discover/lib/sector';

export interface Job {
  key: string;
  apiId: number;
  coName: string;
  ini: string;
  color: string;
  size: string;
  dept: string;
  title: string;
  ind: string;
  msme: boolean;
  loc: string;
  mode: string;
  skills: string[];
  pay: string;
  exp: string;
  cats: string[];
  desc: string;
  req: string;
  isNew: boolean;
  postedAt: string | null;
  /** Salary range in lakh per year, or null when not disclosed. */
  sal: [number, number] | null;
  /** Experience range in years. */
  ex: [number, number];
  edu: string;
  ago: string;
  collar: 'White collar' | 'Blue collar';
  ord: number;
}

export const JOB_TYPE: Record<ApiJob['job_type'], string> = { full_time: 'Full-time', part_time: 'Part-time', freelance: 'Freelance', internship: 'Internship' };
export const WORK_MODE: Record<string, string> = { onsite: 'Onsite', remote: 'Remote', hybrid: 'Hybrid' };
const COLORS = ['#B46D39', '#5B6B4E', '#3E5C76', '#8A4F7D', '#6B5B3E', '#2F6F6A'];

/** "Mumbai, India", or just "Remote" for a remote-only listing. */
export const placeText = (j: Pick<Job, 'loc'>) => (/^remote$/i.test(j.loc) ? 'Remote' : j.loc + ', India');
/** The work mode after the place, unless the place already says it ("Remote · Remote"). */
export const modeText = (j: Pick<Job, 'loc' | 'mode'>) => (j.loc.toLowerCase() === j.mode.toLowerCase() ? '' : j.mode);

/** The same colour for a company everywhere (job cards and the companies page). */
export function colorFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

const lpa = (n: number) => Math.round(n / 10000) / 10;
const perMonth = (n: number) => Math.round(n / 12).toLocaleString('en-IN');

/** Pay is shown per month for internships, freelance and part-time work, and in LPA only for full-time jobs. */
export const payIsMonthly = (t: ApiJob['job_type']) => t !== 'full_time';

/** "₹4–6 LPA" (full-time), "₹25,000 / month" (every other type) or "Not disclosed". Salaries are kept in ₹ a year. */
export function payText(j: Pick<ApiJob, 'salary_min' | 'salary_max' | 'job_type'>): string {
  const a = Number(j.salary_min) || 0;
  const b = Number(j.salary_max) || 0;
  if (!a && !b) return 'Not disclosed';
  const lo = a || b;
  const hi = b || a;
  if (payIsMonthly(j.job_type)) return '₹' + perMonth(lo) + (hi !== lo ? '–' + perMonth(hi) : '') + ' / month';
  return '₹' + lpa(lo) + (hi !== lo ? '–' + lpa(hi) : '') + ' LPA';
}

const nums = (s: string) => (String(s).match(/\d+(\.\d+)?/g) || []).map(Number);

/** The highest salary the backend accepts (₹ per year, jobValidation MAX_SALARY). */
export const MAX_SALARY = 1_000_000_000;

/**
 * Salary text → [min, max] in ₹ per year, or null ("Not disclosed", no number).
 * Understands "₹8–12 LPA", "6 lakh", "1.2 Cr", "₹20,000 / month", "20k pm", "₹6,00,000".
 * A bare number is read by its size: under 1,000 = lakh a year ("8–12"), under 1,00,000 = a month
 * ("20000", a stipend), bigger = ₹ a year ("600000").
 */
export function payRupees(text: string): [number, number] | null {
  const p = String(text).toLowerCase().replace(/,/g, '');
  if (/disclosed/.test(p)) return null;
  const n = nums(p);
  if (!n.length) return null;
  const thousand = /\d\s*k\b/.test(p) ? 1000 : 1;
  const crore = /\d\s*cr\b|crore/.test(p);
  const lakh = /lpa|lakh|lac|\d\s*l\b/.test(p);
  const month = /month|\bp\.?\s?m\b|\/\s*mo?\b/.test(p);
  const rupees = (v: number) => {
    v *= thousand;
    if (crore) return v * 1e7;
    if (lakh) return v * 1e5;
    if (month) return v * 12;
    if (v < 1000) return v * 1e5;
    if (v < 100000) return v * 12;
    return v;
  };
  const a = Math.round(rupees(n[0]));
  const b = Math.round(rupees(n[1] ?? n[0]));
  return [Math.min(a, b), Math.max(a, b)];
}

/**
 * The Post a job salary box → [min, max] in ₹ a year, null for "Not disclosed", or a message saying what is wrong.
 * Full-time pay is written in LPA ("8–12 LPA", "8-12", "6 lakh"; a big number like 6,00,000 is ₹ a year); every
 * other type is written per month ("₹20,000", "15,000–25,000 / month", "20k"). The other unit is refused.
 */
export function payFromForm(text: string, type: ApiJob['job_type']): [number, number] | null | string {
  const p = String(text).toLowerCase().replace(/,/g, '');
  if (/disclosed/.test(p)) return null;
  const n = nums(p);
  if (!n.length) return 'No amount found.';
  const thousand = /\d\s*k\b/.test(p) ? 1000 : 1;
  const yearly = /lpa|lakh|lac|\d\s*l\b|crore|\d\s*cr\b|annum|\bp\.?\s?a\b|year|\byr/.test(p);
  const monthly = /month|\bp\.?\s?m\b|\/\s*mo?\b/.test(p);
  let r: number[];
  if (payIsMonthly(type)) {
    if (yearly) return 'Write it per month, not in LPA or a year (e.g. ₹20,000 / month).';
    r = n.slice(0, 2).map((v) => v * thousand);
    if (r.some((v) => v < 100)) return 'Write the full amount per month (e.g. 20000 or 20k), not in lakh.';
    r = r.map((v) => v * 12);
  } else {
    if (monthly) return 'Full-time salary is written in LPA (e.g. 8–12 LPA), not per month.';
    const crore = /\d\s*cr\b|crore/.test(p);
    r = n.slice(0, 2).map((v) => {
      v *= thousand;
      return crore ? v * 1e7 : v < 1000 ? v * 1e5 : v;
    });
  }
  const a = Math.round(r[0]);
  const b = Math.round(r[1] ?? r[0]);
  return [Math.min(a, b), Math.max(a, b)];
}

/** Salary text → [min, max] in lakh per year. */
export function salaryRange(p: string): [number, number] | null {
  const r = payRupees(p);
  return r ? [Math.round(r[0] / 10000) / 10, Math.round(r[1] / 10000) / 10] : null;
}

/** "2–5 yrs", "Fresher", "3+ yrs" or "Any" (not stated) from the job's experience_min / max. */
export function expText(j: Pick<ApiJob, 'experience_min' | 'experience_max' | 'job_type'>): string {
  const a = j.experience_min;
  const b = j.experience_max;
  if (a == null && b == null) return j.job_type === 'internship' ? 'Fresher' : 'Any';
  if (!b) return a ? a + '+ yrs' : 'Fresher';
  return (a ?? 0) === b ? b + (b === 1 ? ' yr' : ' yrs') : (a ?? 0) + '–' + b + ' yrs';
}

/**
 * A job description split for the details pop-ups. Recruiters' jobs keep "What is expected:" after the description
 * (Post a job); imported jobs end with "Experience: / Salary: / Skills: / Source:" lines.
 */
export function splitDescription(text: string | null | undefined): { covers: string; expected: string } {
  let covers = (text || '').replace(/\r/g, '');
  let expected = '';
  const at = covers.search(/\n\s*What is expected:\s*\n/i);
  if (at >= 0) {
    expected = covers.slice(at).replace(/^\s*What is expected:\s*/i, '');
    covers = covers.slice(0, at);
  }
  const facts: string[] = [];
  covers = covers
    .split('\n')
    .filter((line) => {
      const m = line.match(/^(Experience|Skills|Salary|Source):\s*(.*)$/i);
      if (!m) return true;
      if (/experience|skills/i.test(m[1]) && m[2].trim()) facts.push('• ' + m[1] + ': ' + m[2].trim());
      return false;
    })
    .join('\n')
    .trim();
  return { covers, expected: [expected.trim(), ...facts].filter(Boolean).join('\n') };
}

export function toJob(j: ApiJob, i: number): Job {
  const co = j.company_name || 'Company';
  // "What is expected:" (Post a job) and the Experience / Skills lines of imported jobs go to their own section
  const { covers, expected } = splitDescription(j.description);
  const intern = j.job_type === 'internship';
  const cats = intern ? [] : ['white'];
  const pay = payText(j);
  const exp = expText(j);
  const title = j.title;
  return {
    key: 'api-' + j.id,
    apiId: j.id,
    coName: co,
    ini: initials(co),
    color: colorFor(co),
    size: '',
    dept: JOB_TYPE[j.job_type] || 'Jobs',
    title,
    ind: JOB_TYPE[j.job_type] || 'Jobs',
    msme: false,
    loc: (j.location || 'India').split(/[,(]/)[0].trim(),
    mode: WORK_MODE[j.work_mode] || 'Onsite',
    skills: j.skills || [],
    pay,
    exp,
    cats,
    desc: covers,
    req: expected || 'Not specified.',
    isNew: !!j.posted_at && Date.now() - new Date(j.posted_at).getTime() < 3 * 864e5,
    postedAt: j.posted_at,
    sal: salaryRange(pay),
    ex: [j.experience_min ?? 0, j.experience_max ?? j.experience_min ?? 40],
    edu: cats.indexOf('blue') >= 0 ? '10th / 12th / ITI' : /intern/i.test(title) ? 'Pursuing graduation' : 'Graduate',
    ago: j.posted_at ? fmtAgo(new Date(j.posted_at).getTime()) : 'Just now',
    collar: cats.indexOf('blue') >= 0 ? 'Blue collar' : 'White collar',
    ord: i,
  };
}

/* ---------- filters of the jobs page ---------- */

export interface JobFilters {
  q?: string;
  loc?: string;
  /** Job type label ("Full-time"). */
  cat?: string;
  /** Work mode label ("Remote"). */
  mode?: string;
  /** Sector label ("Marketing"), from the Filters pop-up. */
  sector?: string;
  tag?: string | null;
  co?: string | null;
  saved?: boolean;
  /** Years of experience, min and max. */
  min?: string;
  max?: string;
  smin?: string;
  smax?: string;
  sort: 'new' | 'sal' | 'exp';
}

export const EMPTY_FILTERS: JobFilters = { sort: 'new' };

const TYPE_OF_LABEL = Object.fromEntries(Object.entries(JOB_TYPE).map(([k, v]) => [v, k])) as Record<string, ApiJob['job_type']>;
const idOf = (key: string) => key.replace('api-', '');

/** A whole number of years 0–50 from what was typed, or undefined. */
const yearsOf = (v?: string) => {
  if (v == null || v.trim() === '') return undefined;
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(50, Math.max(0, n)) : undefined;
};

/**
 * The jobs page filters as a backend query (GET /jobs/guest). null = no job can match, so nothing is asked.
 * Experience goes to the backend (jobs that don't state it are left out). The home-page categories come from the
 * job type (the backend has no column for them): blue collar / MSME / diversity match nothing yet, white collar =
 * everything except internships.
 */
export function toQuery(
  F: JobFilters,
  opts: { saved: string[]; applied: string[]; only?: 'applied' | 'saved'; page: number; limit: number },
): ListJobsQuery | null {
  const q: ListJobsQuery = { page: opts.page, limit: opts.limit, sort: F.sort === 'sal' ? 'salary' : F.sort === 'exp' ? 'experience' : 'new' };
  const type = F.cat ? TYPE_OF_LABEL[F.cat] : undefined;

  if (F.q) q.search = F.q.trim();
  if (F.loc) q.location = F.loc;
  if (F.co) q.company = F.co;
  if (F.mode) q.work_mode = F.mode.toLowerCase() as ApiJob['work_mode'];
  if (F.sector && F.sector in SECTOR_KEY) q.sector = SECTOR_KEY[F.sector as Sector];
  if (F.tag && ['blue', 'msme', 'div'].includes(F.tag)) return null;
  if (F.tag === 'white') {
    if (type === 'internship') return null;
    q.exclude_job_type = 'internship';
  }
  if (type) q.job_type = type;

  // "5" to "2" is read as 2 to 5
  let emin = yearsOf(F.min);
  let emax = yearsOf(F.max);
  if (emin !== undefined && emax !== undefined && emin > emax) [emin, emax] = [emax, emin];
  if (emin !== undefined) q.experience_min = emin;
  if (emax !== undefined) q.experience_max = emax;

  if (F.smin) q.salary_min = Math.round(+F.smin * 100000);
  if (F.smax) q.salary_max = Math.round(+F.smax * 100000);

  // Saved / applied jobs live in this browser: ask for those ids only
  let ids: string[] | null = null;
  if (F.saved || opts.only === 'saved') ids = opts.saved;
  if (opts.only === 'applied') ids = ids ? ids.filter((k) => opts.applied.includes(k)) : opts.applied;
  if (ids) {
    if (!ids.length) return null;
    q.ids = ids.slice(0, 100).map(idOf).join(',');
  }
  return q;
}

/** A filter choice and how many listed jobs have it. */
export interface FacetOption {
  label: string;
  jobs: number;
}

const SECTOR_OF_KEY = Object.fromEntries(Object.entries(SECTOR_KEY).map(([label, key]) => [key, label])) as Record<string, string>;

/**
 * The choices of the jobs filters, from the listed jobs (GET /jobs/guest/facets): only what has jobs, most first.
 * Until the facets load (or on an older backend) the lists are empty and the boxes offer every value.
 */
export function facetOptions(f: JobFacets | null) {
  const lpa = Number(f?.salary_max) || 0;
  return {
    types: (f?.job_types || []).filter((x) => JOB_TYPE[x.value]).map((x) => ({ label: JOB_TYPE[x.value], jobs: x.jobs })),
    modes: (f?.work_modes || []).filter((x) => WORK_MODE[x.value]).map((x) => ({ label: WORK_MODE[x.value], jobs: x.jobs })),
    sectors: (f?.sectors || []).filter((x) => SECTOR_OF_KEY[x.value]).map((x) => ({ label: SECTOR_OF_KEY[x.value], jobs: x.jobs })),
    cities: f?.cities?.length ? f.cities.map((x) => ({ label: x.value, jobs: x.jobs })) : (f?.locations || []).map((label) => ({ label, jobs: 0 })),
    /** Highest salary any job states, in lakh per year (rounded up), or null. */
    salaryMax: lpa ? Math.ceil(lpa / 100000) : null,
    experienceMax: f?.experience_max ?? null,
  };
}

/** Job categories on the home page and their filter tag. */
export const JOB_CATEGORIES = [
  { key: 'white', title: 'White Collar Jobs', short: 'White collar', sub: 'Office and professional rôles', glyph: 'catWhite' },
  { key: 'blue', title: 'Blue Collar Jobs', short: 'Blue collar', sub: 'Skilled and frontline rôles', glyph: 'catBlue' },
  { key: 'msme', title: 'MSME Jobs', short: 'MSME', sub: 'Jobs at growing small businesses', glyph: 'catMsme' },
  { key: 'div', title: 'Diversity Jobs', short: 'Diversity', sub: 'Inclusive workplaces, equal chances', glyph: 'catDiv' },
  { key: 'all', title: 'View All Jobs', short: 'All', sub: 'Every open rôle on rôle.', glyph: 'catAll' },
] as const;

/** Job type and work mode from what a recruiter typed on the post-a-job form. */
export function jobTypeOf(y: string): ApiJob['job_type'] {
  const t = y.toLowerCase();
  return /intern/.test(t) ? 'internship' : /part/.test(t) ? 'part_time' : /freelan|contract/.test(t) ? 'freelance' : 'full_time';
}
export function workModeOf(l: string): ApiJob['work_mode'] {
  return /remote/i.test(l) ? 'remote' : /hybrid/i.test(l) ? 'hybrid' : 'onsite';
}
