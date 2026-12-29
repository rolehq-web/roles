'use client';
import { useEffect, type RefObject } from 'react';

const THRESHOLD = 110;

/**
 * Drag a card sideways. Past the threshold it calls onLeft / onRight; otherwise it springs back.
 * `coins` (optional) light up the reject / request buttons while dragging.
 */
export function useCardDrag(
  card: RefObject<HTMLElement | null>,
  { enabled, onLeft, onRight, springBackOnRight, coins }: { enabled: () => boolean; onLeft: () => void; onRight: () => void; springBackOnRight?: boolean; coins?: boolean },
) {
  useEffect(() => {
    let S: { c: HTMLElement; id: number; x: number; y: number; k: number; on: boolean; dx: number } | null = null;
    let swallow = false;

    const hot = (dx: number) => {
      if (!coins) return;
      document.querySelector('.coin.pass')?.classList.toggle('hot', dx < -THRESHOLD);
      document.querySelector('.coin.go')?.classList.toggle('hot', dx > THRESHOLD);
    };
    const release = (c: HTMLElement, back: boolean) => {
      c.classList.remove('dragging');
      c.style.transition = '';
      if (back) c.style.transform = '';
      hot(0);
    };

    const down = (e: PointerEvent) => {
      const c = card.current;
      if (!c || !enabled() || e.button > 0) return;
      const t = e.target as HTMLElement;
      if (!c.contains(t) || t.closest('input,textarea,select')) return;
      const k = c.getBoundingClientRect().width / c.offsetWidth || 1;
      S = { c, id: e.pointerId, x: e.clientX, y: e.clientY, k, on: false, dx: 0 };
    };
    const move = (e: PointerEvent) => {
      if (!S || e.pointerId !== S.id) return;
      const dx = (e.clientX - S.x) / S.k;
      const dy = (e.clientY - S.y) / S.k;
      if (!S.on) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          S = null;
          return;
        }
        S.on = true;
        S.c.classList.add('dragging');
        S.c.style.transition = 'none';
        try {
          S.c.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
      e.preventDefault();
      S.dx = dx;
      S.c.style.transform = `translateX(${dx}px) translateY(${dy * 0.15}px) rotate(${dx / 18}deg)`;
      hot(dx);
    };
    const up = (e: PointerEvent) => {
      if (!S || e.pointerId !== S.id) return;
      const s = S;
      S = null;
      if (!s.on) return;
      swallow = true;
      setTimeout(() => (swallow = false), 0);
      if (s.dx < -THRESHOLD) {
        release(s.c, false);
        onLeft();
      } else if (s.dx > THRESHOLD) {
        release(s.c, !!springBackOnRight);
        onRight();
      } else release(s.c, true);
    };
    const cancel = (e: PointerEvent) => {
      if (S && e.pointerId === S.id) {
        const s = S;
        S = null;
        if (s.on) release(s.c, true);
      }
    };
    // a drag must not also count as a click on the card
    const click = (e: MouseEvent) => {
      if (swallow) {
        e.stopPropagation();
        e.preventDefault();
        swallow = false;
      }
    };

    document.addEventListener('pointerdown', down);
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', cancel);
    document.addEventListener('click', click, true);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', cancel);
      document.removeEventListener('click', click, true);
    };
  }, [card, enabled, onLeft, onRight, springBackOnRight, coins]);
}

/** Arrow keys, a sideways scroll (one card per gesture) and a finger swipe on the table. */
export function useDeckGestures({ enabled, onArrow, onSlide }: { enabled: () => boolean; onArrow: (d: -1 | 1) => void; onSlide: (d: -1 | 1) => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!enabled() || e.altKey || e.metaKey || e.ctrlKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onArrow(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onArrow(1);
      }
    };

    let lock = false;
    let end: ReturnType<typeof setTimeout> | undefined;
    const wheel = (e: WheelEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest?.('.dfelt') || !enabled()) return;
      // up/down always scrolls the page; only a sideways scroll (touchpad, or Shift + wheel) changes the card.
      // (Changing cards on a plain wheel made the page impossible to scroll and the cards flicker while sliding in)
      const v = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!v) return;
      e.preventDefault();
      clearTimeout(end);
      end = setTimeout(() => (lock = false), 160);
      if (lock || Math.abs(v) < 8) return;
      lock = true;
      onSlide(v > 0 ? 1 : -1);
    };

    let touch: { x: number; y: number } | null = null;
    const tstart = (e: TouchEvent) => {
      const t = e.target as Element | null;
      if (!enabled() || !t?.closest?.('.dfelt') || t.closest('#sw,#msw,button,a,input')) return;
      touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const tend = (e: TouchEvent) => {
      if (!touch) return;
      const p = e.changedTouches[0];
      const dx = p.clientX - touch.x;
      const dy = p.clientY - touch.y;
      touch = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      onSlide(dx < 0 ? 1 : -1);
    };

    document.addEventListener('keydown', key);
    document.addEventListener('wheel', wheel, { passive: false });
    document.addEventListener('touchstart', tstart, { passive: true });
    document.addEventListener('touchend', tend, { passive: true });
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('wheel', wheel);
      document.removeEventListener('touchstart', tstart);
      document.removeEventListener('touchend', tend);
      clearTimeout(end);
    };
  }, [enabled, onArrow, onSlide]);
}

/** Scales the row of cards down so it fits inside the table. */
export function useFitDeck(deps: unknown[]) {
  useEffect(() => {
    const fit = () => {
      const r = document.querySelector<HTMLElement>('.drow');
      const f = document.querySelector<HTMLElement>('.dfelt');
      if (!r || !f) return;
      r.style.transform = '';
      f.style.paddingTop = '';
      let cs = getComputedStyle(f);
      // The notes above the card (.dtop) float over the table's top edge: keep the deck below them.
      const top = f.querySelector<HTMLElement>('.dtop');
      if (top && getComputedStyle(top).position === 'absolute' && top.offsetHeight > 0) {
        const below = top.offsetTop + top.offsetHeight + 12;
        if (below > parseFloat(cs.paddingTop)) {
          f.style.paddingTop = below + 'px';
          cs = getComputedStyle(f);
        }
      }
      const ah = f.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const aw = f.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const k = Math.min(1, ah / r.offsetHeight, aw / r.offsetWidth);
      r.style.transform = k < 1 ? `scale(${k})` : '';
    };
    fit();
    window.addEventListener('resize', fit);
    // a note that appears or goes away (a banner, the job picker) changes the room left for the deck
    const top = document.querySelector('.dfelt .dtop');
    const ro = top && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    if (ro && top) ro.observe(top);
    return () => {
      window.removeEventListener('resize', fit);
      ro?.disconnect();
    };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Replays a CSS animation class on an element. */
export function replayClass(el: Element | null | undefined, add: string, remove: string[] = []) {
  if (!el) return;
  el.classList.remove(add, ...remove);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(add);
}
