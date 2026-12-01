/* Small shared helpers. */

/** Joins class names, skipping falsy values. */
export function cn(...parts: Array<string | false | null | undefined | 0>): string {
  return parts.filter(Boolean).join(' ');
}

/** "1 Credit", "2 Credits" */
export function plural(n: number, word: string, many?: string): string {
  return `${n} ${n === 1 ? word : many || word + 's'}`;
}

/** Two-letter initials from a name. */
export function initials(name: string): string {
  return name
    .replace(/&/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

/** "just now", "5 min ago", "3h ago", "2d ago" */
export function fmtAgo(t: number): string {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + ' min ago';
  if (m < 1440) return Math.round(m / 60) + 'h ago';
  return Math.round(m / 1440) + 'd ago';
}

export function fmtNum(n: number): string {
  return Number(n).toLocaleString('en-IN');
}

/** File size for display: 512 B, 24 KB, 1.4 MB */
export function fmtSize(n: number): string {
  if (n < 1024) return n + ' B';
  if (n < 1048576) return Math.round(n / 1024) + ' KB';
  return (n / 1048576).toFixed(1) + ' MB';
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
