'use client';
import { useEffect, useRef } from 'react';
import { launchConfetti } from '@/lib/confetti';
import { prefersReducedMotion } from '@/lib/utils';

/** Full-screen confetti canvas; plays once when shown (and again when `replayKey` changes). */
export function Confetti({ amount, replayKey }: { amount: number; replayKey?: unknown }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!cv.current || prefersReducedMotion()) return;
    let alive = true;
    const stop = launchConfetti(cv.current, amount, () => alive);
    return () => {
      alive = false;
      stop();
    };
  }, [amount, replayKey]);
  return <canvas ref={cv} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 30 }} />;
}
