import type { Train } from '../core/speedProfile.ts';

// Hız, vagon sayısı ve boy yayımlanmış değerlerdir. Kütle, güç, ivme ve fren VARSAYIM: resmî tabloya ulaşılamadı.
export const TRAINS: Record<string, Train> = {
  ht65000: { id: 'ht65000', ad: 'HT65000', uretici: 'CAF', vmax: 250, boy: 158, vagon: 6, kutle: 340, guc: 4800, kalkis: 0.48, fren: 0.5 },
  ht80000: { id: 'ht80000', ad: 'HT80000', uretici: 'Siemens Velaro', vmax: 300, boy: 200, vagon: 8, kutle: 500, guc: 8000, kalkis: 0.55, fren: 0.5 },
  bolgesel: { id: 'bolgesel', ad: 'Hızlı tren', uretici: 'Çerkezköy–Kapıkule', vmax: 200, boy: 130, vagon: 5, kutle: 270, guc: 4000, kalkis: 0.5, fren: 0.5 },
};
