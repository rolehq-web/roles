'use client';
import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { countryFor, flag, searchCountries, type Country } from '@/constants/countries';

/**
 * Country code box with suggestions: typing "91" (or "+91", or "ind") lists the matching countries with their
 * flag, name and code. Arrow keys + Enter or a click picks one. Only codes from the list can be picked
 * (the same list the backend accepts).
 */
export function CountryCodePicker({ value, onChange, disabled }: { value: Country; onChange: (c: Country) => void; disabled?: boolean }) {
  const [text, setText] = useState<string | null>(null); // null = not typing: the box shows the picked country
  const [hi, setHi] = useState(0);
  const listId = useId();
  const open = text !== null;
  const hits = useMemo(() => (text === null ? [] : searchCountries(text)), [text]);

  const pick = (c: Country) => {
    onChange(c);
    setText(null);
  };

  // Leaving the box: a typed code that exists is taken ("44" → +44), anything else keeps the old country
  const leave = () => {
    const digits = (text || '').replace(/\D/g, '');
    const exact = /^\+?\d+$/.test((text || '').trim()) ? countryFor('+' + digits) : undefined;
    if (exact) pick(exact);
    else setText(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHi((h) => Math.min(h + 1, hits.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHi((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (hits[hi]) pick(hits[hi]);
    } else if (e.key === 'Escape') {
      setText(null);
    }
  };

  return (
    <div style={{ position: 'relative', flex: '0 0 auto' }}>
      <input
        className="phcc"
        style={{ width: 108 }}
        role="combobox"
        aria-label="Country code"
        aria-expanded={open && hits.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && hits[hi] ? `${listId}-${hits[hi].iso}` : undefined}
        autoComplete="off"
        inputMode="tel"
        disabled={disabled}
        placeholder={`${flag(value.iso)} ${value.dial}`}
        value={text ?? `${flag(value.iso)} ${value.dial}`}
        onFocus={() => {
          setText('');
          setHi(0);
        }}
        onChange={(e) => {
          setText(e.target.value.slice(0, 30));
          setHi(0);
        }}
        onKeyDown={onKeyDown}
        onBlur={leave}
      />
      {open && hits.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          style={{
            position: 'absolute',
            zIndex: 30,
            top: 52,
            left: 0,
            width: 280,
            maxHeight: 280,
            overflowY: 'auto',
            margin: 0,
            padding: 6,
            listStyle: 'none',
            background: '#fff',
            color: 'var(--text)',
            borderRadius: 12,
            border: '1px solid var(--line)',
            boxShadow: '0 12px 32px rgba(0,0,0,.25)',
          }}
        >
          {hits.map((c, i) => (
            <li
              key={c.iso}
              id={`${listId}-${c.iso}`}
              role="option"
              aria-selected={i === hi}
              // mousedown (not click) so the choice is made before the box loses focus
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c);
              }}
              onMouseEnter={() => setHi(i)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 10px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 14,
                background: i === hi ? 'var(--clay-tint)' : 'transparent',
              }}
            >
              <span aria-hidden style={{ fontSize: 18, width: 24, textAlign: 'center' }}>
                {flag(c.iso)}
              </span>
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
              <span style={{ fontWeight: 600, color: 'var(--text-2)' }}>{c.dial}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
