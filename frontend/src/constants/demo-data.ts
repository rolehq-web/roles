/* Sample copy for the in-app screens that have no API yet (chat, invite, help…), and the shapes the Discover /
   Requests / Matches screens draw (Profile; backend cards are turned into it by features/matching/lib/cards.ts). */

export interface Profile {
  id: string;
  ini: string;
  name: string;
  sub: string;
  fit: number;
  /** A recruiter with no open job is browsing this card: no match % and no request until they post a job. */
  browse?: boolean;
  color: string;
  desc: string;
  stats: Array<[string, string]>;
  tags: string[];
  strengths: string;
  growth: string;
  ref: string;
  refBy?: string;
  refNote?: string;
  role: string;
  dob?: string;
  gender?: string;
  dis?: string;
  /** Set for cards that come from the backend (Discover, Requests, Matches). */
  live?: LiveCard;
}

/** What a backend card adds to a Profile: ids for the APIs, the fit checks, and the details its page shows. */
export interface LiveCard {
  kind: 'job' | 'candidate';
  jobId: number;
  candidateId?: number;
  requestId?: number;
  /** An application to answer (the job seeker pressed Apply): POST /matching/applications/:id/accept | decline */
  applicationId?: number;
  matchId?: number;
  /** When the match was made (GET /matching/matches). */
  matchedAt?: string;
  passId?: number;
  card: import('@/types/api').MatchCard;
}

export interface ReceivedRequest {
  id: string;
  d: string;
  exp: number;
  /** An application (Apply), not a request: it doesn't expire. ago = days since they applied */
  applied?: boolean;
  ago?: number;
  start?: number;
  job?: number;
}
export interface SentRequest {
  id: string;
  st: string;
  /** Backend requests: waiting, declined or expired. */
  status?: 'pending' | 'declined' | 'expired';
}

/** Pay filter slider of job seekers: ₹ lakh per year. The default (from 0, no maximum) filters nothing. `hi` is only
 *  the fallback top: the pop-up uses the best-paid job in the deck (deck-filter.ts payCeiling). */
export const SALARY = { lo: 0, hi: 60, step: 0.5, def: { candidate: { min: 0, max: 60, neg: true }, employer: { min: 0, max: 60, neg: true } } };

/** Recruiter reputation tiers: [Credits from, name]. */
export const REP_TIERS: Array<[number, string]> = [[0, 'Newcomer'], [10, 'Active'], [30, 'Trusted'], [50, 'Top Recruiter'], [100, 'Elite']];

/** Each company's live Credits and where they came from. */
export const COMPANY_CREDITS: Record<string, number> = { meraki: 62, supari: 28, kaleido: 18, northline: 6 };
export const COMPANY_CREDIT_BREAKDOWN: Record<string, number[]> = {
  meraki: [1, 14, 10, 4, 4, 1, 0, 0, 0],
  supari: [1, 6, 5, 1, 2, 1, 0, 0, 0],
  kaleido: [1, 3, 4, 0, 2, 1, 0, 0, 0],
  northline: [1, 0, 1, 0, 0, 0, 0, 0, 0],
};

export const FIT_FACTORS: Array<[string, number]> = [['Rôle and skills', 35], ['Experience', 15], ['Pay', 20], ['Contract', 10], ['Location', 12], ['Availability', 8]];

export const EDUCATION: Array<[string, string, string]> = [
  ['NID Ahmedabad', 'B.Des, Product Design', '2014 to 2018'],
  ["St. Xavier's College, Mumbai", 'Class 12, Commerce', '2012 to 2014'],
];
export const CERTIFICATIONS: Array<[string, string, boolean]> = [
  ['Google UX Design Certificate', 'Coursera · 2022', true],
  ['Online design certificate', 'Interaction Design · 2021', false],
];
export const PROJECTS: Array<[string, string, string]> = [
  ['Fintech onboarding redesign', 'Simplified the first-run flow and lifted activation by a fifth.', 'PDF'],
  ['Design system for 9 clients', 'One shared component library that cut handoff time across studio projects.', 'Figma link'],
];
export const WORK_HISTORY: Array<[string, string, string]> = [
  ['Senior Product Designer', 'Inkline Studio', 'Apr 2023 to present'],
  ['Product Designer', 'Halcyon Advertising', 'Jun 2020 to Mar 2023'],
  ['Design Intern', 'Studio Orbit', 'Jan 2020 to May 2020'],
];

/** Referral records shown on company profiles. */
export const REFERRALS: Record<string, Array<[string, string, string, string]>> = {
  meraki: [['Priya N.', 'Brand Strategist', 'Hired', 'Jun 2026'], ['Dev P.', 'Motion Designer', 'Interview', 'May 2026'], ['Sana Q.', 'Copywriter', 'Interview', 'Apr 2026'], ['Rohan M.', 'Art Director', 'No interview', 'Mar 2026'], ['Ira B.', 'Illustrator', 'No interview', 'Feb 2026']],
  kaleido: [['Neel R.', 'Editor', 'Interview', 'May 2026'], ['Tara S.', 'Producer', 'No interview', 'Mar 2026']],
};

/** A job description of the demo company: [title, details, pay, what it covers, what is expected]. */
export type RoleRow = [string, string, string, string, string];
