import type { Source } from './types.ts';

/** Tarayıcı GPS'i. expo-location web'de yüksek doğruluk istemediği için doğrudan tarayıcıya sorulur. */
export function createGpsSource(_service = true): Source {
  let id: number | null = null;
  return {
    now: () => Date.now() / 1000,
    start(onFix, onError) {
      if (!('geolocation' in navigator)) { onError?.('Bu tarayıcı konum vermiyor.'); return; }
      id = navigator.geolocation.watchPosition(
        p => {
          const v = p.coords.speed;
          onFix({ t: p.timestamp / 1000, lon: p.coords.longitude, lat: p.coords.latitude, v: v === null || !(v >= 0) ? null : v, acc: p.coords.accuracy });
        },
        e => {
          if (e.code === e.PERMISSION_DENIED) onError?.('Konum izni verilmedi. Tarayıcının site ayarlarından konuma izin ver.');
          // Zaman aşımı ve geçici kesinti: ölçüm gelmeye devam edebilir, takip tahminle sürer
          else onError?.('Konum henüz alınamadı, aranıyor.');
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 },
      );
    },
    poll() {},
    stop() { if (id !== null) navigator.geolocation.clearWatch(id); id = null; },
  };
}
