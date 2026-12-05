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
  matchId?: number;
  passId?: number;
  card: import('@/types/api').MatchCard;
}

export interface ReceivedRequest {
  id: string;
  d: string;
  exp: number;
  start?: number;
  job?: number;
}
export interface SentRequest {
  id: string;
  st: string;
  /** Backend requests: waiting, declined or expired. */
  status?: 'pending' | 'declined' | 'expired';
}

export const FILTERS: Record<'candidate' | 'employer', Array<[string, string[]]>> = {
  candidate: [
    ['Sector', ['Media and Creative', 'Marketing', 'Finance', 'Technology']],
    ['Work location', ['Hybrid', 'On-site', 'Remote']],
    ['City', ['Mumbai', 'Delhi (coming soon)', 'Bengaluru (coming soon)', 'Pune (coming soon)']],
    ['Contract type', ['Full-time', 'Part-time', 'Contract', 'Freelance']],
    ['Work period', ['Start immediately', 'Start within 30 days', 'Short term (under 3 months)', '3 to 6 months', '6 to 12 months', 'Long term or permanent']],
    ['Company size', ['Startup', 'Small', 'Mid-size', 'Large']],
    ['Badge', ['Newcomer', 'Active', 'Trusted', 'Top Recruiter', 'Elite']],
  ],
  employer: [
    ['Sector', ['Design and Creative', 'Marketing', 'Technology', 'Finance']],
    ['Work location', ['Hybrid', 'On-site', 'Remote', 'Open to relocate']],
    ['City of work', ['Mumbai', 'Delhi (coming soon)', 'Bengaluru (coming soon)', 'Pune (coming soon)']],
    ['Contract type', ['Full-time', 'Part-time', 'Freelance', 'Internship']],
    ['Referral', ['Referred only', 'Not referred']],
    ['Availability', ['Immediately', 'Within 30 days', 'Within 60 days']],
  ],
};

export const FILTER_SEARCH = {
  professions: ['Product Designer', 'UX Designer', 'UI Designer', 'UX Researcher', 'Graphic Designer', 'Motion Designer', 'Brand Designer', 'Illustrator', 'Art Director', 'Creative Director', 'Copywriter', 'Content Writer', 'Editor', 'Journalist', 'Video Editor', 'Photographer', 'Animator', '3D Artist', 'Interior Designer', 'Fashion Designer', 'Architect', 'Brand Strategist', 'Marketing Manager', 'Social Media Manager', 'Performance Marketer', 'SEO Specialist', 'PR Executive', 'Sales Executive', 'Business Development', 'Account Manager', 'Product Manager', 'Project Manager', 'Software Engineer', 'Frontend Developer', 'Backend Developer', 'Data Analyst', 'Data Scientist', 'Business Analyst', 'QA Engineer', 'DevOps Engineer', 'Accountant', 'Chartered Accountant', 'Financial Analyst', 'HR Executive', 'Recruiter', 'Operations Manager', 'Customer Support', 'Teacher', 'Event Manager', 'Legal Associate'],
  sectors: ['Advertising', 'Architecture', 'Consulting', 'E-commerce', 'Edtech', 'Education', 'Fashion', 'Fintech', 'Food and Beverage', 'Gaming', 'Government', 'Healthcare', 'Hospitality', 'Legal', 'Logistics', 'Manufacturing', 'Media', 'Non-profit', 'Real estate', 'Retail', 'Sports', 'Travel'],
  cities: ['Mumbai', 'Navi Mumbai', 'Thane', 'Delhi', 'Gurugram', 'Noida', 'Bengaluru', 'Pune', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Kochi', 'Chandigarh', 'Goa', 'Indore', 'Lucknow'],
};

/** Salary filter slider: ₹ lakh per year. */
export const SALARY = { lo: 0, hi: 60, step: 0.5, def: { candidate: { min: 8, max: 24, neg: false }, employer: { min: 10, max: 30, neg: false } } };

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

export const ROLES_SEED: RoleRow[] = [
  ['Product Designer', 'Full-time · Mumbai · Hybrid (3 days in office)', '₹12–16 LPA',
    "We are hiring a product designer to own end-to-end design for two client products: a retail banking app and a consumer health platform. You will work directly with the client's product managers and our two engineers, not through layers.\n\n• Turn briefs into flows, wireframes and high-fidelity screens in Figma\n• Run quick usability tests with 5 to 8 users every sprint and act on what you find\n• Build and maintain the design system for each client\n• Present your decisions to clients every second Thursday and take their feedback\n• Hand over clean files and sit with engineers through build\n• Mentor one junior designer\n\nHours: 10am to 6:30pm, Monday to Friday. Occasional evening calls with clients abroad. Probation: 3 months. Notice period: 30 to 60 days is fine. Benefits: health cover for you and family, 24 paid leave days, a learning budget of ₹30,000 a year.",
    '• 3 to 6 years of shipped product design work, with at least two products live\n• A portfolio of 2 to 3 case studies that show the problem, your process and the result\n• Strong Figma skills: components, variants, auto layout, prototyping\n• Comfort with research basics: interviews, usability tests, simple surveys\n• Clear written and spoken English. You explain choices in plain words\n• Good to have: fintech or health experience, basic knowledge of accessibility\n\nHiring steps: portfolio review, a 45-minute conversation, a paid 3-hour design exercise (₹3,000), a final chat with the founder. We answer every request within 48 hours.'],
  ['Design Intern', '6 months · Mumbai, in office', '₹25,000 / month',
    'A paid internship on live client work. You will join the design team for six months and be given real tasks from week two.\n\n• Prepare and clean Figma files, export assets and keep libraries tidy\n• Design smaller screens and components under a senior designer\n• Help run usability tests: recruit users, take notes, summarise findings\n• Make social and presentation graphics for the studio\n• Sit in on client calls and write the follow-up notes\n\nHours: 10am to 6pm, Monday to Friday, in office. A mentor is assigned on day one with a weekly 30-minute one-to-one. A certificate and a written reference are given at the end. The best interns are offered a full-time rôle. Stipend is paid on the 1st of every month.',
    '• Currently studying, or recently graduated, in design, architecture, fine arts or a related field\n• A portfolio with at least 3 pieces, from coursework or personal projects\n• Working knowledge of Figma. Basic Photoshop or Illustrator is a plus\n• Curiosity, a habit of asking questions, and the patience to redo work\n• Available for the full 6 months, starting within 30 days\n\nNo prior work experience needed. If your college requires a letter or form for internships, we will sign it.'],
  ['Motion Designer', 'Contract · Mumbai, remote (2 shoot days in studio per month)', '₹65,000–90,000 / month',
    'A 6-month renewable contract to animate brand and social work for product launches and campaigns. You will take a job from storyboard to final export and own the motion language for two brands.\n\n• Storyboard and animate 15 to 60 second videos for Instagram, YouTube and ads\n• Build reusable motion templates so the team can swap text and images\n• Sync animation to voice-over, music and sound effects\n• Export in the right formats for each platform and client\n• Deliver 6 to 8 videos a month, with two rounds of revisions each\n• Work with our editor and a freelance sound designer\n\nHours are flexible. You are measured on delivery dates, not on being online. Invoices are cleared within 15 days. A laptop and the Adobe licence are provided if you need them.',
    '• 3 or more years of professional motion work\n• Fluency in After Effects. Premiere Pro and Illustrator for supporting work\n• A reel under 90 seconds that shows pacing, timing and typography\n• An eye for brand, with the ability to follow a style guide closely\n• Good to have: Cinema 4D or Blender for simple 3D, basic sound editing\n• Reliable with deadlines and clear about what is possible in the time\n\nHiring steps: reel review, a 30-minute call, a paid 5-hour test (₹4,000) with a short storyboard to animate.'],
];

/** Signed-in user's demo identity until the profile API exists. */
export const ME = {
  candidate: { ini: 'IV', name: 'Ishaan Verma', line: 'Product Designer · Mumbai', menu: 'Job seeker', invite: 'ishaan-v' },
  employer: { ini: 'RK', name: 'Riya Kapoor', line: 'Founder · Studio Meraki', menu: 'Recruiter', invite: 'riya-k' },
};
