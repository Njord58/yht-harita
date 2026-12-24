import * as Location from 'expo-location';
import type { Source } from './types.ts';

/** Telefonun GPS'i. Yalnız uygulama açıkken çalışır; konum telefondan dışarı gönderilmez. */
export function createGpsSource(): Source {
  let sub: Location.LocationSubscription | null = null, stopped = false;
  return {
    now: () => Date.now() / 1000,
    start(onFix, onError) {
      (async () => {
        const p = await Location.requestForegroundPermissionsAsync();
        if (!p.granted) { onError?.('Konum izni verilmedi. Telefon ayarlarından bu uygulamaya konum izni ver.'); return; }
        const s = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
          l => {
            const v = l.coords.speed;
            onFix({ t: l.timestamp / 1000, lon: l.coords.longitude, lat: l.coords.latitude, v: v === null || v < 0 ? null : v, acc: l.coords.accuracy ?? undefined });
          },
          reason => onError?.(`Konum alınamıyor: ${reason}`),
        );
        if (stopped) s.remove(); else sub = s;
      })().catch(() => onError?.('Konum alınamıyor. Telefonun konum servisi açık mı?'));
    },
    poll() {},
    stop() { stopped = true; sub?.remove(); sub = null; },
  };
}
