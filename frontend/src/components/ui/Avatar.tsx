import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface AvatarProps {
  ini?: ReactNode;
  color?: string;
  size?: 's' | 'l';
  round?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Coloured square (or round) with initials. */
export function Avatar({ ini, color, size, round, className, style }: AvatarProps) {
  return (
    <div className={cn('avatar', round && 'round', size, className)} style={{ background: color, ...style }}>
      {ini}
    </div>
  );
}
