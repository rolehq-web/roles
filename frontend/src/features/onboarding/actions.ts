'use client';
/* Verification actions that call the backend. Every successful call returns the new status. */
import type { CandidateType, CompanyType, OnboardingStatus } from '@/types/api';
import { onboardingService } from '@/services/onboarding.service';
import { errMsg } from '@/services/api-client';
import { useSession } from '@/store/session-store';
import { openModal, toast } from '@/store/ui-store';
import { navigate } from '@/lib/navigation';
import { lsSet } from '@/lib/storage';
import { ROUTES } from '@/constants/routes';

/** Pick "full-time / freelancer / intern" or "registered company / founder", then open its steps. */
export async function pickType(kind: 'candidate', type: CandidateType, next: string): Promise<void>;
export async function pickType(kind: 'company', type: CompanyType, next: string): Promise<void>;
export async function pickType(kind: 'candidate' | 'company', type: string, next: string) {
  const j = kind === 'company' ? await onboardingService.companyType(type as CompanyType) : await onboardingService.candidateType(type as CandidateType);
  if (j.code !== 1 || !j.data) {
    toast(errMsg(j));
    return;
  }
  useSession.getState().setStatus(j.data);
  navigate(next);
}

/** Submit every step for review. Job seekers then build their profile; recruiters go into the app. */
export async function submitVerification(): Promise<void> {
  const j = await onboardingService.submit();
  if (j.code !== 1 || !j.data) {
    const ms = j.data?.missing_steps;
    toast(errMsg(j), ms && ms.length ? 'Missing: ' + ms.join(', ').replace(/_/g, ' ') : '');
    return;
  }
  useSession.getState().setStatus(j.data as OnboardingStatus);
  if (j.data.next_step === 'build_profile') {
    navigate(ROUTES.profileChoice);
    return;
  }
  lsSet('role_verify_pending', { at: Date.now(), role: useSession.getState().role });
  navigate(ROUTES.discover);
  openModal('verifypending');
}

/** Founder: start using the app with the limits of the stage reached. */
export async function enterApp(stage: number, limitText: string): Promise<void> {
  const j = await onboardingService.enterApp();
  if (j.code !== 1 || !j.data) {
    toast(errMsg(j));
    return;
  }
  useSession.getState().setStatus(j.data);
  toast('Welcome to rôle.', 'Stage ' + stage + ': ' + limitText + '.');
  navigate(ROUTES.discover);
}

/** Founder stage limits while in limited access (null = no limit). */
export function founderLimits(st: OnboardingStatus | null): { stage: number; swipes: number | null; jobs: number | null } | null {
  if (!st || st.next_step !== 'limited_access' || !st.founder) return null;
  const l = st.founder.limits || {};
  return { stage: st.founder.stage, swipes: (l.swipes_per_day as number | null) ?? null, jobs: (l.job_listings as number | null) ?? null };
}

export const FOUNDER_STAGE_LIMITS: Array<[number | null, number | null]> = [[5, 1], [10, 3], [20, 5], [null, null]];

export function limitText(i: number): string {
  const [sw, jb] = FOUNDER_STAGE_LIMITS[i];
  if (sw == null) return 'Unlimited swipes and job listings';
  return sw + ' swipes a day · ' + jb + ' job listing' + (jb === 1 ? '' : 's');
}
