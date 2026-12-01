import type { Role } from '@/types/api';

/** ?as=recruiter|employer → employer, ?as=candidate|seeker → candidate, otherwise null. */
export function roleFromParam(v: string | string[] | undefined): Role | null {
  const s = Array.isArray(v) ? v[0] : v;
  if (s === 'recruiter' || s === 'employer') return 'employer';
  if (s === 'candidate' || s === 'seeker') return 'candidate';
  return null;
}
