/* Backend cards (GET /matching/deck, /requests, /matches) → the Profile shape the Discover, Requests and Matches
   screens draw. The card itself stays in `live.card` for the pages that show more (job description, experience…). */
import type { LiveCard, Profile } from '@/constants/demo-data';
import type { MatchCard } from '@/types/api';
import { colorFor, expText, JOB_TYPE, payText } from '@/features/jobs/lib/job-utils';
import { initials } from '@/lib/utils';

const WORK_MODE: Record<string, string> = { onsite: 'On-site', remote: 'Remote', hybrid: 'Hybrid' };
const LOOKING_FOR: Record<string, string> = { full_time: 'Full-time', freelancer: 'Freelance', intern: 'Internship' };

const short = (text: string | null | undefined, n: number) => {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};

/**
 * A job description split for the details pop-up. Recruiters' jobs keep "What is expected:" after the description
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

/** "4 yrs", "8 months", "Fresher" from months of experience. */
export function yearsText(months: number | null | undefined): string {
  if (!months) return 'Fresher';
  if (months < 12) return months + (months === 1 ? ' month' : ' months');
  const y = Math.round((months / 12) * 10) / 10;
  return (Number.isInteger(y) ? y : y.toFixed(1)) + (y === 1 ? ' yr' : ' yrs');
}

export function cardToProfile(card: MatchCard, extra: Partial<LiveCard> = {}): Profile {
  if (card.kind === 'job') {
    const j = card.job;
    const city = (j.location || 'India').split(/[,(]/)[0].trim();
    return {
      id: card.card_id,
      ini: initials(j.company_name || 'Co'),
      name: j.company_name,
      sub: j.title + ' · ' + city,
      fit: card.fit.score,
      color: colorFor(j.company_name),
      desc: short(j.description, 280),
      stats: [
        ['Pay', payText(j as never)],
        ['Location', city.toLowerCase() === (WORK_MODE[j.work_mode] || '').toLowerCase() ? city : city + ' · ' + (WORK_MODE[j.work_mode] || 'On-site')],
        ['Contract', JOB_TYPE[j.job_type] || 'Full-time'],
        ['Experience', expText(j)],
      ],
      tags: [],
      strengths: '',
      growth: '',
      ref: '',
      role: j.title,
      live: { kind: 'job', jobId: j.id, card, ...extra },
    };
  }
  const p = card.person;
  const exp = yearsText(p.experience_months);
  const latest = p.experience[0];
  const label = p.headline || latest?.title || 'Verified job seeker';
  return {
    id: card.card_id,
    // before a match there is no name: the card goes by its headline
    ini: initials(p.full_name || label) || 'JS',
    name: p.full_name || label,
    sub: [p.full_name ? label : null, exp + ' experience', p.city].filter(Boolean).join(' · '),
    fit: card.fit.score,
    color: colorFor('candidate-' + card.candidate_id),
    desc: p.about || (latest ? [latest.title, latest.company].filter(Boolean).join(' at ') : 'This job seeker has not written about themselves yet.'),
    stats: [
      ['Experience', exp],
      ['Location', p.city || 'Not shared'],
      ['Looking for', (p.candidate_type && LOOKING_FOR[p.candidate_type]) || 'Any'],
      ['For your job', card.job.title],
    ],
    tags: p.skills,
    strengths: p.strengths || '',
    growth: p.growth_areas || '',
    ref: '',
    role: card.job.title,
    dob: p.date_of_birth ? new Date(p.date_of_birth).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : undefined,
    gender: p.gender ? { female: 'Female', male: 'Male', non_binary: 'Non-binary', not_said: 'Prefer not to say' }[p.gender] : undefined,
    dis: p.disability || undefined,
    live: { kind: 'candidate', jobId: card.job.id, candidateId: card.candidate_id, card, ...extra },
  };
}
