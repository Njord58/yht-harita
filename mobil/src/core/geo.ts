// Hat geometrisi. Konum tek sayıdır: güzergâh boyunca ilerleme (metre).

/** Üretilen hat verisi (tools/uygulama/veri.py). p: 1e-6 derece, farklar hâlinde lon,lat. */
export type LineData = { ad: string; m: number; p: number[]; tunel: number[][]; hiz: number[][]; /** [metre, binde eğim]; hat yönünde çıkış artı */ egim?: number[][] };
/** Bir hattın [from, to] metre aralığı; from > to ise ters yönde gidilir. */
export type Segment = { line: string; from: number; to: number };
export type Stop = { id: string; ad: string; s: number; dwell: number };
export type Route = {
  lon: number[]; lat: number[]; cum: number[]; len: number;
  /** Tünel aralıkları [başlangıç, bitiş], metre. */
  tunnels: [number, number][];
  /** Hız tavanları: [başlangıç, bitiş, km/sa]. */
  limits: [number, number, number][];
  /** Eğim: [başlangıç, bitiş, binde]; gidiş yönünde çıkış artı. Uydu yükseklik verisinden tahmin. */
  grades: [number, number, number][];
};
export type Projection = { s: number; cross: number };

const RAD = Math.PI / 180;

/** Verilen enlemde bir derecenin metre karşılığı (WGS84). */
export function metresPerDegree(lat: number): [number, number] {
  const f = lat * RAD;
  return [111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f), 111132.92 - 559.82 * Math.cos(2 * f)];
}

export function distance(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const [kx, ky] = metresPerDegree((lat1 + lat2) / 2);
  return Math.hypot((lon2 - lon1) * kx, (lat2 - lat1) * ky);
}

/** Fark kodlu koordinatları açar. */
export function decode(p: number[]): { lon: number[]; lat: number[] } {
  const lon: number[] = [], lat: number[] = [];
  let x = 0, y = 0;
  for (let i = 0; i < p.length; i += 2) {
    x += p[i]; y += p[i + 1];
    lon.push(x / 1e6); lat.push(y / 1e6);
  }
  return { lon, lat };
}

function wholeLine(d: LineData): Route {
  const { lon, lat } = decode(d.p);
  const cum = [0];
  for (let i = 1; i < lon.length; i++) cum.push(cum[i - 1] + distance(lon[i - 1], lat[i - 1], lon[i], lat[i]));
  const k = d.m / cum[cum.length - 1]; // sadeleştirmede kaybolan birkaç metreyi geri dağıtır
  return {
    lon, lat, cum: cum.map(c => c * k), len: d.m,
    tunnels: d.tunel.map(t => [t[0], t[1]]),
    limits: d.hiz.map((h, i) => [h[0], i + 1 < d.hiz.length ? d.hiz[i + 1][0] : d.m, h[1]]),
    grades: (d.egim ?? []).map((h, i, a) => [h[0], i + 1 < a.length ? a[i + 1][0] : d.m, h[1]]),
  };
}

/** Hat parçalarını uç uca ekleyip tek güzergâh yapar. */
export function buildRoute(lines: Record<string, LineData>, segments: Segment[]): Route {
  const r: Route = { lon: [], lat: [], cum: [], len: 0, tunnels: [], limits: [], grades: [] };
  for (const seg of segments) {
    const L = wholeLine(lines[seg.line]);
    const from = Math.min(L.len, seg.from), to = Math.min(L.len, seg.to);
    const lo = Math.min(from, to), hi = Math.max(from, to), back = from > to, base = r.len;
    const at = (x: number) => base + (back ? hi - x : x - lo);
    const pts: [number, number, number][] = [[...pointAt(L, lo), lo]];
    for (let i = 0; i < L.cum.length; i++) if (L.cum[i] > lo + 0.5 && L.cum[i] < hi - 0.5) pts.push([L.lon[i], L.lat[i], L.cum[i]]);
    pts.push([...pointAt(L, hi), hi]);
    if (back) pts.reverse();
    if (r.cum.length) pts.shift(); // ek yerindeki nokta zaten var
    for (const [x, y, c] of pts) { r.lon.push(x); r.lat.push(y); r.cum.push(at(c)); }
    const clip = (a: number, b: number): [number, number] | null => {
      const u = Math.max(lo, a), v = Math.min(hi, b);
      return v > u ? (back ? [at(v), at(u)] : [at(u), at(v)]) : null;
    };
    const tn = L.tunnels.map(t => clip(t[0], t[1])).filter(x => x !== null);
    const lm = L.limits.map(l => { const c = clip(l[0], l[1]); return c && ([c[0], c[1], l[2]] as [number, number, number]); }).filter(x => x !== null);
    const gr = L.grades.map(l => { const c = clip(l[0], l[1]); return c && ([c[0], c[1], back ? -l[2] : l[2]] as [number, number, number]); }).filter(x => x !== null);
    if (back) { tn.reverse(); lm.reverse(); gr.reverse(); }
    r.tunnels.push(...tn); r.limits.push(...lm); r.grades.push(...gr);
    r.len = base + hi - lo;
  }
  return r;
}

/** s metresinin düştüğü parçanın sıra numarası. */
export function segmentAt(r: Route, s: number): number {
  let a = 0, b = r.cum.length - 2;
  while (a < b) {
    const m = (a + b + 1) >> 1;
    if (r.cum[m] <= s) a = m; else b = m - 1;
  }
  return a;
}

/** İlerlemeden [boylam, enlem]. */
export function pointAt(r: Route, s: number): [number, number] {
  const x = Math.max(0, Math.min(r.len, s)), i = segmentAt(r, x);
  const t = Math.max(0, Math.min(1, (x - r.cum[i]) / (r.cum[i + 1] - r.cum[i] || 1)));
  return [r.lon[i] + (r.lon[i + 1] - r.lon[i]) * t, r.lat[i] + (r.lat[i + 1] - r.lat[i]) * t];
}

/** Noktayı güzergâhın [lo, hi] aralığına izdüşürür. */
export function project(r: Route, lon: number, lat: number, lo = 0, hi = Infinity): Projection {
  const [kx, ky] = metresPerDegree(lat);
  let best: Projection = { s: 0, cross: Infinity };
  for (let i = segmentAt(r, Math.max(0, lo)); i < r.cum.length - 1 && r.cum[i] <= hi; i++) {
    const ax = (r.lon[i] - lon) * kx, ay = (r.lat[i] - lat) * ky;
    const dx = (r.lon[i + 1] - r.lon[i]) * kx, dy = (r.lat[i + 1] - r.lat[i]) * ky, q = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / q));
    const cross = Math.hypot(ax + dx * t, ay + dy * t);
    if (cross < best.cross) best = { s: r.cum[i] + (r.cum[i + 1] - r.cum[i]) * t, cross };
  }
  return best;
}

export const inTunnel = (r: Route, s: number): boolean => r.tunnels.some(t => s >= t[0] && s <= t[1]);
