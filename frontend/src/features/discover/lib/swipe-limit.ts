/* Founders in limited access get a number of swipes a day (counted in this browser until a swipe API exists). */
import { lsGet, lsSet } from '@/lib/storage';

const todayKey = () => {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
};

export function swipesToday(): number {
  const s = lsGet<{ d?: string; n?: number }>('role_sw', {});
  return s.d === todayKey() ? s.n || 0 : 0;
}

export function countSwipe() {
  lsSet('role_sw', { d: todayKey(), n: swipesToday() + 1 });
}
