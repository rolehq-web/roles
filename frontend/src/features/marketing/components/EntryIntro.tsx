'use client';
/* The landing page's opening animation (from the design mockup's "letter portal"): the rôle. logo in liquid glass on
   the dark page with a warm glow behind it; after a moment (or a click / tap / Enter) the view flies into the hole of
   the ô, and the landing page opens through it. Drawn with the logo's own shapes (logo-shapes.ts) in one SVG: only a
   transform and two short paths change per frame, so it stays smooth and sharp at any zoom.
   Plays once per browser session, never with "reduce motion". The gate script in app/layout.tsx hides it before
   the first paint when it won't play, so returning visitors never see it flash.
   Rendered by the marketing layout outside `.lp`: that wrapper plays a transform animation on page changes, and a
   transformed parent would pin this "fixed" overlay to the page instead of the screen. */
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { COUNTER, DOT, LETTERS } from '../logo-shapes';

export const INTRO_SEEN_KEY = 'role_intro_seen';

// The SVG's coordinates are the logo's own (0 0 1310 600), centred on the logo with room around it
const VB = { x: -180, y: -352, w: 1670, h: 1300 };
const MID = { x: VB.x + VB.w / 2, y: VB.y + VB.h / 2 };
// The hole of the ô: its centre and half sizes (COUNTER spans x 326.8–576, y 238.7–558.8)
const HOLE = { x: 451.4, y: 398.75, rx: 124.6, ry: 160 };
const HOLD_MS = 2200;
const ZOOM_MS = 2700;
const BG = '#161d27';
// a rectangle far bigger than any screen, in the SVG's coordinates
const FAR = `M${VB.x - 6000} ${VB.y - 6000}H${VB.x + VB.w + 6000}V${VB.y + VB.h + 6000}H${VB.x - 6000}Z`;

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The hole of the ô, scaled by s and centred on (cx, cy). */
function counterPath(s: number, cx: number, cy: number): string {
  let d = 'M';
  for (let i = 0; i < COUNTER.length; i += 2) {
    const x = cx + (COUNTER[i] - HOLE.x) * s;
    const y = cy + (COUNTER[i + 1] - HOLE.y) * s;
    d += (i ? ' ' : '') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  return d + 'Z';
}

/** The intro, on the home page only. */
export function EntryIntro() {
  return usePathname() === '/' ? <Intro /> : null;
}

function Intro() {
  const [on, setOn] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const bg = useRef<SVGPathElement>(null);
  const orb = useRef<SVGPathElement>(null);
  const shut = useRef<SVGGElement>(null);
  const shutBg = useRef<SVGPathElement>(null);
  const shutOrb = useRef<SVGPathElement>(null);
  const word = useRef<SVGGElement>(null);
  const flare = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let skip = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    try {
      skip = skip || !!sessionStorage.getItem(INTRO_SEEN_KEY);
    } catch {
      /* storage blocked: play it */
    }
    if (skip) {
      setOn(false);
      return;
    }

    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    const hero = document.querySelector<HTMLElement>('.lphero');
    let raf = 0;
    let t0 = 0;
    let state: 'hold' | 'zoom' | 'done' = 'hold';

    const done = () => {
      if (state === 'done') return;
      state = 'done';
      cancelAnimationFrame(raf);
      clearTimeout(auto);
      try {
        sessionStorage.setItem(INTRO_SEEN_KEY, '1');
      } catch {
        /* not kept: it plays again next time */
      }
      html.style.overflow = overflow;
      if (hero) hero.style.transform = '';
      setOn(false);
    };

    const frame = (ts: number) => {
      if (!t0) t0 = ts;
      const p = Math.min(1, (ts - t0) / ZOOM_MS);
      const e = ease(p);
      // How far the hole must grow to cover the whole screen (the SVG fits its box inside the screen)
      const k = Math.min(window.innerWidth / VB.w, window.innerHeight / VB.h);
      const hw = window.innerWidth / 2 / k;
      const hh = window.innerHeight / 2 / k;
      const smax = 1.08 * Math.hypot(hw / (HOLE.rx * 0.9), hh / (HOLE.ry * 0.9));
      const s = Math.exp(Math.log(smax) * e);
      // the hole drifts to the middle of the screen while it opens
      const us = Math.min(1, p / 0.9);
      const u = us * us * (3 - 2 * us);
      const cx = HOLE.x + (MID.x - HOLE.x) * u;
      const cy = HOLE.y + (MID.y - HOLE.y) * u;

      const hole = counterPath(s, cx, cy);
      const orbFade = String(Math.max(0, 1 - p / 0.5));
      bg.current?.setAttribute('d', FAR + hole);
      orb.current?.setAttribute('d', FAR + hole);
      orb.current?.setAttribute('opacity', orbFade);
      // the hole starts out as the same dark page as everything around it, then opens
      shutBg.current?.setAttribute('d', hole);
      shutOrb.current?.setAttribute('d', hole);
      shutOrb.current?.setAttribute('opacity', orbFade);
      shut.current?.setAttribute('opacity', String(1 - smooth(0.08, 0.34, p)));
      word.current?.setAttribute('transform', `translate(${cx} ${cy}) scale(${s}) translate(${-HOLE.x} ${-HOLE.y})`);
      if (flare.current) {
        flare.current.style.setProperty('--fx', window.innerWidth / 2 + (cx - MID.x) * k + 'px');
        flare.current.style.setProperty('--fy', window.innerHeight / 2 + (cy - MID.y) * k + 'px');
        flare.current.style.opacity = (Math.sin(Math.PI * smooth(0.22, 1, p)) * 0.5).toFixed(3);
      }
      // the landing page comes forward through the opening
      if (hero) hero.style.transform = `scale(${(0.86 + 0.14 * (1 - Math.pow(1 - p, 3))).toFixed(4)})`;
      if (p >= 1) done();
      else raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (state !== 'hold') return;
      state = 'zoom';
      clearTimeout(auto);
      // a script animation, so it wins over the hint's CSS fade-in (which holds its opacity at 1)
      hint.current?.animate([{ opacity: getComputedStyle(hint.current).opacity }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
      raf = requestAnimationFrame(frame);
    };
    const auto = window.setTimeout(start, HOLD_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return done();
      if (state === 'hold' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        start();
      }
    };
    const el = root.current;
    el?.addEventListener('pointerdown', start);
    window.addEventListener('keydown', onKey, true);
    return () => {
      el?.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', onKey, true);
      cancelAnimationFrame(raf);
      clearTimeout(auto);
      html.style.overflow = overflow;
      if (hero) hero.style.transform = '';
    };
  }, []);

  if (!on) return null;
  const hole = counterPath(1, HOLE.x, HOLE.y);
  return (
    <div className="eintro" ref={root} aria-hidden="true">
      <svg className="eintro-svg" viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="eiOrb" gradientUnits="userSpaceOnUse" cx={MID.x} cy={MID.y} r="560">
            <stop offset="0" stopColor="rgb(214,142,88)" stopOpacity=".52" />
            <stop offset=".34" stopColor="rgb(180,109,57)" stopOpacity=".24" />
            <stop offset=".62" stopColor="rgb(180,109,57)" stopOpacity=".08" />
            <stop offset="1" stopColor="rgb(180,109,57)" stopOpacity="0" />
          </radialGradient>
          {/* liquid glass: a see-through light body, light caught on the top edges, a soft shade at the foot */}
          <linearGradient id="eiGlass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgb(246,242,240)" stopOpacity=".52" />
            <stop offset=".55" stopColor="rgb(234,228,226)" stopOpacity=".36" />
            <stop offset="1" stopColor="rgb(228,220,216)" stopOpacity=".44" />
          </linearGradient>
          <linearGradient id="eiRim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".8" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".12" />
            <stop offset="1" stopColor="rgb(24,18,22)" stopOpacity=".42" />
          </linearGradient>
          <linearGradient id="eiGloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".2" />
            <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="eiDot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgb(240,170,112)" stopOpacity=".95" />
            <stop offset="1" stopColor="rgb(186,104,50)" stopOpacity=".92" />
          </linearGradient>
          {LETTERS.map((d, i) => (
            <path key={i} id={'eiL' + i} d={d} fillRule="evenodd" />
          ))}
          <clipPath id="eiClip">
            {LETTERS.map((_, i) => (
              <use key={i} href={'#eiL' + i} />
            ))}
            <circle cx={DOT.cx} cy={DOT.cy} r={DOT.r} />
          </clipPath>
        </defs>
        <path ref={bg} d={FAR + hole} fill={BG} fillRule="evenodd" />
        <path ref={orb} d={FAR + hole} fill="url(#eiOrb)" fillRule="evenodd" />
        <g ref={shut}>
          <path ref={shutBg} d={hole} fill={BG} />
          <path ref={shutOrb} d={hole} fill="url(#eiOrb)" />
        </g>
        <g ref={word}>
          {LETTERS.map((_, i) => (
            <use key={i} href={'#eiL' + i} fill="url(#eiGlass)" />
          ))}
          <circle cx={DOT.cx} cy={DOT.cy} r={DOT.r} fill="url(#eiDot)" />
          <g clipPath="url(#eiClip)">
            {LETTERS.map((_, i) => (
              <use key={i} href={'#eiL' + i} fill="none" stroke="url(#eiRim)" strokeWidth="14" />
            ))}
            <circle cx={DOT.cx} cy={DOT.cy} r={DOT.r} fill="none" stroke="url(#eiRim)" strokeWidth="10" />
            <rect x="0" y="0" width="1310" height="330" fill="url(#eiGloss)" />
          </g>
          {LETTERS.map((_, i) => (
            <use key={i} href={'#eiL' + i} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </svg>
      <div className="eintro-flare" ref={flare} />
      <div className="eintro-hint" ref={hint}>
        Enter through the ô
      </div>
    </div>
  );
}
