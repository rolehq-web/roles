/* Sample people, companies and copy shown inside the app until those screens get their own APIs
   (discover, requests, matches, chat, profiles). Same content as the design mockup. */

export interface Profile {
  id: string;
  ini: string;
  name: string;
  sub: string;
  fit: number;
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
}

export const COMPANIES: Profile[] = [
  { id: 'meraki', ini: 'SM', name: 'Studio Meraki', sub: 'Brand and digital agency · 24 people', fit: 79, color: 'var(--olive)', desc: 'Small studio with direct client contact for every designer on the team. Hiring for a product designer who can own work end to end.', stats: [['Pay', '₹12–16 LPA'], ['Location', 'Mumbai · Hybrid'], ['Contract', 'Full-time'], ['Status', 'Hiring now']], tags: ['Branding', 'Figma', 'Client work'], strengths: 'Small team, direct client contact', growth: 'Fast pace, light process', ref: 'Referred 5 people · 3 landed an interview', role: 'Product Designer' },
  { id: 'supari', ini: 'SS', name: 'Supari Studios', sub: 'Content studio · 40 people', fit: 66, color: 'var(--ink-600)', desc: 'Produces branded video and social content for direct-to-consumer and media clients.', stats: [['Pay', '₹65–90k/mo'], ['Location', 'Mumbai · Remote'], ['Contract', 'Contract'], ['Status', 'Hiring now']], tags: ['Video', 'Motion', 'Social'], strengths: 'Varied client mix', growth: 'Tight turnarounds', ref: '', role: 'Motion Designer' },
  { id: 'kaleido', ini: 'KF', name: 'Kaleido Films', sub: 'Film production · 18 people', fit: 72, color: 'var(--clay)', desc: 'Independent production house working on ad films and short documentaries across Mumbai and Pune.', stats: [['Pay', '₹9–13 LPA'], ['Location', 'Mumbai · On-site'], ['Contract', 'Full-time'], ['Status', 'Hiring now']], tags: ['Production', 'Edit', 'Graphics'], strengths: 'Creative freedom', growth: 'Long shoot days', ref: 'Referred 2 people · 1 landed an interview', role: 'Graphic Designer' },
  { id: 'northline', ini: 'NA', name: 'Northline Accounts', sub: 'Accounting firm · 32 people', fit: 58, color: 'var(--olive)', desc: 'Mid-sized firm serving growing businesses. Looking for a design-minded analyst to build client reports.', stats: [['Pay', '₹8–11 LPA'], ['Location', 'Mumbai · Hybrid'], ['Contract', 'Full-time'], ['Status', 'Hiring now']], tags: ['Reporting', 'Excel', 'Tally'], strengths: 'Stable, structured work', growth: 'Formal hierarchy', ref: '', role: 'Business Analyst' },
];

export const PEOPLE: Profile[] = [
  { id: 'aarav', ini: 'AS', dob: '12 Mar 1996', gender: 'Male', name: 'Aarav Shah', sub: 'Senior Product Designer · 6 yrs', fit: 82, color: 'var(--clay)', desc: 'Product designer across fintech and health. Ships fast without losing craft. Led the onboarding redesign that lifted activation by a fifth.', stats: [['Salary', '₹18–22 LPA'], ['Location', 'Mumbai · Hybrid'], ['Notice', '30 days'], ['Contract', 'Full-time']], tags: ['Figma', 'Product Design', 'Prototyping'], strengths: 'Ships fast, writes clearly', growth: 'New to managing teams', ref: 'Halcyon Advertising has referred Aarav Shah', refBy: 'Halcyon Advertising', refNote: 'One of the most dependable designers we have worked with.', role: 'Senior Product Designer' },
  { id: 'priya', ini: 'PN', dob: '3 Aug 1995', gender: 'Female', name: 'Priya Nair', sub: 'Brand Strategist · 6 yrs', fit: 88, color: 'var(--olive)', desc: 'Built the positioning for two direct-to-consumer brands that crossed one hundred crore.', stats: [['Salary', '₹22–30 LPA'], ['Location', 'Mumbai · Hybrid'], ['Notice', '60 days'], ['Contract', 'Full-time']], tags: ['Strategy', 'Copywriting', 'Research'], strengths: 'Sharp positioning', growth: 'New to enterprise clients', ref: 'Studio Meraki has referred Priya Nair', refBy: 'Studio Meraki', refNote: '', role: 'Brand Strategist' },
  { id: 'kabir', ini: 'KS', dob: '21 Jan 1998', gender: 'Prefer not to say', name: 'Kabir Shah', sub: 'Art Director · 5 yrs', fit: 71, color: 'var(--ink-600)', desc: 'Leads art direction across campaign and packaging work for two Mumbai studios.', stats: [['Salary', '₹16–22 LPA'], ['Location', 'Mumbai · Hybrid'], ['Notice', '30 days'], ['Contract', 'Full-time']], tags: ['Art Direction', 'Branding'], strengths: 'Strong visual systems', growth: 'Limited team leadership', ref: '', role: 'Art Director' },
  { id: 'rhea', ini: 'RD', dob: '18 May 1999', gender: 'Female', name: 'Rhea Desai', sub: 'Motion Designer · 4 yrs', fit: 74, color: 'var(--olive)', desc: 'Motion designer for brand films and social campaigns. Comfortable from storyboard to final render.', stats: [['Salary', '₹60–85k/mo'], ['Location', 'Mumbai · Remote'], ['Notice', '15 days'], ['Contract', 'Contract']], tags: ['After Effects', 'Motion', 'Storyboarding'], strengths: 'Clean timing, quick turnarounds', growth: 'Limited 3D experience', ref: '', role: 'Motion Designer' },
  { id: 'zoya', ini: 'ZK', dob: '2 Feb 2003', gender: 'Female', name: 'Zoya Khan', sub: 'Design Student · final year', fit: 69, color: 'var(--clay)', desc: 'Final year design student with three studio projects and a strong sketchbook habit.', stats: [['Stipend', '₹20–25k/mo'], ['Location', 'Mumbai · On-site'], ['Notice', 'Immediate'], ['Contract', 'Internship']], tags: ['Figma', 'Illustration'], strengths: 'Learns fast, takes feedback well', growth: 'No client experience yet', ref: '', role: 'Design Intern' },
  { id: 'ananya', ini: 'AI', dob: '9 Nov 1992', gender: 'Female', dis: 'Low vision', name: 'Ananya Iyer', sub: 'Content Lead · 7 yrs', fit: 64, color: 'var(--clay)', desc: 'Editorial lead who built a content engine from zero to two hundred thousand monthly readers.', stats: [['Salary', '₹28–36 LPA'], ['Location', 'Mumbai · Remote'], ['Notice', '90 days'], ['Contract', 'Full-time']], tags: ['Editorial', 'SEO'], strengths: 'Clear structure, steady output', growth: 'Light on video', ref: '', role: 'Content Lead' },
];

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
}

export const REQ_SEED: { candidate: ReceivedRequest[]; employer: ReceivedRequest[] } = {
  candidate: [
    { id: 'meraki', start: 14, d: 'Wants to talk about the Product Designer rôle. They liked your onboarding case study.', exp: 12 },
    { id: 'kaleido', start: 30, d: 'Reached out after seeing your verified work history.', exp: 5 },
  ],
  employer: [
    { id: 'aarav', job: 0, d: 'Applied for Product Designer. Verified work history and two referrals.', exp: 9 },
    { id: 'priya', job: 0, d: 'Built the positioning for two direct-to-consumer brands that crossed one hundred crore.', exp: 12 },
    { id: 'kabir', job: 0, d: 'Leads art direction across campaign and packaging work for two Mumbai studios.', exp: 5 },
    { id: 'rhea', job: 2, d: 'Applied for Motion Designer. Reel attached with three brand films.', exp: 11 },
    { id: 'zoya', job: 1, d: 'Applied for Design Intern. Portfolio of three studio projects attached.', exp: 14 },
  ],
};

export const SENT_SEED: { candidate: SentRequest[]; employer: SentRequest[] } = {
  candidate: [{ id: 'supari', st: 'Sent 2 days ago' }, { id: 'northline', st: 'Sent 6 days ago' }],
  employer: [{ id: 'ananya', st: 'Sent 3 days ago' }],
};

export const RESUMES_SEED = [
  { n: 'Product Design: Senior', m: '240 KB · Updated 12 Aug 2026', def: true, tags: ['Product Design', 'Figma'] },
  { n: 'Brand and Art Direction', m: '198 KB · Updated 3 Jul 2026', def: false, tags: ['Art Direction', 'Branding'] },
  { n: 'Freelance and Case Studies', m: '312 KB · Updated 28 Jun 2026', def: false, tags: ['Freelance', 'Prototyping'] },
];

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
