/* Backend cards (GET /matching/deck, /requests, /matches) → the Profile shape the Discover, Requests and Matches
   screens draw. The card itself stays in `live.card` for the pages that show more (job description, experience…). */
import type { LiveCard, Profile } from '@/constants/demo-data';
import type { MatchCard } from '@/types/api';
import { colorFor, expText, JOB_TYPE, payText, splitDescription } from '@/features/jobs/lib/job-utils';
import { initials } from '@/lib/utils';

const WORK_MODE: Record<string, string> = { onsite: 'On-site', remote: 'Remote', hybrid: 'Hybrid' };
const LOOKING_FOR: Record<string, string> = { full_time: 'Full-time', freelancer: 'Freelance', intern: 'Internship' };

const short = (text: string | null | undefined, n: number) => {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};

// The job pop-ups (Discover and Jobs) split descriptions the same way
export { splitDescription };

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
    // "Brand and digital agency · 24 people" when the recruiter wrote it, else the job and its city
    const company = [j.company_industry, j.team_size ? j.team_size + (j.team_size === 1 ? ' person' : ' people') : null].filter(Boolean).join(' · ');
    return {
      id: card.card_id,
      ini: initials(j.company_name || 'Co'),
      name: j.company_name,
      sub: company || j.title + ' · ' + city,
      fit: card.fit?.score ?? 0,
      color: colorFor(j.company_name),
      desc: short(splitDescription(j.description).covers, 280),
      stats: [
        ['Pay', payText(j as never)],
        ['Location', city.toLowerCase() === (WORK_MODE[j.work_mode] || '').toLowerCase() ? city : city + ' · ' + (WORK_MODE[j.work_mode] || 'On-site')],
        ['Contract', JOB_TYPE[j.job_type] || 'Full-time'],
        // the company line takes the job title's place under the name, so the title shows here
        company ? ['Hiring for', j.title] : ['Experience', expText(j)],
      ],
      tags: j.skills || [],
      strengths: j.strengths || '',
      growth: j.growth_areas || '',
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
    fit: card.fit?.score ?? 0,
    browse: !card.job,
    color: colorFor('candidate-' + card.candidate_id),
    desc: p.about || (latest ? [latest.title, latest.company].filter(Boolean).join(' at ') : 'This job seeker has not written about themselves yet.'),
    stats: [
      ['Experience', exp],
      ['Location', p.city || 'Not shared'],
      ['Looking for', (p.candidate_type && LOOKING_FOR[p.candidate_type]) || 'Any'],
      card.job ? ['For your job', card.job.title] : ['Requests', 'Post a job first'],
    ],
    tags: p.skills,
    strengths: p.strengths || '',
    growth: p.growth_areas || '',
    ref: '',
    role: card.job?.title || '',
    dob: p.date_of_birth ? new Date(p.date_of_birth).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : undefined,
    gender: p.gender ? { female: 'Female', male: 'Male', non_binary: 'Non-binary', not_said: 'Prefer not to say' }[p.gender] : undefined,
    dis: p.disability || undefined,
    live: { kind: 'candidate', jobId: card.job?.id ?? 0, candidateId: card.candidate_id, card, ...extra },
  };
}
