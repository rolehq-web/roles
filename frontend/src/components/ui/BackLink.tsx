import Link from 'next/link';
import { Icon } from './Icon';

/** "← Back" link at the top of the verification screens. */
export function BackLink({ href, label = 'Back' }: { href: string; label?: string }) {
  return (
    <Link href={href} className="link" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--on-ink-2)', marginBottom: 22 }}>
      <Icon name="arrowLeft" size={20} />
      {label}
    </Link>
  );
}
