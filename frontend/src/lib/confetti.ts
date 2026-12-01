/* Paper and sparkle confetti on a full-screen canvas (hire announcement, badge unlocked).
   `alive()` stops the animation as soon as the page is left. `amount` scales the number of pieces. */

type Kind = 'ribbon' | 'spiral' | 'dot' | 'strip' | 'sq' | 'star' | 'spark';
interface Piece {
  t: Kind; x: number; y: number; vx: number; vy: number; w: number; h: number; dr: number; g: number; tw: boolean; sw: boolean;
  c: string; r: number; vr: number; fp: number; fs: number; ph: number; l: number; max: number;
}

const COLORS = ['#C4CAD3', '#E4E8EE', '#E4E8EE', '#D68E58', '#B46D39', '#F3E6DA'];
const TWINKLE = ['#F3E6DA', '#FFFFFF', '#D68E58'];

export function launchConfetti(cv: HTMLCanvasElement, amount: number, alive: () => boolean): () => void {
  const cx = cv.getContext('2d');
  if (!cx) return () => {};
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = innerWidth;
  const H = innerHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const R = Math.random;
  let parts: Piece[] = [];
  let raf = 0;
  let stopped = false;

  const card = document.querySelector('.share');
  const r = card ? card.getBoundingClientRect() : { left: W / 2, width: 0, top: H * 0.55, height: 0 };
  const ox = r.left + r.width / 2;
  const oy = Math.min(H * 0.62, r.top + r.height * 0.55);

  const pickBurst = (): Kind => {
    const k = R();
    return k < 0.4 ? 'star' : k < 0.75 ? 'sq' : 'strip';
  };
  const pickRain = (): Kind => (R() < 0.55 ? 'spark' : 'dot');

  function make(x: number, y: number, vx: number, vy: number, t: Kind) {
    let w: number, h: number;
    const long = t === 'ribbon' || t === 'spiral';
    const tw = t === 'spark' || t === 'dot';
    if (t === 'dot') w = h = 3 + R() * 3;
    else if (t === 'strip') { w = 3 + R() * 2; h = 14 + R() * 10; }
    else if (t === 'star') w = h = 12 + R() * 11;
    else if (t === 'spark') w = h = 11 + R() * 12;
    else { w = 6 + R() * 6; h = 6 + R() * 8; }
    parts.push({
      t, x, y, vx, vy, w, h, dr: long ? 0.975 : tw ? 0.96 : 0.985, g: long ? 0.16 : tw ? 0.07 : 0.32, tw, sw: tw,
      c: tw ? TWINKLE[(R() * 3) | 0] : COLORS[(R() * COLORS.length) | 0],
      r: R() * 6.283, vr: (R() - 0.5) * 0.3, fp: R() * 6.283, fs: 0.08 + R() * 0.14, ph: R() * 6.283, l: 0,
      max: tw ? (t === 'dot' || t === 'spark' ? 420 : 900) : 190 + R() * 90,
    });
  }
  function burst(n: number, x: number, y: number, spread: number, lo: number, hi: number) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (R() - 0.5) * spread;
      const v = lo + R() * (hi - lo);
      make(x + (R() - 0.5) * 60, y + (R() - 0.5) * 30, Math.cos(a) * v, Math.sin(a) * v, pickBurst());
    }
  }
  function rain(n: number) {
    for (let i = 0; i < n; i++) make(R() * W, -20 - R() * H * 0.3, (R() - 0.5) * 1.4, 1.2 + R() * 1.8, pickRain());
  }
  function star(Ro: number, ri: number) {
    cx!.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const q = i % 2 ? ri : Ro;
      if (i) cx!.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      else cx!.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    cx!.closePath();
    cx!.fill();
  }
  function spark(Ro: number) {
    cx!.beginPath();
    cx!.moveTo(0, -Ro);
    cx!.quadraticCurveTo(0, 0, Ro, 0);
    cx!.quadraticCurveTo(0, 0, 0, Ro);
    cx!.quadraticCurveTo(0, 0, -Ro, 0);
    cx!.quadraticCurveTo(0, 0, 0, -Ro);
    cx!.fill();
  }

  function tick() {
    if (!cx) return;
    cx.clearRect(0, 0, W, H);
    parts = parts.filter((p) => p.l < p.max && p.y < H + 90);
    for (const p of parts) {
      p.l++;
      p.vx *= p.dr;
      p.vy = p.vy * p.dr + p.g;
      p.x += p.vx + Math.sin(p.l * 0.05 + p.fp) * (p.sw ? 1.1 : 0.5);
      p.y += p.vy;
      p.r += p.vr;
      p.fp += p.fs;
      p.ph += 0.22;
      let al = p.l > p.max * 0.7 ? 1 - (p.l - p.max * 0.7) / (p.max * 0.3) : 1;
      const f = Math.cos(p.fp);
      if (p.tw) al *= 0.55 + 0.45 * Math.sin(p.l * 0.28 + p.ph);
      cx.save();
      cx.globalAlpha = Math.max(0, al);
      cx.translate(p.x, p.y);
      cx.rotate(p.r);
      cx.fillStyle = p.c;
      if (p.t === 'star') star(p.w / 2, p.w * 0.22);
      else if (p.t === 'spark') spark(p.w / 2);
      else {
        const hh = p.t === 'dot' ? p.w / 2 : p.h / 2;
        cx.scale(1, Math.abs(f) < 0.12 ? 0.12 : f);
        if (p.t === 'dot') {
          cx.beginPath();
          cx.arc(0, 0, p.w / 2, 0, 6.283);
          cx.fill();
        } else cx.fillRect(-p.w / 2, -hh, p.w, p.h);
        if (!p.tw) {
          // a moving highlight makes the paper look like it turns in the light
          const pos = 0.5 + f * 0.3;
          const g = cx.createLinearGradient(0, -hh, 0, hh);
          g.addColorStop(0, 'rgba(20,26,34,.55)');
          g.addColorStop(Math.max(0.05, pos - 0.22), 'rgba(20,26,34,0)');
          g.addColorStop(pos, 'rgba(255,255,255,.95)');
          g.addColorStop(Math.min(0.95, pos + 0.22), 'rgba(20,26,34,0)');
          g.addColorStop(1, 'rgba(20,26,34,.5)');
          cx.fillStyle = g;
          cx.fillRect(-p.w / 2, -hh, p.w, p.h);
        }
      }
      cx.restore();
    }
    if (parts.length && alive() && !stopped) raf = requestAnimationFrame(tick);
    else cx.clearRect(0, 0, W, H);
  }

  const t1 = setTimeout(() => {
    if (!alive() || stopped) return;
    rain(Math.round(140 * amount));
    burst(Math.round(150 * amount), ox, oy, 2.9, 9, 20);
    raf = requestAnimationFrame(tick);
    setTimeout(() => {
      if (!alive() || stopped) return;
      burst(Math.round(70 * amount), ox - r.width * 0.38, oy + 30, 1.8, 8, 15);
      burst(Math.round(70 * amount), ox + r.width * 0.38, oy + 30, 1.8, 8, 15);
    }, 420);
  }, 400);

  return () => {
    stopped = true;
    clearTimeout(t1);
    cancelAnimationFrame(raf);
  };
}
