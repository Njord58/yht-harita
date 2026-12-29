// Yolculuk kaydının biçimi ve kaydın modelle karşılaştırılması. Saklama yeri bilmez.
import { project, type Route, type Stop } from './geo.ts';
import type { Profile } from './speedProfile.ts';
import type { Fix } from './tracker.ts';

/** [zaman (sn), boylam, enlem, hız (m/s) ya da null, doğruluk (m) ya da null] */
export type FixRow = [number, number, number, number | null, number | null];
/** O anda ekranda ne yazıyordu: [zaman, ilerleme (m), kip, tempo, [durak, varış, ± pay][]] */
export type EtaRow = [number, number, string, number, [string, number, number][]];
export type Recording = {
  surum: 1; id: string; service: string; back: boolean; train: string; stops: string[];
  start: number; fixes: FixRow[]; etas: EtaRow[];
};

export const toRow = (f: Fix): FixRow => [
  Math.round(f.t * 10) / 10, Math.round(f.lon * 1e6) / 1e6, Math.round(f.lat * 1e6) / 1e6,
  f.v === null ? null : Math.round(f.v * 10) / 10, f.acc === undefined ? null : Math.round(f.acc),
];
export const fromRow = (r: FixRow): Fix => ({ t: r[0], lon: r[1], lat: r[2], v: r[3], acc: r[4] ?? undefined });

/** Telefonda en çok bu kadar yolculuk saklanır; yenisi başlayınca en eskiler silinir. Seyrek yolculukta zamana göre silmek hepsini götürürdü. */
export const KEEP = 30;
/** Silinecek kayıtlar. Kayıt adı başlangıç saniyesiyle başlar; öyle olmayan ada dokunulmaz. */
export const surplus = (ids: string[], keep = KEEP): string[] => ids.filter(x => /^\d+-/.test(x)).sort((a, b) => parseInt(b, 10) - parseInt(a, 10)).slice(keep);

/** Bilgi satırı kayıp kayıt için: sefer ve başlangıç dosya adından, yön ilk tahmindeki durak sırasından bulunur. Tren modeli bilinmez. */
export function guessHead(id: string, etas: EtaRow[], services: { id: string; stops: string[]; trains: string[] }[]): Omit<Recording, 'fixes' | 'etas'> | null {
  const cut = id.indexOf('-'), start = Number(id.slice(0, cut)), svc = services.find(s => s.id === id.slice(cut + 1));
  if (!svc || !(start > 0)) return null;
  const seen = (etas.find(e => e[4].length > 1)?.[4] ?? []).map(q => svc.stops.indexOf(q[0]));
  const back = seen.length > 1 && seen[0] > seen[1];
  return { surum: 1, id, service: svc.id, back, train: svc.trains[0], stops: back ? [...svc.stops].reverse() : svc.stops, start };
}

export type StopResult = { id: string; ad: string; arrive: number | null; depart: number | null; dwell: number | null; planned: number };
export type LegResult = { from: string; to: string; real: number; model: number };
export type EtaResult = { stop: string; ahead: number; error: number; inside: boolean };
export type Analysis = { stops: StopResult[]; legs: LegResult[]; etas: EtaResult[]; gaps: { from: number; to: number; s: number }[]; used: number; off: number };

/** Gerçek varış ve kalkışları ölçümlerden bulur, modelin süreleri ve ekrandaki tahminlerle karşılaştırır. */
export function analyse(rec: Recording, r: Route, stops: Stop[], profile: Profile): Analysis {
  const pts: { t: number; s: number }[] = [];
  let off = 0;
  for (const f of rec.fixes) {
    if ((f[4] ?? 0) > 100) { off++; continue; }
    const p = project(r, f[1], f[2]), l = pts[pts.length - 1];
    if (p.cross > 250 || (l && f[0] <= l.t)) { off++; continue; }
    if (l && Math.abs(p.s - l.s) > (f[0] - l.t) * 90 + 300) { off++; continue; }
    pts.push({ t: f[0], s: p.s });
  }
  const gaps = pts.slice(1).map((p, i) => ({ from: pts[i].t, to: p.t, s: pts[i].s })).filter(g => g.to - g.from > 20);

  // Durakta: önce perona 250 m içinde trenin durduğu nokta bulunur; varış ve kalkış, o noktanın 15 m yakınındaki ilk ve son andır.
  const found: StopResult[] = stops.map(x => {
    let arrive: number | null = null, depart: number | null = null;
    const near = pts.filter(p => Math.abs(p.s - x.s) <= 250), slow: number[] = [];
    // 1 Hz ölçümde gürültü duran treni hareketli gösterir; en az 5 saniyelik aralıkla bakılır
    for (let i = 1, j = 0; i < near.length; i++) {
      while (near[i].t - near[j + 1].t >= 5) j++;
      const dt = near[i].t - near[j].t;
      if (dt >= 5 && Math.abs(near[i].s - near[j].s) / dt <= 1.5) slow.push(near[i].s);
    }
    if (slow.length) {
      const stood = slow.sort((p, q) => p - q)[slow.length >> 1], at = near.filter(p => Math.abs(p.s - stood) <= 15);
      arrive = at[0].t; depart = at[at.length - 1].t;
    }
    const seenBefore = pts.length > 0 && pts[0].s < x.s - 300, seenAfter = pts.length > 0 && pts[pts.length - 1].s > x.s + 300;
    return { id: x.id, ad: x.ad, planned: x.dwell, arrive: seenBefore ? arrive : null, depart: seenAfter ? depart : null, dwell: arrive !== null && depart !== null && seenBefore && seenAfter ? depart - arrive : null };
  });
  const legs: LegResult[] = [];
  for (let i = 1; i < stops.length; i++) {
    const a = found[i - 1].depart, b = found[i].arrive;
    if (a !== null && b !== null) legs.push({ from: stops[i - 1].ad, to: stops[i].ad, real: b - a, model: profile.timeAt(stops[i].s) - profile.timeAt(stops[i - 1].s) });
  }
  const etas: EtaResult[] = [];
  for (const e of rec.etas) for (const [id, t, err] of e[4]) {
    const real = found.find(x => x.id === id)?.arrive;
    if (real && real > e[0]) etas.push({ stop: id, ahead: real - e[0], error: t - real, inside: Math.abs(t - real) <= err });
  }
  return { stops: found, legs, etas, gaps, used: pts.length, off };
}
