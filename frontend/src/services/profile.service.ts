import { api, upload } from './api-client';
import { useSession } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import type { NextStep, Profile, ProfileCardFields, ProfileState } from '@/types/api';

export interface SaveProfileBody extends ProfileCardFields {
  full_name: string;
  strengths: string;
  growth_areas: string;
  disability?: string | null;
  /** The job seeker's pick; left out = keep the saved value. */
  gender?: Profile['gender'];
}

export interface ProfileFile {
  id: number;
  name: string;
  type: string;
  size: number;
}

export const profileService = {
  /** A file for the card: proof for an entry, or a case study / project (PDF, JPG, PNG, Word, 10 MB). */
  uploadFile: (purpose: 'proof' | 'project', file: File, onProgress?: (percent: number) => void) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', purpose);
    return upload<{ file: ProfileFile }>('/profile/files', fd, onProgress);
  },
  /** Opens a card file in a new tab (a Cloudinary link, or the file from our server). */
  async openFile(id: number) {
    const tab = window.open('', '_blank');
    const { token } = useSession.getState();
    try {
      const res = await fetch(`/api/v1/profile/files/${id}`, { headers: token ? { token } : {} });
      if ((res.headers.get('content-type') || '').includes('application/json')) {
        const j = (await res.json()) as { code: number; message: string; data?: { url?: string } };
        if (j.code === 1 && j.data?.url) {
          if (tab) tab.location.href = j.data.url;
        } else {
          tab?.close();
          toast(j.message || 'Could not open the file.');
        }
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      if (tab) tab.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      tab?.close();
      toast('Could not reach the server.');
    }
  },
  /** The card and the state of its background build (poll while build.status is "building"). */
  me: () => api<ProfileState>('GET', '/profile/me'),
  /** Starts the background build from the resume (Submit already starts it). Answers at once. */
  autoBuild: () => api<ProfileState>('POST', '/profile/auto-build'),
  /** Save + publish. The first save takes the job seeker into the app (next_step: active). */
  save: (body: SaveProfileBody) =>
    api<{ profile: Profile; is_steps: 0 | 1; next_step: NextStep; current_step: string | null }>('PUT', '/profile', body),
};
