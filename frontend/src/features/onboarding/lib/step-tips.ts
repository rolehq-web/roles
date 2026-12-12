import type { StepKey } from './flow';

/*
 * Tips shown while a verification step uploads (VerifyStepModal): what the team checks in the review, so fewer
 * documents are sent back. Keep them true to what the review really looks at (backend scripts/reviewVerification.js).
 */
const COMPANY = [
  'Best first document: the Certificate of Incorporation from MCA. The CIN (or LLPIN) and the company name must be readable.',
  'We check your CIN on the MCA register, so a clear copy makes the review faster.',
  'Pvt Ltd or LLP: add a second proof, such as the GST certificate, Udyam registration or the company PAN.',
  'The company name on the certificate should match the name on your job posts.',
  'A PDF downloaded from MCA or GST works better than a photo of a printout.',
];

const IDENTITY = [
  'Only the front of the card is needed. Your Aadhaar number is never saved.',
  'Type your name exactly as it is printed on the card.',
  'Good light, no glare, and all four corners inside the photo.',
];

export const STEP_TIPS: Partial<Record<StepKey, string[]>> = {
  inst: [
    'Your name and the institution’s name must both be visible.',
    'A bonafide letter should be on letterhead, with a date and a signature or stamp.',
    'Photo of an ID card? Lay it flat in good light, with all four corners in the frame.',
  ],
  co1: COMPANY,
  fl2: COMPANY,
  w1: [
    'An employment letter with the company stamp, or 3 recent payslips, works best.',
    'Your name and the company name must be visible. You may hide the salary.',
    'Worked at several places? Add one document for each job (up to 6).',
  ],
  w3: [
    'Put your latest resume first. A PDF exported from Word or Google Docs builds your card best.',
    'Scanned resumes can’t be read automatically, so you would fill your card by hand.',
    'Add certificates for the degrees and courses on your resume.',
  ],
  i3: [
    'Export your resume as a PDF from Word or Google Docs: we read it to build your card.',
    'Scanned resumes can’t be read automatically, so you would fill your card by hand.',
  ],
  f2: [
    'Show finished work: screenshots, a PDF case study or a published piece saved as PDF.',
    'Remove anything a client asked you to keep private.',
  ],
  f1: ['Pick a client who will reply soon: they get one email with a Yes / No answer.'],
  fl3: ['Use the domain of your company website, e.g. yourcompany.com. Free mail (gmail.com…) is not accepted.'],
  fl4: ['The code goes to a mailbox on your verified domain, so use your work address.'],
};

/** The tips of a step (identity steps share one list); empty when it has none. */
export function tipsFor(k: StepKey, identity: boolean): string[] {
  return identity ? IDENTITY : STEP_TIPS[k] || [];
}
