'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';

/** One question that opens to show its answer. */
export function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={open ? 'lpfaq open' : 'lpfaq'}>
      <button aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {q}
        <Icon name="chev" size={16} />
      </button>
      <p>{a}</p>
    </div>
  );
}
