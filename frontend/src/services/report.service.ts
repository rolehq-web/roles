import { api } from './api-client';

export type ReportReason = 'fee' | 'fake' | 'abuse' | 'other';

/** "Report this account": a job (→ its recruiter), a job seeker, or nothing (from the Help center). */
export const reportService = {
  send: (body: { job_id?: number; candidate_id?: number; reason: ReportReason; note?: string }) => api<{ report_id: number }>('POST', '/reports', body),
};
