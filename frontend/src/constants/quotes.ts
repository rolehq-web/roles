/*
 * Short lines shown while something slow happens (documents uploading, a page loading its data).
 * Job seekers get career lines, recruiters hiring lines; `all` go to both. Only quotes whose author is certain are
 * credited (by); the rest are ours.
 */
export type Quote = { text: string; by?: string; for: 'candidate' | 'employer' | 'all' };

export const QUOTES: Quote[] = [
  // both
  { text: 'The only way to do great work is to love what you do.', by: 'Steve Jobs', for: 'all' },
  { text: 'Far and away the best prize that life offers is the chance to work hard at work worth doing.', by: 'Theodore Roosevelt', for: 'all' },
  { text: 'Trust is the fastest way to hire. That is why both sides are verified here.', for: 'all' },
  { text: 'Good work speaks. Verified work speaks louder.', for: 'all' },
  { text: 'Every great team started with one good conversation.', for: 'all' },

  // job seekers
  { text: 'The right rôle is looking for you too. Make it easy to find you.', for: 'candidate' },
  { text: 'Every “no” sharpens the next “yes”.', for: 'candidate' },
  { text: 'Your skills got you here. Your story gets you hired.', for: 'candidate' },
  { text: 'Show the work, not just the title.', for: 'candidate' },
  { text: 'A clear profile opens more doors than a long one.', for: 'candidate' },
  { text: 'An interview is a conversation. Ask the questions you really want answered.', for: 'candidate' },
  { text: 'Small steps every day add up to a big career move.', for: 'candidate' },
  { text: 'You are not asking for a favour. You are offering what a team needs.', for: 'candidate' },
  { text: 'Confidence is preparation that shows.', for: 'candidate' },

  // recruiters
  { text: 'Great teams are not found. They are built, one good hire at a time.', for: 'employer' },
  { text: 'Hire for attitude, train for skill.', for: 'employer' },
  { text: 'A quick reply is the first sign of a great workplace.', for: 'employer' },
  { text: 'Every candidate remembers how they were treated, hired or not.', for: 'employer' },
  { text: 'A clear job description attracts clear-thinking people.', for: 'employer' },
  { text: 'Culture is what people do when nobody is checking.', for: 'employer' },
  { text: 'The best interview feels like the first day of working together.', for: 'employer' },
  { text: 'Hire people who make the team better, not just bigger.', for: 'employer' },
  { text: 'Potential is easy to miss on paper. Look at what people have built.', for: 'employer' },
];

/** Every quote for this user: their role's lines and the shared ones (all of them before login). */
export function quotesFor(role: 'candidate' | 'employer' | null | undefined): Quote[] {
  return QUOTES.filter((q) => q.for === 'all' || !role || q.for === role);
}
