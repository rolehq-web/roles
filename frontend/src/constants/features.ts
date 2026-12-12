/*
 * Parts of the mockup that have no backend yet. Off = hidden: no links or buttons, and their pages redirect.
 * PREVIEW = true keeps every one on (with the sidebar's Screens and Pop-ups) while the product is being shown.
 * Before the final deploy: set PREVIEW to false, so nothing shows made-up data or keeps it only in this browser.
 */
const PREVIEW = true;

export const FEATURES = {
  /** The sidebar's "Screens" and "Pop-ups" sections (mockup pages and pop-ups) */
  screens: PREVIEW,
  /** Invite a friend (Credits for friends who verify) */
  invite: PREVIEW,
  /** Recruiters' private notes on a match */
  notes: PREVIEW,
  /** Writing blogs inside the app */
  blogs: PREVIEW,
  /** "Subscribe" box in the site footer */
  newsletter: PREVIEW,
  /** Live support chat in the Help center */
  supportChat: PREVIEW,
  /** Account → Hide and block */
  hideAndBlock: PREVIEW,
  /** Hire announcement, live counter and the Credit badges (Active, Trusted…). The Verified badge stays */
  celebrations: PREVIEW,
} as const;

/**
 * SMS codes for phone numbers (sign-up and Account → Change phone). Off until an SMS provider with DLT registration is
 * set up: the number is typed without a code and saved unverified. Keep in step with PHONE_OTP in backend/config/constant.js
 */
export const PHONE_OTP = false;
