'use client';
import type { CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icon';

/**
 * Round "<" back button. Goes to the previous page; when the page was opened directly (no earlier page in this tab),
 * goes to `fallback` instead.
 */
export function BackButton({ fallback, style }: { fallback: string; style?: CSSProperties }) {
  const router = useRouter();
  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push(fallback);
  };
  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Back"
      title="Back"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 40,
        borderRadius: '50%',
        border: '1px solid currentColor',
        background: 'transparent',
        color: 'inherit',
        opacity: 0.8,
        cursor: 'pointer',
        ...style,
      }}
    >
      <Icon name="back" size={20} />
    </button>
  );
}
