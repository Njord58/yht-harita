// Hız profili: güzergâhın her 25 metresinde trenin olağan hızı ve oraya varış süresi.
import type { Route, Stop } from './geo.ts';

export type Train = {
  id: string; ad: string; uretici: string;
  vmax: number;    // km/sa
  boy: number;     // m
  vagon: number;
  kutle: number;   // ton
  guc: number;     // kW
  kalkis: number;  // m/s², düşük hızda ivme sınırı
  fren: number;    // m/s², işletme freni
};
/** Geçici kısıt: [başlangıç, bitiş] metre ve km/sa. */
export type Restriction = { from: number; to: number; kmh: number };

export type Profile = {
  step: number;
  v: number[];       // m/s, düğüm başına
  t: number[];       // duruşlar hariç birikimli süre (sn)
  limit: number[];   // m/s, tavan
  timeAt(s: number): number;
  posAt(t: number): number;
  speedAt(s: number): number;
};

const STEP = 25;
/** Tarifede en kısa sürenin üstüne konan pay. Bilinen sefer süreleriyle ayarlandı (docs/notlar/01-iskelet.md). */
export const MARGIN = 1.12;

/** Çekiş gücü ve direnç düşülünce kalan ivme (m/s²). */
export function acceleration(tr: Train, v: number): number {
  const F = Math.min(tr.kalkis * tr.kutle * 1000, (tr.guc * 1000) / Math.max(v, 1));
  const R = 3000 + 60 * v + 6.5 * v * v; // N, varsayım: Davis tipi direnç
  return Math.max(0.01, (F - R) / (tr.kutle * 1000));
}

export function buildProfile(r: Route, stops: Stop[], train: Train, restrictions: Restriction[] = []): Profile {
  const n = Math.ceil(r.len / STEP), ds = r.len / n;
  const limit = new Array<number>(n + 1).fill(train.vmax / 3.6);
  const cap = (a: number, b: number, kmh: number) => {
    for (let i = Math.max(0, Math.floor(a / ds)); i <= Math.min(n, Math.ceil(b / ds)); i++) limit[i] = Math.min(limit[i], kmh / 3.6);
  };
  // Trenin kuyruğu da kısıttan çıkana kadar hızlanılmaz: bitişe tren boyu eklenir.
  for (const [a, b, v] of r.limits) if (v < train.vmax) cap(a, Math.min(r.len, b + train.boy), v);
  for (const q of restrictions) cap(q.from, q.to + train.boy, q.kmh);

  const v = limit.slice();
  for (const s of stops) v[Math.round(s.s / ds)] = 0;
  for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * acceleration(train, v[i - 1]) * ds));
  for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * train.fren * ds));

  const t = [0];
  for (let i = 1; i <= n; i++) t.push(t[i - 1] + (MARGIN * 2 * ds) / Math.max(0.5, v[i - 1] + v[i]));

  const timeAt = (s: number) => {
    const x = Math.max(0, Math.min(n, s / ds)), i = Math.min(n - 1, Math.floor(x));
    return t[i] + (t[i + 1] - t[i]) * (x - i);
  };
  const posAt = (q: number) => {
    let a = 0, b = n - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (t[m] <= q) a = m; else b = m - 1; }
    return Math.max(0, Math.min(r.len, (a + (q - t[a]) / (t[a + 1] - t[a])) * ds));
  };
  const speedAt = (s: number) => {
    const x = Math.max(0, Math.min(n, s / ds)), i = Math.min(n - 1, Math.floor(x));
    return (v[i] + (v[i + 1] - v[i]) * (x - i)) / MARGIN;
  };
  return { step: ds, v, t, limit, timeAt, posAt, speedAt };
}
