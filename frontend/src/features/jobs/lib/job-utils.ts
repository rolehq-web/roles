/* Turns backend jobs into what the job cards and filters show. */
import type { ApiJob } from '@/types/api';
import type { ListJobsQuery } from '@/services/jobs.service';
import { fmtAgo, initials } from '@/lib/utils';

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
const WORK_MODE: Record<string, string> = { onsite: 'Onsite', remote: 'Remote', hybrid: 'Hybrid' };
const COLORS = ['#B46D39', '#5B6B4E', '#3E5C76', '#8A4F7D', '#6B5B3E', '#2F6F6A'];

/** The same colour for a company everywhere (job cards and the companies page). */
export function colorFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

const lpa = (n: number) => Math.round(n / 10000) / 10;

/** "₹4–6 LPA", "₹25,000 / month" or "Not disclosed". */
export function payText(j: ApiJob): string {
  const a = Number(j.salary_min) || 0;
  const b = Number(j.salary_max) || 0;
  if (!a && !b) return 'Not disclosed';
  if (j.job_type === 'internship' && b && b < 600000)
    return '₹' + Math.round((a || b) / 12).toLocaleString('en-IN') + (b && a !== b ? '–' + Math.round(b / 12).toLocaleString('en-IN') : '') + ' / month';
  return '₹' + lpa(a || b) + (b && a !== b ? '–' + lpa(b) : '') + ' LPA';
}

const nums = (s: string) => (String(s).match(/\d+(\.\d+)?/g) || []).map(Number);

/** Salary text → [min, max] in lakh per year. */
export function salaryRange(p: string): [number, number] | null {
  p = String(p);
  if (/disclosed/i.test(p)) return null;
  const n = nums(p.replace(/,/g, ''));
  if (!n.length) return null;
  let lo = n[0];
  let hi = n[1] || n[0];
  if (/k\s*\/\s*month/i.test(p)) {
    lo = (lo * 12) / 100;
    hi = (hi * 12) / 100;
  } else if (/month/i.test(p)) {
    lo = (lo * 12) / 100000;
    hi = (hi * 12) / 100000;
  }
  return [Math.round(lo * 10) / 10, Math.round(hi * 10) / 10];
}

function expRange(e: string): [number, number] {
  if (/fresher/i.test(e)) return [0, 1];
  const n = nums(e);
  if (!n.length) return [0, 40];
  return [n[0], /\+/.test(e) ? 40 : n[1] != null ? n[1] : n[0]];
}

export function toJob(j: ApiJob, i: number): Job {
  const co = j.company_name || 'Company';
  const intern = j.job_type === 'internship';
  const cats = intern ? [] : ['white'];
  const pay = payText(j);
  const exp = intern ? 'Fresher' : 'Any';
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
    skills: [],
    pay,
    exp,
    cats,
    desc: j.description || '',
    req: 'Not specified.',
    isNew: !!j.posted_at && Date.now() - new Date(j.posted_at).getTime() < 3 * 864e5,
    postedAt: j.posted_at,
    sal: salaryRange(pay),
    ex: expRange(exp),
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
  cat?: string;
  ind?: string;
  mode?: string;
  collar?: string;
  edu?: string;
  tag?: string | null;
  co?: string | null;
  saved?: boolean;
  min?: string;
  max?: string;
  smin?: string;
  smax?: string;
  sort: 'new' | 'sal' | 'exp';
}

export const EMPTY_FILTERS: JobFilters = { sort: 'new' };

const TYPE_OF_LABEL = Object.fromEntries(Object.entries(JOB_TYPE).map(([k, v]) => [v, k])) as Record<string, ApiJob['job_type']>;
const idOf = (key: string) => key.replace('api-', '');

/**
 * The jobs page filters as a backend query (GET /jobs/guest). null = no job can match, so nothing is asked.
 * Collar, education, experience and the home-page category come from the job type (the backend has no columns
 * for them): blue collar / MSME / diversity / 10th-12th match nothing yet; "Pursuing graduation" = internships;
 * "Graduate", white collar and more than 1 year of experience = everything except internships.
 */
export function toQuery(
  F: JobFilters,
  opts: { saved: string[]; applied: string[]; only?: 'applied' | 'saved'; page: number; limit: number },
): ListJobsQuery | null {
  const q: ListJobsQuery = { page: opts.page, limit: opts.limit, sort: F.sort === 'sal' ? 'salary' : 'new' };
  const want: { type?: ApiJob['job_type'] } = {};
  let noInternships = false;
  const setType = (t: ApiJob['job_type'] | undefined) => {
    if (!t) return true;
    if (want.type && want.type !== t) return false; // two different job types: nothing matches
    want.type = t;
    return true;
  };

  if (F.q) q.search = F.q.trim();
  if (F.loc) q.location = F.loc;
  if (F.co) q.company = F.co;
  if (F.mode) q.work_mode = F.mode.toLowerCase() as ApiJob['work_mode'];
  if (!setType(F.cat ? TYPE_OF_LABEL[F.cat] : undefined) || !setType(F.ind ? TYPE_OF_LABEL[F.ind] : undefined)) return null;

  if (F.collar === 'Blue collar' || (F.tag && ['blue', 'msme', 'div'].includes(F.tag)) || F.edu === '10th / 12th / ITI') return null;
  if (F.tag === 'white' || F.edu === 'Graduate') noInternships = true;
  if (F.edu === 'Pursuing graduation' && !setType('internship')) return null;
  if (F.min && +F.min > 40) return null;
  if (F.min && +F.min > 1) noInternships = true;
  if (noInternships) {
    if (want.type === 'internship') return null;
    q.exclude_job_type = 'internship';
  }
  if (want.type) q.job_type = want.type;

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
