// Yolculuğu yürütür: kaynak → takip → tahmin. Ekrana saniyede 2 kez özet, haritaya her karede konum verir.
import type { SkPath } from '@shopify/react-native-skia';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { estimate, type Eta } from './core/eta';
import { inTunnel, pointAt } from './core/geo';
import { buildProfile } from './core/speedProfile';
import { createTracker, type Mode } from './core/tracker';
import { LINES } from './data';
import { openService, reverseService, SERVICES, type OpenService } from './data/seferler';
import { TRAINS } from './data/trenler';
import type { TrainShape, TripLayer } from './map/MapView';
import { slicePath, tunnelPath } from './map/scene';
import { toWorld } from './map/world';
import { createGpsSource } from './sources/gps';
import { createSimulatedSource, createTrain } from './sources/simulated';

export type TripConfig = { service: string; back: boolean; train: string; stops: string[]; source: 'gps' | 'sahte'; seed: number };
export type Snapshot = {
  now: number; mode: Mode; s: number; v: number; next: number; atStop: boolean; tunnel: boolean; etas: Eta[];
  /** Son GPS ölçümünden bu yana geçen süre (sn) */ silent: number;
};
export type Ahead = { text: string } | null;

export const serviceOf = (id: string, back: boolean) => { const s = SERVICES.find(x => x.id === id)!; return back ? reverseService(s) : s; };

export function useTrip(config: TripConfig | null, speed: number, onReverse: () => void) {
  const train = useSharedValue<TrainShape | null>(null), done = useSharedValue<SkPath | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null), [error, setError] = useState<string | null>(null);
  const rate = useRef(speed); rate.current = speed;
  const flip = useRef(onReverse); flip.current = onReverse;

  const trip = useMemo(() => {
    if (!config) return null;
    const o: OpenService = openService(LINES, serviceOf(config.service, config.back), config.stops);
    const model = TRAINS[config.train];
    return { ...o, model, profile: buildProfile(o.route, o.stops, model, o.restrictions) };
  }, [config]);
  const layer = useMemo<TripLayer | null>(() => trip && { all: slicePath(trip.route, 0, trip.route.len), tunnels: tunnelPath(trip.route), stops: trip.stops.map(s => s.id) }, [trip]);

  useEffect(() => {
    setSnap(null); setError(null); train.value = null; done.value = null;
    if (!trip || !config) return;
    const { route, stops, profile, model } = trip, tracker = createTracker(route, stops, profile);
    const source = config.source === 'gps' ? createGpsSource() : createSimulatedSource(createTrain(route, stops, profile, config.seed, stops[0].s), () => rate.current);
    let raf = 0, shown: number | null = null, lastSnap = 0, lastDone = -1e9, alive = true;
    source.start(f => tracker.fix(f), m => { if (alive) setError(m); });

    const frame = () => {
      raf = requestAnimationFrame(frame);
      source.poll();
      const now = source.now(), st = tracker.tick(now), real = Date.now();
      if (st.s !== null) {
        // Düzeltmeler ekranda sıçrama değil kısa bir kayma olarak görünür
        shown = shown === null || Math.abs(st.s - shown) > 3000 ? st.s : shown + (st.s - shown) * 0.12;
        const [x, y] = toWorld(...pointAt(route, shown)), cars: number[] = [], len = model.boy / model.vagon;
        for (let i = 0; i < model.vagon; i++) {
          const a = shown - i * len - 1.5, b = shown - (i + 1) * len + 1.5;
          if (b < 0) break;
          cars.push(...toWorld(...pointAt(route, a)), ...toWorld(...pointAt(route, b)));
        }
        train.value = { x, y, cars, blur: st.mode === 'tahmini' ? slicePath(route, Math.max(0, shown - st.sigma), Math.min(route.len, shown + st.sigma)) : null };
        if (Math.abs(shown - lastDone) > 40 && shown > 1) { lastDone = shown; done.value = slicePath(route, 0, shown); }
      }
      if (real - lastSnap > 500) {
        lastSnap = real;
        const s = st.s ?? 0;
        setSnap({
          now, mode: st.mode, s, v: st.v, next: st.next, tunnel: st.s !== null && inTunnel(route, s), silent: now - st.fixT,
          atStop: st.s !== null && st.v < 1 && Math.abs(stops[st.next].s - s) < 150, etas: estimate(st, stops, profile),
        });
        if (st.reverse) flip.current();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { alive = false; cancelAnimationFrame(raf); source.stop(); };
  }, [trip, config, train, done]);

  /** Önümüzdeki yavaşlama nedeni. */
  const ahead = useCallback((s: number): Ahead => {
    if (!trip) return null;
    const km = (m: number) => (m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
    const q = trip.restrictions.find(r => s >= r.from && s <= r.to);
    if (q) return { text: `Geçici kısıt: ${q.kmh} km/sa, ${km(q.to - s)} km sürer` };
    const cur = trip.route.limits.find(l => s >= l[0] && s < l[1]), next = trip.route.limits.find(l => l[0] > s && l[0] - s < 15000 && cur && l[2] < cur[2] - 25);
    const t = trip.route.tunnels.find(x => s >= x[0] && s <= x[1]);
    if (t) return { text: `Tüneldesin, çıkışa ${km(t[1] - s)} km` };
    if (next) return { text: `${km(next[0] - s)} km sonra hız ${next[2]} km/sa’ye iniyor` };
    const u = trip.route.tunnels.find(x => x[0] > s && x[0] - s < 10000);
    if (u) return { text: `${km(u[0] - s)} km sonra tünel, ${km(u[1] - u[0])} km` };
    return cur ? { text: `Bu kesimde sınır ${cur[2]} km/sa` } : null;
  }, [trip]);

  return { trip, layer, train, done, snap, error, ahead };
}
