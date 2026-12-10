/* Every icon of the app. The SVG bodies are fixed strings written here, never user input. */
import type { CSSProperties } from 'react';

const PATHS = {
  search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
  /** Settings: three sliders. */
  sliders: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  redo: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>',
  pin: '<path d="M9 4h6l-1 5 3 3H7l3-3zM12 12v8"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 014.8.9c0 1.7-2.4 2.1-2.4 3.7M12 17.2v.1"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  folder: '<path d="M3.5 8A2.5 2.5 0 016 5.5h3.6l2 2.5H18A2.5 2.5 0 0120.5 10.5v6A2.5 2.5 0 0118 19H6a2.5 2.5 0 01-2.5-2.5z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>',
  edit: '<path d="M5 19l1-4L16.5 4.5a2 2 0 013 3L9 18z"/><path d="M14.5 6.5l3 3"/>',
  note: '<path d="M6.5 4.5h8l3.5 3.5v11.5h-11.5z"/><path d="M14.5 4.5V8.5H18M9.5 12.5h5M9.5 16h3.5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  send: '<path d="M5 12l14-7-5 14-3-6z"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  clip: '<path d="M17 10.5l-6.2 6.2a3 3 0 01-4.2-4.2l7-7a2 2 0 012.9 2.9l-6.8 6.8a1 1 0 01-1.5-1.4l6-6"/>',
  discover: '<rect x="5" y="4" width="14" height="16" rx="3"/><path d="M9 9h6M9 13h4"/>',
  swap: '<path d="M5 8h13l-3-3M19 16H6l3 3"/>',
  pair: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
  chat: '<path d="M5 6.5A2.5 2.5 0 017.5 4h9A2.5 2.5 0 0119 6.5v6a2.5 2.5 0 01-2.5 2.5H11l-4 4v-4h-.5A2.5 2.5 0 015 12.5z"/>',
  image: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M5 17l4.5-4.5 3.5 3.5 2.5-2.5L20 17"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  shield: '<path d="M12 3.5l7 2.5v5.5c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  video: '<rect x="3.5" y="6.5" width="12" height="11" rx="2.5"/><path d="M15.5 10.5l5-3v9l-5-3"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  file: '<path d="M7 3.5h7l4 4V20a.5.5 0 01-.5.5h-10A.5.5 0 017 20z"/><path d="M14 3.5v4h4"/>',
  swapuser: '<path d="M4 9h12l-3-3M20 15H8l3 3"/>',
  replay: '<path d="M5 12a7 7 0 107-7H8M8 2.5L5 5l3 2.5"/>',
  eyeoff: '<path d="M4 4l16 16M9.5 6.4A9 9 0 0112 6c4.5 0 7.5 4 8.5 6a14 14 0 01-2.7 3.4M6.4 8.3A14 14 0 003.5 12c1 2 4 6 8.5 6 1.2 0 2.3-.3 3.3-.7"/>',
  flag: '<path d="M6 20V4M6 5h11l-2 4 2 4H6"/>',
  star: '<path d="M12 4l2.4 5 5.4.7-4 3.7 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.7 5.4-.7z"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  hideSide: '<path d="M15 6l-6 6 6 6"/>',
} as const;

export type IconName = keyof typeof PATHS | 'coin';

interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  style?: CSSProperties;
  className?: string;
}

export function Icon({ name, size = 20, strokeWidth = 1.8, style, className }: IconProps) {
  if (name === 'coin') return <CoinIcon size={size} />;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
      className={className}
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  );
}

/** The copper Credit coin. */
export function CoinIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="12" fill="#B46D39" />
      <circle cx="12" cy="12" r="10.4" fill="none" stroke="#F7F1E8" strokeOpacity=".6" strokeWidth="2.3" strokeDasharray="3.1 1.8" />
      <circle cx="12" cy="12" r="6.9" fill="none" stroke="#F7F1E8" strokeOpacity=".5" strokeWidth=".7" />
    </svg>
  );
}

/* Smaller one-off glyphs used on the jobs and landing pages. */
const GLYPHS = {
  bookmark: { vb: 16, sw: 2, d: '<path d="M6 3h12v18l-6-4-6 4z"/>' },
  location: { vb: 14, sw: 2, d: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>' },
  laptop: { vb: 14, sw: 2, d: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>' },
  cap: { vb: 15, sw: 2, d: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>' },
  mail: { vb: 16, sw: 1.8, d: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>' },
  instagram: { vb: 18, sw: 1.8, d: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>' },
  no: { vb: 16, sw: 2.6, d: '<path d="M6 6l12 12M18 6L6 18"/>' },
  yes: { vb: 16, sw: 2.6, d: '<path d="M5 12l5 5 9-10"/>' },
  sort: { vb: 16, sw: 2, d: '<path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/>' },
  arrowUpRight: { vb: 16, sw: 2, d: '<path d="M7 17L17 7M9 7h8v8"/>' },
  // job categories
  catWhite: { vb: 24, sw: 1.7, d: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>' },
  catBlue: { vb: 24, sw: 1.7, d: '<path d="M4 17h16M6 17v-3a6 6 0 0 1 12 0v3"/><path d="M12 8V5M10 5h4"/><rect x="3" y="17" width="18" height="3" rx="1"/>' },
  catMsme: { vb: 24, sw: 1.7, d: '<path d="M4 10h16l-1.5-5h-13z"/><path d="M5 10v9h14v-9M9 19v-5h6v5"/>' },
  catDiv: { vb: 24, sw: 1.7, d: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>' },
  catAll: { vb: 24, sw: 1.7, d: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>' },
} as const;

export type GlyphName = keyof typeof GLYPHS;

export function Glyph({ name, size, className, style }: { name: GlyphName; size?: number; className?: string; style?: CSSProperties }) {
  const g = GLYPHS[name];
  const s = size ?? g.vb;
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={g.sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
      dangerouslySetInnerHTML={{ __html: g.d }}
    />
  );
}

/** LinkedIn logo (filled). */
export function LinkedInIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75V21h-4z" />
    </svg>
  );
}
