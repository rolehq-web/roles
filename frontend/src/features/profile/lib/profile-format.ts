/* How profile card entries read on screen, shared by the onboarding card and Edit profile. */
import { plural } from '@/lib/utils';
import type { ProfileCertification, ProfileEducation, ProfileExperience } from '@/types/api';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "1998-05-12" → "12 May 1998". UTC on purpose: a date of birth is the same day in every time zone. */
export function fmtBirthDate(date: string): string {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** "2023-04" → "Apr 2023", "2023" → "2023" */
export function fmtMonth(m: string | null): string {
  if (!m) return '';
  const [y, mo] = m.split('-');
  return mo ? `${MONTHS[Number(mo) - 1]} ${y}` : y;
}

/** "Apr 2023 to present" */
export function fmtRange(e: ProfileExperience): string {
  const from = fmtMonth(e.start);
  const to = e.is_current ? 'present' : fmtMonth(e.end);
  if (from && to) return `${from} to ${to}`;
  return from || to;
}

/** 79 → "6 years", 7 → "7 months" */
export function fmtExperience(months: number | null): string {
  if (!months) return '';
  return months >= 12 ? plural(Math.floor(months / 12), 'year') : plural(months, 'month');
}

/** "2014 to 2018" or "2018" */
export function fmtYears(e: ProfileEducation): string {
  if (e.start_year && e.year) return `${e.start_year} to ${e.year}`;
  return String(e.year || e.start_year || '');
}

/** "B.Des, Product Design · 2014 to 2018" (the college is shown as the title) */
export function eduLine(e: ProfileEducation): string {
  return [[e.degree, e.field].filter(Boolean).join(', '), fmtYears(e)].filter(Boolean).join(' · ');
}

/** "Coursera · 2022" */
export function certLine(c: ProfileCertification): string {
  return [c.issuer, c.year].filter(Boolean).join(' · ');
}

/** Months of experience (jobs that overlap count once), like the backend. */
export function experienceMonths(exp: ProfileExperience[]): number | null {
  const now = new Date();
  const toM = (t: string | null) => {
    if (!t) return null;
    const [y, m] = t.split('-').map(Number);
    return y * 12 + (m ? m - 1 : 0);
  };
  const ranges = exp
    .map((e) => [toM(e.start), e.is_current ? now.getFullYear() * 12 + now.getMonth() : toM(e.end)] as const)
    .filter((r): r is readonly [number, number] => r[0] !== null && r[1] !== null && r[1] >= r[0])
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let last = -1;
  for (const [s, e] of ranges) {
    const from = Math.max(s, last + 1);
    if (e >= from) {
      total += e - from + 1;
      last = e;
    }
  }
  return ranges.length ? total : null;
}

/** Entries the job seeker left empty are dropped before saving. */
export const keepExperience = (e: ProfileExperience) => !!((e.title || '').trim() || (e.company || '').trim());
export const keepEducation = (e: ProfileEducation) => !!((e.degree || '').trim() || (e.institution || '').trim());
export const keepCertification = (c: ProfileCertification) => !!(c.name || '').trim();

/** The parts of a card that are still empty, as labels ("Headline", "Work experience"…): what the build couldn't find
 *  in the documents, so the job seeker is asked for it by hand. Strengths and growth areas are never in a resume. */
export const MISSING_LABELS = {
  headline: 'Headline',
  city: 'City',
  skills: 'Skills',
  about: 'About you',
  experience: 'Work experience',
  education: 'Education',
} as const;
export type MissingKey = keyof typeof MISSING_LABELS;

export function missingFields(p: {
  headline?: string | null;
  city?: string | null;
  about?: string | null;
  skills: string[] | string;
  experience: unknown[];
  education: unknown[];
}): MissingKey[] {
  const out: MissingKey[] = [];
  if (!(p.headline || '').trim()) out.push('headline');
  if (!(p.city || '').trim()) out.push('city');
  if (!(Array.isArray(p.skills) ? p.skills.length : p.skills.trim())) out.push('skills');
  if (!(p.about || '').trim()) out.push('about');
  if (!p.experience.length) out.push('experience');
  if (!p.education.length) out.push('education');
  return out;
}
