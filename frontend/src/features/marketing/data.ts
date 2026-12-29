/* Copy for the public website. */
import type { IconName } from '@/components/ui/Icon';

/** EDIT HERE: your real contact details. The footer shows "Get in touch" only once the address is filled in. */
export const CONTACT = {
  address: '',
  instagram: 'https://www.instagram.com/joinrole/',
  linkedin: 'https://www.linkedin.com/company/r%C3%B4le/',
};

export interface BlogPost {
  slug: string;
  title: string;
  tag: string;
  date: string;
  minutes: number;
  excerpt: string;
  body: string[];
  image: string;
}

const img = (id: string, w: number, ratio: number) => `https://images.unsplash.com/${id}?w=${w}&h=${Math.round(w / ratio)}&q=70&auto=format&fit=crop&crop=faces,edges`;

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'looking-for-a-new-job-while-you-have-one',
    title: 'Looking for a new job while you still have one',
    tag: 'Job seekers',
    date: '24 Nov 2026',
    minutes: 4,
    excerpt: 'Most people look for their next rôle while still in their current one. Here is how to do it calmly, and how rôle. helps you stay discreet.',
    body: [
      'Most good moves happen while you are still employed. You can take your time, compare offers properly and leave on good terms, without the pressure of an empty month.',
      'Start by being clear about why you want to move: the work, the pay, the team or the place. It helps you say no to rôles that fix the wrong thing.',
      'Keep it discreet. On rôle. you can hide your profile from specific companies, such as your current employer, and your name and contact details are shared only after a match.',
      'If you need a break from looking, switch on Ghost mode. You are hidden from every deck until you switch it off, and nothing you have built is lost.',
    ],
    image: 'photo-1565688534245-05d6b5be184a',
  },
  {
    slug: 'writing-a-profile-that-gets-you-noticed',
    title: 'Writing a profile that gets you noticed',
    tag: 'Job seekers',
    date: '18 Nov 2026',
    minutes: 5,
    excerpt: 'Recruiters skim. A clear headline, real numbers and honest strengths do more than a long list of buzzwords.',
    body: [
      'Recruiters look at many profiles a day, so the first two lines matter most. Say what you do and for whom, in plain words: "Product designer across fintech and health" beats "Passionate creative problem solver".',
      'Use numbers where you can. "Led an onboarding redesign that lifted activation by a fifth" tells a recruiter far more than "improved onboarding".',
      'Be honest about where you want to grow. A growth area shows self-awareness, and on rôle. it helps the match score find rôles that fit you.',
      'Finally, keep your salary, location and notice period up to date. They are the first things a recruiter checks.',
    ],
    image: 'photo-1586281380349-632531db7ed4',
  },
  {
    slug: 'why-we-verify-both-sides',
    title: 'Why we verify both sides',
    tag: 'Inside rôle.',
    date: '10 Nov 2026',
    minutes: 3,
    excerpt: 'Most hiring apps check only one side. Here is why rôle. checks job seekers and recruiters alike, and what that means for you.',
    body: [
      "Trust on a hiring app breaks when either side can pretend. A fake recruiter wastes a candidate's time or worse; a fake profile wastes a recruiter's.",
      'That is why every account on rôle. confirms its identity with Aadhaar through DigiLocker, and then proves its education, work or company.',
      'Verification takes 2 to 5 business days, and a person reviews it. Founders without a registered company can start after the first of four stages, with limits that grow as they verify more.',
      'The result is a smaller, cleaner network where every connection starts with trust.',
    ],
    image: 'photo-1521791136064-7986c2920216',
  },
];

export const blogCardImage = (p: BlogPost) => img(p.image, 800, 2);
export const blogCoverImage = (p: BlogPost) => img(p.image, 1400, 2.6);

export const FAQ: Array<[string, string]> = [
  ['Is rôle. free for job seekers?', 'Yes. Job seekers get free Credits every week to send requests. Credits reset every Monday.'],
  ['How long does verification take?', 'Most checks finish in 2 to 5 business days. A person reviews your details.'],
  ['I am a founder without a registered company. Can I join?', 'Yes. Founders verify in four stages and can start using rôle. after the first stage, with limits that grow at each stage.'],
  ['Can I buy Credits?', 'No. Credits cannot be bought. Recruiters earn them by replying on time and recording outcomes.'],
  ['Who can see my profile?', 'Only verified users. You can hide your profile from specific companies, or switch on Ghost mode to hide from every deck.'],
  ['Are internships paid?', 'Yes. Every internship on rôle. must pay a stipend. Unpaid internships are not allowed.'],
  ['What happens if I report an account?', 'The account is frozen for 24 hours while our team reviews the report.'],
];

/** Shown for illustration only (not affiliated). [name, industry, brand colour, domain for the favicon] */
export const TOP_EMPLOYERS: Array<[string, string, string, string]> = [
  ['Tata Consultancy Services', 'IT services', '#1a5fb4', 'tcs.com'],
  ['Infosys', 'IT services', '#007cc3', 'infosys.com'],
  ['Reliance Industries', 'Conglomerate', '#0b3d91', 'ril.com'],
  ['HDFC Bank', 'Banking', '#004c8f', 'hdfcbank.com'],
  ['ICICI Bank', 'Banking', '#b02a30', 'icicibank.com'],
  ['Wipro', 'IT services', '#3d2a7a', 'wipro.com'],
  ['Larsen & Toubro', 'Engineering', '#1f4e9c', 'larsentoubro.com'],
  ['Mahindra', 'Automotive', '#c8102e', 'mahindra.com'],
  ['Zomato', 'Food delivery', '#cb202d', 'zomato.com'],
  ['Flipkart', 'E-commerce', '#2874f0', 'flipkart.com'],
  ['Swiggy', 'Food delivery', '#fc8019', 'swiggy.com'],
  ['HCLTech', 'IT services', '#0f5fdc', 'hcltech.com'],
];

/** "How we are different" table: [icon, topic, other platforms, rôle.] */
export const DIFFERENCES: Array<[IconName, string, string, string]> = [
  ['shield', 'Who can join', 'Anyone, with any email', 'Every job seeker and recruiter is verified first'],
  ['flag', 'Fake jobs and fake profiles', 'Common, hard to spot', 'Blocked at sign-up, reported accounts frozen in 24 hours'],
  ['chat', 'Recruiter replies', 'Applications vanish with no answer', 'Recruiters lose Credits for slow or no replies'],
  ['coin', 'Fees for job seekers', 'Paid boosts and hidden charges', 'Free. Recruiters can never charge a candidate'],
  ['pair', 'How you connect', 'Mass applying to hundreds of jobs', 'Both sides agree before a chat opens'],
  ['star', 'When you get hired', 'Nothing happens', 'A ready-made hire announcement to share'],
];
