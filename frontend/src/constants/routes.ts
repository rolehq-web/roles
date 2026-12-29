/* Every page of the app in one place. Use these instead of typing paths. */
export const ROUTES = {
  // public site
  home: '/',
  jobs: '/jobs',
  jobSeekers: '/job-seekers',
  recruiters: '/recruiters',
  howItWorks: '/how-it-works',
  faq: '/faq',
  blog: '/blog',
  blogPost: (slug: string) => `/blog/${slug}`,

  // auth
  login: '/login',
  signup: '/signup',
  forgotPassword: '/forgot-password',

  // verification (onboarding)
  institution: '/onboarding/institution',
  candidateType: '/onboarding/candidate-type',
  fullTime: '/onboarding/full-time',
  freelancer: '/onboarding/freelancer',
  intern: '/onboarding/intern',
  companyType: '/onboarding/company-type',
  registeredCompany: '/onboarding/registered-company',
  founder: '/onboarding/founder',
  /** where DigiLocker sends the user back (backend constant.IDENTITY.RETURN_PATH) */
  identityReturn: '/onboarding/identity',
  profileChoice: '/onboarding/profile',
  profileAuto: '/onboarding/profile/auto',
  profileManual: '/onboarding/profile/manual',

  // the app
  discover: '/dashboard',
  appJobs: '/dashboard/jobs',
  postJob: '/dashboard/jobs/new',
  requests: '/dashboard/requests',
  matches: '/dashboard/matches',
  chat: '/dashboard/chat',
  blogs: '/dashboard/blogs',
  account: '/dashboard/account',
  edit: '/dashboard/account/edit',
  verification: '/dashboard/account/verification',
  resumes: '/dashboard/account/resumes',
  blocks: '/dashboard/account/hidden',
  manage: '/dashboard/account/manage',
  warnings: '/dashboard/account/warnings',
  invite: '/dashboard/invite',
  help: '/dashboard/help',
  profile: (id: string) => `/dashboard/profile/${id}`,
  reveal: '/dashboard/reveal',
  hire: '/dashboard/hire',
  tier: '/dashboard/tier',
  counter: '/dashboard/counter',
} as const;


/** Cookie that tells the proxy a session exists (the token itself stays in localStorage). */
export const SESSION_COOKIE = 'role_auth';
