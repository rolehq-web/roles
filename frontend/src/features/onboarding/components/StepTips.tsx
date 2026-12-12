'use client';
import { useEffect, useState } from 'react';

/** How long each tip stays (ms). */
const EVERY = 5000;

/** One tip at a time from a step's list, moving on every few seconds (VerifyStepModal, while it uploads). */
export function StepTips({ tips }: { tips: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (tips.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % tips.length), EVERY);
    return () => clearInterval(t);
  }, [tips.length]);
  if (!tips.length) return null;
  return (
    <div className="stip" aria-live="polite">
      <b>Tip</b>
      <span key={i}>{tips[i % tips.length]}</span>
    </div>
  );
}
