'use client';
import { cn } from '@/lib/utils';

/**
 * How far an upload is: a bar with the percent while the file goes up, then "checking and saving" while the
 * server works on it (100% = the file arrived, not that it was accepted).
 *
 *   <UploadProgress percent={pct} />
 */
export function UploadProgress({ percent, saving = 'Uploaded. Checking and saving it securely…', className }: { percent: number; saving?: string; className?: string }) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  const arrived = p >= 100;
  return (
    <div className={cn('upb', arrived && 'upb-done', className)}>
      <div className="upb-row">
        <span>{arrived ? saving : 'Uploading…'}</span>
        <b>{p}%</b>
      </div>
      <div className="upb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label="Upload progress">
        <i style={{ width: p + '%' }} />
      </div>
    </div>
  );
}
