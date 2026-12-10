/*
 * Parts of the mockup that have no backend yet. Off = hidden: no links or buttons, and their pages redirect.
 * Turn one on only when its API exists, so nothing shows made-up data or keeps it only in this browser.
 */
export const FEATURES = {
  /** Invite a friend (Credits for friends who verify) */
  invite: false,
  /** Recruiters' private notes on a match */
  notes: false,
  /** Writing blogs inside the app */
  blogs: false,
  /** "Subscribe" box in the site footer */
  newsletter: false,
  /** Live support chat in the Help center */
  supportChat: false,
  /** Account → Hide and block */
  hideAndBlock: false,
  /** Hire announcement, live counter and the Credit badges (Active, Trusted…). The Verified badge stays */
  celebrations: false,
} as const;
