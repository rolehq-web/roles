import { api } from './api-client';
import { useSession } from '@/store/session-store';
import type { Match, MatchCard, MatchRequest, MyJob } from '@/types/api';

/** Discover → request → match. Job seekers swipe on jobs; recruiters on job seekers for one of their jobs. */
export const matchingService = {
  /** The deck, best fit first. Recruiters: for jobId (their newest job when missing). */
  deck: (jobId?: number | null) =>
    api<{ cards: MatchCard[]; job_id?: number | null; can_request: boolean }>('GET', '/matching/deck' + (jobId ? '?job_id=' + jobId : '')),
  /** pass = swiped left; request = swiped right (a match at once when they asked you already). */
  swipe: (body: { job_id: number; candidate_id?: number; action: 'pass' | 'request' }) =>
    api<{ passed?: boolean; request?: { id: number; expires_at: string; days_left: number }; match?: Match }>('POST', '/matching/swipe', body),
  requests: (box: 'received' | 'sent') => api<{ requests: MatchRequest[] }>('GET', '/matching/requests?box=' + box),
  accept: (id: number) => api<{ match: Match }>('POST', `/matching/requests/${id}/accept`),
  decline: (id: number) => api<{ declined: boolean }>('POST', `/matching/requests/${id}/decline`),
  matches: () => api<{ matches: Match[] }>('GET', '/matching/matches'),
  passes: () => api<{ passes: Array<{ id: number; card: MatchCard }> }>('GET', '/matching/passes'),
  undoPass: (id: number) => api('DELETE', `/matching/passes/${id}`),
  /** Recruiters: their open jobs with the requests waiting on each. */
  myJobs: () => api<{ jobs: MyJob[] }>('GET', '/jobs/mine'),
  /** Recruiters, after a match: the job seeker's default resume. A link (Cloudinary) or the file itself. */
  async matchResume(matchId: number): Promise<{ url: string } | { blob: Blob; name: string } | { error: string }> {
    const { token } = useSession.getState();
    try {
      const res = await fetch(`/api/v1/matching/matches/${matchId}/resume`, { headers: token ? { token } : {}, cache: 'no-store' });
      if ((res.headers.get('content-type') || '').includes('application/json')) {
        const j = (await res.json()) as { code: number; message: string; data?: { url?: string } };
        return j.code === 1 && j.data?.url ? { url: j.data.url } : { error: j.message || 'Could not open the resume.' };
      }
      const name = decodeURIComponent((res.headers.get('content-disposition') || '').split("''")[1] || 'resume');
      return { blob: await res.blob(), name };
    } catch {
      return { error: 'Could not reach the server.' };
    }
  },
};
