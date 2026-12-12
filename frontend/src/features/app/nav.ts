/* Side menu of the app, per role. Items starting with "m:" open a pop-up over a screen. */
import { ROUTES } from '@/constants/routes';
import type { IconName } from '@/components/ui/Icon';
import type { ModalKind } from '@/store/ui-store';
import type { Role } from '@/types/api';
import { FEATURES } from '@/constants/features';

export type NavItem = { label: string; icon: IconName; href?: string; modal?: ModalKind; over?: string };

const m = (modal: ModalKind, label: string, icon: IconName, over: string = ROUTES.discover): NavItem => ({ label, icon, modal, over });

export const NAV: Record<Role, Array<[string, NavItem[]]>> = {
  candidate: [
    ['The app', [
      { label: 'Discover', icon: 'discover', href: ROUTES.discover },
      { label: 'Jobs', icon: 'file', href: ROUTES.appJobs },
      { label: 'Requests', icon: 'swap', href: ROUTES.requests },
      { label: 'Matches', icon: 'pair', href: ROUTES.matches },
      { label: 'Chat', icon: 'chat', href: ROUTES.chat },
      ...(FEATURES.blogs ? [{ label: 'Blogs', icon: 'edit' as IconName, href: ROUTES.blogs }] : []),
      { label: 'Account', icon: 'user', href: ROUTES.account },
    ]],
    ...(FEATURES.screens ? ([
      ['Screens', [
        { label: 'Company profile', icon: 'grid', href: ROUTES.profile('meraki') },
        { label: 'Match reveal', icon: 'star', href: ROUTES.reveal },
        { label: 'Hire announcement', icon: 'check', href: ROUTES.hire },
        { label: 'Live counter', icon: 'grid', href: ROUTES.counter },
      ]],
      ['Pop-ups', [
        m('filters', 'Filters', 'filter'),
        m('rules', 'How Credits work', 'coin'),
        m('badge', 'Recruiter badge', 'star'),
        m('fit', 'Match breakdown', 'pair'),
        m('jd', 'Job description', 'file'),
        m('report', 'Report an account', 'flag'),
      ]],
    ] as Array<[string, NavItem[]]>) : []),
  ],
  employer: [
    ['The app', [
      { label: 'Post a job', icon: 'plus', href: ROUTES.postJob },
      { label: 'Discover', icon: 'discover', href: ROUTES.discover },
      { label: 'My jobs', icon: 'file', href: ROUTES.appJobs },
      { label: 'Requests', icon: 'swap', href: ROUTES.requests },
      { label: 'Matches', icon: 'pair', href: ROUTES.matches },
      { label: 'Chat', icon: 'chat', href: ROUTES.chat },
      ...(FEATURES.blogs ? [{ label: 'Blogs', icon: 'edit' as IconName, href: ROUTES.blogs }] : []),
      { label: 'Account', icon: 'user', href: ROUTES.account },
    ]],
    ...(FEATURES.screens ? ([
      ['Screens', [
        { label: 'Candidate profile', icon: 'grid', href: ROUTES.profile('aarav') },
        { label: 'Match reveal', icon: 'star', href: ROUTES.reveal },
        { label: 'Hire announcement', icon: 'check', href: ROUTES.hire },
        { label: 'Badge unlocked', icon: 'star', href: ROUTES.tier },
        { label: 'Live counter', icon: 'grid', href: ROUTES.counter },
      ]],
      ['Pop-ups', [
        m('filters', 'Filters', 'filter'),
        m('rules', 'How Credits work', 'coin'),
        m('fit', 'Match breakdown', 'pair'),
        m('notes', 'Private notes', 'note', ROUTES.matches),
        m('meeting', 'Schedule a meeting', 'cal', ROUTES.chat),
        m('report', 'Report an account', 'flag'),
      ]],
    ] as Array<[string, NavItem[]]>) : []),
  ],
};

/** Title in the top bar for each page. Pages missing here have no top bar (full-screen moments). */
export function pageTitle(path: string, role: Role): string | null {
  if (path.startsWith(ROUTES.profile(''))) return role === 'candidate' ? 'Company profile' : 'Candidate profile';
  const T: Record<string, string> = {
    [ROUTES.discover]: 'Discover',
    [ROUTES.appJobs]: 'Jobs',
    [ROUTES.postJob]: 'Post a job',
    [ROUTES.requests]: 'Requests',
    [ROUTES.matches]: 'Matches',
    [ROUTES.chat]: 'Chat',
    [ROUTES.blogs]: 'Blogs',
    [ROUTES.account]: 'Account',
    [ROUTES.edit]: 'Edit profile',
    [ROUTES.verification]: 'Verification',
    [ROUTES.resumes]: 'Resumes',
    [ROUTES.blocks]: 'Hide and block',
    [ROUTES.manage]: 'Manage account',
    [ROUTES.warnings]: 'Warnings and suspension',
    [ROUTES.invite]: 'Invite a friend',
    [ROUTES.help]: 'Help center',
  };
  return T[path] ?? null;
}
