import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Icon } from './Icon';

type Tone = 'ok' | 'clay' | 'ink' | 'red' | '';

export function Badge({ tone = '', children, className, style }: { tone?: Tone; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <span className={cn('badge', tone, className)} style={style}>
      {children}
    </span>
  );
}

/** Green "✓ Verified" badge. */
export function VerifiedBadge({ label = 'Verified', size = 13, style }: { label?: string; size?: number; style?: CSSProperties }) {
  return (
    <Badge tone="ok" style={style}>
      <Icon name="check" size={size} />
      {label}
    </Badge>
  );
}
