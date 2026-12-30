// Geçici hız kısıtları. Elle güncellenir; her satırda tarih ve kaynak bulunur.
export type LineRestriction = { line: string; from: number; to: number; kmh: number; tarih: string; neden: string };

/** Trenlerin ölçülen hızına göre süre payı. Yazılmayan yerde MARGIN geçerlidir. */
export type LinePace = { line: string; from: number; to: number; pay: number; neden: string };
export const PACES: LinePace[] = [
  { line: 'eskisehir-ankara', from: 0, to: 161000, pay: 1, neden: 'Eskişehir–Polatlı. Kaydedilen yolculukta tren sınır hızında (250 km/sa) gitti: gerçek 42,5 dk, eski payla 49 dk. Tek yolculuk, tek yön.' },
];

export const RESTRICTIONS: LineRestriction[] = [
  {
    line: 'polatli-konya', from: 10000, to: 190000, kmh: 145, tarih: '2026-12-13',
    // Çalışmanın tam yeri bilinmiyor. Tarifedeki uzama (yaklaşık 35 dk) kesime eşit dağıtıldı.
    neden: 'Polatlı–Konya altyapı çalışması. 13 Aralık 2026 tarifesinde Ankara–Konya 2 sa 15 dk – 2 sa 27 dk.',
  },
];
