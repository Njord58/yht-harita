// Sefer seçmeden kendi konumunu görme.
import { useEffect, useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { LINES } from './data';
import { whereAmI } from './data/seferler';
import type { MePoint } from './map/MapView';
import { toWorld } from './map/world';
import { createGpsSource } from './sources/gps';

export type Here = { x: number; y: number; kmh: number | null; place: ReturnType<typeof whereAmI> };

export function useHere(on: boolean) {
  const me = useSharedValue<MePoint | null>(null), [here, setHere] = useState<Here | null>(null), [error, setError] = useState<string | null>(null);
  useEffect(() => {
    me.value = null; setHere(null); setError(null);
    if (!on) return;
    let alive = true, trail: { t: number; lon: number; lat: number }[] = [], last = -1e9, place: Here['place'] = null;
    const source = createGpsSource(false);
    source.start(f => {
      if (!alive) return;
      const [x, y] = toWorld(f.lon, f.lat), acc = f.acc ?? 30, p = { t: f.t, lon: f.lon, lat: f.lat };
      me.value = { x, y, r: acc / Math.cos((f.lat * Math.PI) / 180) };
      if (acc <= 100 && f.t - (trail[trail.length - 1]?.t ?? 0) >= 10) trail = [...trail.slice(-60), p];
      if (acc <= 250 && f.t - last >= 3) { last = f.t; place = whereAmI(LINES, [...trail, p]); }
      setError(null); setHere({ x, y, kmh: f.v == null ? null : Math.round(f.v * 3.6), place });
    }, m => { if (alive) setError(m); });
    return () => { alive = false; source.stop(); };
  }, [on, me]);
  return { me, here, error };
}
