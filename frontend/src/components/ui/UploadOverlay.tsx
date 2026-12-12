'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

/** Ring size (px) and stroke: the circle's length is what the percent fills. */
const R = 26;
const STROKE = 4;
const LEN = 2 * Math.PI * R;

/**
 * A full-screen pop-up while a file uploads: everything behind is blurred. The quote is the centre of the card;
 * the progress (a small ring with the percent, what is happening, the file names) sits in a strip at the top and
 * the tips at the bottom. It can't be closed: Escape is held back so the dialog under it isn't closed mid-upload.
 *
 *   {busy && <UploadOverlay title="Uploading your document" percent={pct} files={names} quote={<LoadingQuote variant="hero" />}>
 *     <StepTips … />
 *   </UploadOverlay>}
 *
 * percent: null = working, no number yet (a check before the upload); 0–99 = going up; 100 = arrived, the server
 * is checking and saving it.
 */
export function UploadOverlay({
  title,
  percent,
  files = [],
  status,
  saving = 'Uploaded. Checking and saving it securely…',
  quote,
  children,
}: {
  title: string;
  percent: number | null;
  files?: string[];
  status?: string;
  saving?: string;
  quote?: ReactNode;
  children?: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // hold back Escape (the dialog underneath closes on it) while this is up
  useEffect(() => {
    const stop = (e: KeyboardEvent) => {
      if (e.key === 'Escape') e.stopPropagation();
    };
    window.addEventListener('keydown', stop, true);
    return () => window.removeEventListener('keydown', stop, true);
  }, []);

  if (!mounted) return null;

  const p = percent == null ? null : Math.max(0, Math.min(100, Math.round(percent)));
  const arrived = p != null && p >= 100;
  const line = status || (p == null ? 'Getting it ready…' : arrived ? saving : 'Uploading…');

  return createPortal(
    <div className="upo" role="alertdialog" aria-modal="true" aria-labelledby="upoT" aria-describedby="upoS">
      <div className="upo-card">
        <div className="upo-head">
          <div className={cn('upo-ring', p == null && 'spin', arrived && 'done')}>
            <svg viewBox={`0 0 ${2 * (R + STROKE)} ${2 * (R + STROKE)}`} aria-hidden="true">
              <circle className="bg" cx={R + STROKE} cy={R + STROKE} r={R} strokeWidth={STROKE} />
              <circle
                className="fg"
                cx={R + STROKE}
                cy={R + STROKE}
                r={R}
                strokeWidth={STROKE}
                strokeDasharray={LEN}
                strokeDashoffset={p == null ? LEN * 0.75 : LEN * (1 - p / 100)}
              />
            </svg>
            <b>{p == null ? '' : p + '%'}</b>
          </div>
          <div className="upo-what">
            <h2 id="upoT">{title}</h2>
            <p id="upoS" aria-live="polite">
              {line}
            </p>
          </div>
          {files.length > 0 && (
            <ul className="upo-files">
              {files.map((f, i) => (
                <li key={i} title={f}>
                  {f}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="upo-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p ?? undefined} aria-label="Upload progress">
          <i className={cn(p == null && 'ind')} style={p == null ? undefined : { width: p + '%' }} />
        </div>

        <div className="upo-main">{quote}</div>

        <div className="upo-foot">
          {children}
          <p className="upo-keep">Please keep this page open until it finishes.</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
