'use client';
import type { CSSProperties, ReactNode } from 'react';
import { toast } from '@/store/ui-store';

/** A button that only shows a message (for links that are not built yet, like the Terms). */
export function ToastButton({ msg, note, className = 'link', style, children }: { msg: string; note?: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <button type="button" className={className} style={style} onClick={() => toast(msg, note)}>
      {children}
    </button>
  );
}
