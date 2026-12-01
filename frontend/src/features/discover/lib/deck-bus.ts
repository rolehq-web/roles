/* Lets a pop-up ("Send this request?") swipe the Discover card that opened it. */
type Decide = (dir: 'left' | 'right', confirmed?: boolean) => void;
let current: Decide | null = null;

export function registerDecide(fn: Decide | null) {
  current = fn;
}
export function decideFromOutside(dir: 'left' | 'right', confirmed?: boolean) {
  current?.(dir, confirmed);
}
