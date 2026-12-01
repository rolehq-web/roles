import { api } from './api-client';
import type { NextStep, Profile, ProfileCardFields, ProfileState } from '@/types/api';

export interface SaveProfileBody extends ProfileCardFields {
  full_name: string;
  strengths: string;
  growth_areas: string;
  disability?: string | null;
}

export const profileService = {
  /** The card and the state of its background build (poll while build.status is "building"). */
  me: () => api<ProfileState>('GET', '/profile/me'),
  /** Starts the background build from the resume (Submit already starts it). Answers at once. */
  autoBuild: () => api<ProfileState>('POST', '/profile/auto-build'),
  /** Save + publish. The first save takes the job seeker into the app (next_step: active). */
  save: (body: SaveProfileBody) =>
    api<{ profile: Profile; is_steps: 0 | 1; next_step: NextStep; current_step: string | null }>('PUT', '/profile', body),
};
