// Sahte tren: gerçek trenin yapacağı gibi yavaşlar, geç kalkar, tünelde GPS'i kaybeder.
import { inTunnel, metresPerDegree, pointAt, type Route, type Stop } from '../core/geo.ts';
import type { Profile } from '../core/speedProfile.ts';
import type { Fix } from '../core/tracker.ts';
import type { Source } from './types.ts';

/** Tohumlu rastgele sayı; aynı tohum hep aynı yolculuğu verir. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Gerçek konumu bilen tren. step her saniyede bir çağrılır. */
export function createTrain(r: Route, stops: Stop[], profile: Profile, seed = 1, startAt = 0) {
  const rnd = random(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd());
  let next = Math.max(0, stops.findIndex(x => x.s >= startAt - 1)), k = 0.98, slow = 0, wait = 0;
  let s = startAt, v = 0;
  if (Math.abs(stops[next].s - s) < 1) wait = 20;
  return {
    get s() { return s; }, get v() { return v; }, get done() { return next === stops.length - 1 && s >= stops[next].s - 1; },
    step(): void {
      if (this.done) { v = 0; return; }
      if (wait > 0) { wait--; v = 0; if (wait <= 0) next++; return; }
      k += (0.98 - k) * 0.002 + gauss() * 0.0015;              // makinistin temposu yavaşça gezinir
      if (slow > 0) slow--; else if (rnd() < 1 / 3600) slow = 60 + rnd() * 120; // saatte bir, plansız yavaşlama
      const want = Math.max(0.3, Math.min(1.06, k) * (slow > 0 ? 0.5 : 1));
      const to = Math.min(stops[next].s, profile.posAt(profile.timeAt(s) + want));
      v += Math.max(-0.9, Math.min(0.6, to - s - v));          // ani hız değişimi olmaz
      s = Math.min(stops[next].s, s + Math.max(0.3, v));
      if (s >= stops[next].s - 0.5) { v = 0; wait = Math.round(stops[next].dwell * (0.8 + rnd() * 0.7)); }
    },
    /** GPS ölçümü; tünelde null. */
    measure(t: number): Fix | null {
      if (inTunnel(r, s)) return null;
      const [lon, lat] = pointAt(r, s), [kx, ky] = metresPerDegree(lat);
      return { t, lon: lon + (gauss() * 7) / kx, lat: lat + (gauss() * 7) / ky, v: Math.max(0, v + (v > 0 ? gauss() * 0.3 : 0)), acc: 10 };
    },
  };
}

export type Train = ReturnType<typeof createTrain>;

/** Kaynağı, zamanı `speed` kat hızlı akan bir yolculuk olarak sunar. */
export function createSimulatedSource(train: Train, speed: () => number, clock: () => number = () => Date.now() / 1000): Source {
  let real = clock(), sim = real, done = real, emit: ((f: Fix) => void) | null = null;
  const advance = () => { const c = clock(); sim += Math.min(5, c - real) * speed(); real = c; };
  return {
    now: () => sim,
    start(onFix) { emit = onFix; real = clock(); },
    poll() {
      advance();
      while (done + 1 <= sim) {
        done++; train.step();
        const f = train.measure(done);
        if (f && emit) emit(f);
      }
    },
    stop() { emit = null; },
  };
}
