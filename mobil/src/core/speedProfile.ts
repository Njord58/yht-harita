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

/** Süre payı MARGIN'den farklı olan kesim, güzergâh metresiyle. */
export type Pace = { from: number; to: number; pay: number };

export type Profile = {
  step: number;
  v: number[];       // m/s, düğüm başına
  t: number[];       // duruşlar hariç birikimli süre (sn)
  limit: number[];   // m/s, tavan
  timeAt(s: number): number;
  posAt(t: number): number;
  speedAt(s: number): number;
};

const STEP = 25, CRAWL = 1; // m, m/s
/** Tarifede en kısa sürenin üstüne konan pay. Bilinen sefer süreleriyle ayarlandı (docs/notlar/01-iskelet.md). */
export const MARGIN = 1.12;

const G = 9.81;
/** Çekiş gücü, direnç ve yokuş (binde) düşülünce kalan ivme (m/s²). Dik yokuşta eksi olabilir: tren hızını koruyamaz. */
export function acceleration(tr: Train, v: number, grade = 0): number {
  const F = Math.min(tr.kalkis * tr.kutle * 1000, (tr.guc * 1000) / Math.max(v, 1));
  const R = 3000 + 60 * v + 6.5 * v * v; // N, varsayım: Davis tipi direnç
  return (F - R) / (tr.kutle * 1000) - (G * grade) / 1000;
}

export function buildProfile(r: Route, stops: Stop[], train: Train, restrictions: Restriction[] = [], paces: Pace[] = []): Profile {
  const n = Math.ceil(r.len / STEP), ds = r.len / n;
  const limit = new Array<number>(n + 1).fill(train.vmax / 3.6);
  const cap = (a: number, b: number, kmh: number) => {
    for (let i = Math.max(0, Math.floor(a / ds)); i <= Math.min(n, Math.ceil(b / ds)); i++) limit[i] = Math.min(limit[i], kmh / 3.6);
  };
  // Trenin kuyruğu da kısıttan çıkana kadar hızlanılmaz: bitişe tren boyu eklenir.
  for (const [a, b, v] of r.limits) if (v < train.vmax) cap(a, Math.min(r.len, b + train.boy), v);
  for (const q of restrictions) cap(q.from, q.to + train.boy, q.kmh);

  // Düğümdeki eğim, trenin altında kalan boyun ortalaması kadar yumuşatılır
  const raw = new Array<number>(n + 1).fill(0), grade = new Array<number>(n + 1), w = Math.max(1, Math.round(train.boy / ds));
  for (const [a, b, g] of r.grades) for (let i = Math.max(0, Math.ceil(a / ds)); i <= Math.min(n, Math.floor(b / ds)); i++) raw[i] = g;
  for (let i = 0, sum = 0; i <= n; i++) { sum += raw[i] - (i >= w ? raw[i - w] : 0); grade[i] = sum / Math.min(w, i + 1); }

  const v = limit.slice();
  for (const s of stops) v[Math.round(s.s / ds)] = 0;
  for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(Math.max(CRAWL ** 2, v[i - 1] ** 2 + 2 * acceleration(train, v[i - 1], grade[i]) * ds)));
  for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * (train.fren + (G * grade[i]) / 1000) * ds));

  const pay = new Array<number>(n + 1).fill(MARGIN); // i: önceki düğümden buraya kadarki parça
  for (const q of paces) for (let i = Math.max(1, Math.round(q.from / ds) + 1); i <= Math.min(n, Math.round(q.to / ds)); i++) pay[i] = q.pay;
  const t = [0];
  for (let i = 1; i <= n; i++) t.push(t[i - 1] + (pay[i] * 2 * ds) / Math.max(0.5, v[i - 1] + v[i]));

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
    return (v[i] + (v[i + 1] - v[i]) * (x - i)) / pay[i + 1];
  };
  return { step: ds, v, t, limit, timeAt, posAt, speedAt };
}
