// Kaydedilmiş yolculuğu yeniden oynatır.
import type { Fix } from '../core/tracker.ts';
import type { Source } from './types.ts';

export function createReplaySource(fixes: Fix[], speed: () => number, clock: () => number = () => Date.now() / 1000): Source {
  let real = clock(), t = fixes.length ? fixes[0].t : 0, i = 0, emit: ((f: Fix) => void) | null = null;
  return {
    now: () => t,
    start(onFix) { emit = onFix; real = clock(); },
    poll() {
      const c = clock();
      t += Math.min(5, c - real) * speed(); real = c;
      while (i < fixes.length && fixes[i].t <= t) emit?.(fixes[i++]);
    },
    stop() { emit = null; },
  };
}
