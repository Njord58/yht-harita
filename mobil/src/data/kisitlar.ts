// Geçici hız kısıtları. Elle güncellenir; her satırda tarih ve kaynak bulunur.
export type LineRestriction = { line: string; from: number; to: number; kmh: number; tarih: string; neden: string };

export const RESTRICTIONS: LineRestriction[] = [
  {
    line: 'polatli-konya', from: 10000, to: 190000, kmh: 145, tarih: '2026-12-13',
    // Çalışmanın tam yeri bilinmiyor. Tarifedeki uzama (yaklaşık 35 dk) kesime eşit dağıtıldı.
    neden: 'Polatlı–Konya altyapı çalışması. 13 Aralık 2026 tarifesinde Ankara–Konya 2 sa 15 dk – 2 sa 27 dk.',
  },
];
