/* The sector of a Discover card (job seeker or company), worked out from what the card already says: headline, job
   titles, skills and company industry. The same sectors and words as the jobs list on the backend
   (constant.JOB_SECTORS) and the Filters pop-ups. */
import type { Profile } from '@/constants/demo-data';

export const SECTORS = ['Media and Creative', 'Marketing', 'Finance', 'Technology'] as const;
export type Sector = (typeof SECTORS)[number];

/** The backend's key for each sector (GET /jobs/guest?sector=). */
export const SECTOR_KEY: Record<Sector, string> = { 'Media and Creative': 'media_creative', Marketing: 'marketing', Finance: 'finance', Technology: 'technology' };

/** Words that point to each sector, matched at the start of a word ("design" also matches "designer");
 *  a trailing space means the whole word only ("sales " is not "Salesforce"). */
const SECTOR_WORDS: Record<Sector, string[]> = {
  Marketing: ['marketing', 'marketer', 'brand', 'seo', 'sem', 'social media', 'content', 'campaign', 'advertis', 'growth', 'performance marketing', 'public relations', 'pr ', 'copywrit', 'digital agency', 'media buying', 'sales '],
  'Media and Creative': ['design', 'creative', 'film', 'video', 'motion', 'animat', 'illustrat', 'photograph', 'art director', 'graphic', 'ux', 'ui', 'editor', 'editing', 'production', 'studio', 'media', 'music', 'writer', 'journalis'],
  Finance: ['finance', 'financial', 'account', 'audit', 'tax', 'bank', 'invest', 'chartered', 'ca ', 'treasury', 'payroll', 'credit', 'insurance', 'fintech'],
  Technology: ['developer', 'engineer', 'software', 'tech', 'data', 'devops', 'cloud', 'programm', 'frontend', 'front-end', 'backend', 'back-end', 'full stack', 'fullstack', 'it ', 'qa', 'testing', 'machine learning', 'ai ', 'cyber', 'mobile app', 'web'],
};

/** Lowercase words with single spaces around them, so " word" finds the start of a word. */
const words = (parts: Array<string | null | undefined>) => ' ' + parts.filter(Boolean).join(' ').toLowerCase().replace(/[^a-z0-9+#-]+/g, ' ') + ' ';

/** Does the card's text have these words ("Agile/Scrum" finds "agile scrum"), each from the start of a word? */
export function textHas(p: Profile, phrase: string): boolean {
  const w = words([phrase]).trim();
  return !!w && cardText(p).includes(' ' + w);
}

/** All the text a card has (for the search box): name, line under it, role, skills, description, live card details. */
export function cardText(p: Profile): string {
  const parts: string[] = [p.name, p.sub, p.role, p.desc, ...p.tags, ...p.stats.map(([, v]) => v)];
  const card = p.live?.card;
  if (card?.kind === 'job') parts.push(card.job.title, card.job.company_industry || '');
  if (card?.kind === 'candidate') {
    parts.push(card.person.headline || '', ...card.person.experience.map((e) => e.title || ''));
    if (card.job) parts.push(card.job.title);
  }
  return words(parts);
}

/** What says what a card is about (no descriptions: "it", "web" and "data" are in almost every one). */
export function sectorText(p: Profile): string {
  const card = p.live?.card;
  if (card?.kind === 'job') return words([card.job.title, card.job.company_industry, ...(card.job.skills || [])]);
  if (card?.kind === 'candidate') return words([card.person.headline, ...card.person.experience.map((e) => e.title), ...card.person.skills]);
  return words([p.role, p.sub, ...p.tags]);
}

const hits = (text: string, sector: Sector) => SECTOR_WORDS[sector].filter((w) => text.includes(' ' + w)).length;

/** The card is in this sector (it can be in more than one). */
export const inSector = (p: Profile, sector: Sector) => hits(sectorText(p), sector) > 0;

/** The card's main sector: the one with the most matching words, or null when nothing points to one. */
export function sectorOf(p: Profile): Sector | null {
  const text = sectorText(p);
  let best: Sector | null = null;
  let bestHits = 0;
  for (const sector of SECTORS) {
    const n = hits(text, sector);
    if (n > bestHits) {
      best = sector;
      bestHits = n;
    }
  }
  return best;
}
