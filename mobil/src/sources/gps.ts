import { Location, LocationProfile, type Position, type PositionWatchHandle } from 'expo-location/next';
import { Platform } from 'react-native';
import type { Fix } from '../core/tracker.ts';
import type { Source } from './types.ts';

// Telefonun GPS'i. Android'de kalıcı bildirimli bir servis açılır; böylece ekran kapalıyken ve başka
// uygulamadayken de ölçüm gelir. expo-location'ın eski görev yolu (startLocationUpdatesAsync) kullanılmıyor:
// ölçümleri sistemin iş kuyruğundan geçiriyor ve ekran kapanınca kuyruk bekletiliyor.
const ANDROID = Platform.OS === 'android';
const toFix = (p: Position): Fix => ({ t: p.timestamp / 1000, lon: p.coordinates.longitude, lat: p.coordinates.latitude, v: p.speed === null || p.speed < 0 ? null : p.speed, acc: p.horizontalAccuracy ?? undefined });

// Servis işleri sıraya girer; yoksa eski yolculuğun kapanışı yenisini durdurabilir
let queue: Promise<unknown> = Promise.resolve();
const enqueue = (f: () => Promise<void>) => { queue = queue.then(f, f); return queue; };
const session = (notificationTitle: string, notificationBody: string) => Location.ensureBackgroundSessionStarted({ notificationTitle, notificationBody, stopOnTaskRemoved: true });
// Uygulama yolculuk sürerken kapatıldıysa servis ayarı saklı kalır ve açılışta yeniden başlar; temizle
if (ANDROID) enqueue(() => Location.stopBackgroundSession()).catch(() => {});

/** service false ise yalnız ekran açıkken ölçer; arka plan servisi ve bildirim açılmaz. */
export function createGpsSource(service = true): Source {
  let watch: PositionWatchHandle | null = null, stopped = false, running = false;
  return {
    now: () => Date.now() / 1000,
    start(onFix, onError) {
      enqueue(async () => {
        if (stopped) return;
        if (!(await Location.requestForegroundPermissions()).granted) { onError?.('Konum izni verilmedi. Telefon ayarlarından bu uygulamaya konum izni ver.'); return; }
        if (ANDROID && service) {
          await Location.requestNotificationPermissions().catch(() => {}); // verilmezse yolculuk yine sürer, bildirim görünmez
          if (stopped) return;
          await session('Yolculuk sürüyor', 'Konum bekleniyor.').then(() => { running = true; }, () => onError?.('Arka plan izlemesi açılamadı. Bu yolculukta ekranı açık tut.'));
        }
        if (stopped) return;
        watch = Location.watchPosition({ profile: LocationProfile.AUTOMOTIVE_NAVIGATION, onPosition: p => { if (!stopped) onFix(toFix(p)); }, onError: e => onError?.(`Konum alınamıyor: ${e.message}`) });
      }).catch(() => onError?.('Konum alınamıyor. Telefonun konum servisi açık mı?'));
    },
    poll() {},
    notice(title, body) { enqueue(async () => { if (running && !stopped) await session(title, body); }).catch(() => {}); },
    stop() {
      stopped = true;
      enqueue(async () => { watch?.dispose(); watch = null; if (running) await Location.stopBackgroundSession(); }).catch(() => {});
    },
  };
}
