/* Input checks for sign-up and the verification steps. Each returns an error message, or '' when fine. */

export const FREE_MAIL = ['gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.in', 'yahoo.co.in', 'ymail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'rediffmail.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com', 'aol.com', 'zoho.com'];

/** The email as the server saves it: lower-case, with spaces and invisible characters (often pasted in) removed. */
export const normEmail = (e: string) => (e || '').replace(/[\s\u00A0\u200B-\u200D\u2060\uFEFF]/g, '').toLowerCase();

export function emailError(e: string, work = false): string {
  e = normEmail(e);
  if (!e) return 'Enter an email address.';
  if (!/^[a-z0-9._%+-]+@([a-z0-9-]+\.)+[a-z]{2,}$/.test(e) || /\.\./.test(e)) return 'That email address is not valid. Use the form name@example.com.';
  if (work && FREE_MAIL.indexOf(e.split('@')[1]) >= 0) return 'Use an email on your company domain. Free mail addresses cannot verify a company.';
  return '';
}

export function nameError(n: string, what: string): string {
  n = (n || '').trim();
  if (n.length < 2) return 'Enter ' + what + '.';
  if (!/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(n)) return 'Use letters only for ' + what + '. No digits or symbols.';
  return '';
}

/* Verhoeff checksum: the last digit of an Aadhaar number checks the others. */
const VD = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6], [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1], [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4], [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]];
const VP = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], [5, 8, 0, 3, 7, 9, 6, 1, 4, 2], [8, 9, 1, 6, 0, 4, 3, 5, 2, 7], [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1], [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]];
function verhoeff(n: string): boolean {
  let c = 0;
  const a = n.split('').reverse();
  for (let i = 0; i < a.length; i++) c = VD[c][VP[i % 8][+a[i]]];
  return c === 0;
}

/** Checked in the browser only: the Aadhaar number is never sent to or stored by the server. */
export function aadhaarError(a: string): string {
  const d = (a || '').replace(/\s/g, '');
  if (!d) return 'Enter your 12 digit Aadhaar number.';
  if (!/^\d+$/.test(d)) return 'The Aadhaar number has digits only.';
  if (d.length !== 12) return 'The Aadhaar number has 12 digits. You entered ' + d.length + '.';
  if (/^[01]/.test(d)) return 'An Aadhaar number never starts with 0 or 1.';
  if (/^(\d)\1{11}$/.test(d) || !verhoeff(d)) return 'That Aadhaar number is not valid. Check each digit.';
  return '';
}

/** "1234 5678 9012" while typing. */
export const formatAadhaar = (v: string) => v.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1 ');

export function fileError(files: FileList | File[] | null | undefined, exts: string[], maxMB: number, max: number): string {
  const f = files ? Array.from(files) : [];
  if (!f.length) return 'Choose a file to upload.';
  if (f.length > max) return 'Upload at most ' + max + ' file' + (max > 1 ? 's' : '') + ' at a time.';
  for (const file of f) {
    const n = file.name;
    const x = n.split('.').pop()!.toLowerCase();
    if (n.indexOf('.') < 0 || exts.indexOf(x) < 0) return n + ' is not an accepted file type. Use ' + exts.join(', ').toUpperCase() + '.';
    if (file.size === 0) return n + ' is empty.';
    if (file.size > maxMB * 1048576) return n + ' is larger than ' + maxMB + ' MB.';
  }
  return '';
}
