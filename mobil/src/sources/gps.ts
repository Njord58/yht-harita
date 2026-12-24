import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { Fix } from '../core/tracker.ts';
import type { Source } from './types.ts';

// Telefonun GPS'i. Ekran kapalıyken ve başka uygulamadayken de sürer: Android'de kalıcı bildirimli servis,
// iPhone'da konum göstergesi ile. Yolculuk bitince ya da uygulama kapatılınca durur.
const TASK = 'yolculuk-konumu';

/** Görev uygulama dosyası yüklenirken tanımlanmalı; ölçümü o an açık olan yolculuğa verir. */
let listener: ((f: Fix) => void) | null = null;
const toFix = (l: Location.LocationObject): Fix => {
  const v = l.coords.speed;
  return { t: l.timestamp / 1000, lon: l.coords.longitude, lat: l.coords.latitude, v: v === null || v < 0 ? null : v, acc: l.coords.accuracy ?? undefined };
};
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (error) return;
  // Yolculuk yoksa (sistem uygulamayı kendi başına uyandırdıysa) GPS'i açık bırakma
  if (!listener) { await stopTask(); return; }
  for (const l of [...data.locations].sort((a, b) => a.timestamp - b.timestamp)) listener(toFix(l));
});
async function stopTask() {
  if (await Location.hasStartedLocationUpdatesAsync(TASK).catch(() => false)) await Location.stopLocationUpdatesAsync(TASK).catch(() => {});
}
// Başlatma ve durdurma sıraya girer; yoksa eski yolculuğun kapanışı yenisini durdurabilir
let queue: Promise<unknown> = Promise.resolve();
const enqueue = (f: () => Promise<void>) => { queue = queue.then(f, f); return queue; };

export function createGpsSource(): Source {
  let sub: Location.LocationSubscription | null = null, stopped = false, mine: ((f: Fix) => void) | null = null;
  return {
    now: () => Date.now() / 1000,
    start(onFix, onError) {
      enqueue(async () => {
        if (stopped) return;
        const p = await Location.requestForegroundPermissionsAsync();
        if (stopped) return;
        if (!p.granted) { onError?.('Konum izni verilmedi. Telefon ayarlarından bu uygulamaya konum izni ver.'); return; }
        const options = { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 };
        listener = mine = onFix;
        try {
          await Location.startLocationUpdatesAsync(TASK, {
            ...options, deferredUpdatesInterval: 3000, pausesUpdatesAutomatically: false, showsBackgroundLocationIndicator: true,
            activityType: Location.ActivityType.OtherNavigation,
            foregroundService: { notificationTitle: 'Yolculuk sürüyor', notificationBody: 'Trenin yeri izleniyor ve kaydediliyor.', notificationColor: '#FFB43C', killServiceOnDestroy: true },
          });
        } catch {
          // Arka plan servisi yoksa (Expo Go gibi) yalnız uygulama açıkken izlenir
          const s = await Location.watchPositionAsync(options, l => onFix(toFix(l)), r => onError?.(`Konum alınamıyor: ${r}`));
          if (stopped) s.remove(); else sub = s;
        }
      }).catch(() => onError?.('Konum alınamıyor. Telefonun konum servisi açık mı?'));
    },
    poll() {},
    stop() {
      stopped = true; sub?.remove(); sub = null;
      if (listener === mine) listener = null;
      enqueue(async () => { if (!listener) await stopTask(); }).catch(() => {});
    },
  };
}
