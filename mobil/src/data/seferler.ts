// Sefer güzergâhları: hangi hat parçalarından geçer, nerede durur. Dönüş yönü reverseService ile üretilir.
import { buildRoute, pointAt, project, type LineData, type Route, type Segment, type Stop } from '../core/geo.ts';
import type { Pace, Restriction } from '../core/speedProfile.ts';
import { STATION } from './duraklar.ts';
import { PACES, RESTRICTIONS } from './kisitlar.ts';

export type Service = { id: string; ad: string; stops: string[]; segments: Segment[]; trains: string[] };

const E = 1e9; // hattın sonu
const seg = (line: string, from: number, to: number): Segment => ({ line, from, to });

// Ortak parçalar
const IST_ESK = [seg('pendik-halkali', E, 0), seg('arifiye-pendik', E, 0), seg('bilecik-arifiye', E, 0), seg('eskisehir-bilecik', E, 0)];
const ANK_KON = [seg('eskisehir-ankara', E, 148580), seg('polatli-konya', 0, E)];
const ESK_KON = [seg('eskisehir-ankara', 0, 143330), seg('polatli-ucgeni', 0, E), seg('polatli-konya', 4550, E)];
const ANK_SIV = [seg('ankara-akdagmadeni', 0, E), seg('akdagmadeni-sivas', 0, E)];
const IST_DUR = ['halkali', 'bakirkoy', 'sogutlucesme', 'bostanci', 'pendik', 'gebze', 'izmit', 'arifiye', 'bilecik', 'bozuyuk', 'eskisehir'];
const SIV_DUR = ['elmadag', 'kirikkale', 'yerkoy', 'yozgat', 'sorgun', 'akdagmadeni', 'yildizeli', 'sivas'];
const YHT = ['ht80000', 'ht65000'];

export const SERVICES: Service[] = [
  { id: 'ank-ist', ad: 'İstanbul – Ankara', stops: [...IST_DUR, 'polatli', 'eryaman', 'ankara'], segments: [...IST_ESK, seg('eskisehir-ankara', 0, E)], trains: YHT },
  { id: 'ank-esk', ad: 'Ankara – Eskişehir', stops: ['ankara', 'eryaman', 'polatli', 'eskisehir'], segments: [seg('eskisehir-ankara', E, 0)], trains: YHT },
  { id: 'ank-kon', ad: 'Ankara – Konya', stops: ['ankara', 'eryaman', 'polatli', 'selcuklu', 'konya'], segments: ANK_KON, trains: YHT },
  { id: 'ank-kar', ad: 'Ankara – Karaman', stops: ['ankara', 'eryaman', 'polatli', 'selcuklu', 'konya', 'karaman'], segments: [...ANK_KON, seg('konya-karaman', 0, E)], trains: YHT },
  { id: 'ank-siv', ad: 'Ankara – Sivas', stops: ['ankara', ...SIV_DUR], segments: ANK_SIV, trains: YHT },
  { id: 'ist-kon', ad: 'İstanbul – Konya', stops: [...IST_DUR, 'selcuklu', 'konya'], segments: [...IST_ESK, ...ESK_KON], trains: YHT },
  { id: 'ist-kar', ad: 'İstanbul – Karaman', stops: [...IST_DUR, 'selcuklu', 'konya', 'karaman'], segments: [...IST_ESK, ...ESK_KON, seg('konya-karaman', 0, E)], trains: YHT },
  { id: 'ist-siv', ad: 'İstanbul – Sivas', stops: [...IST_DUR, 'polatli', 'eryaman', 'ankara', ...SIV_DUR], segments: [...IST_ESK, seg('eskisehir-ankara', 0, E), ...ANK_SIV], trains: YHT },
  { id: 'cer-kap', ad: 'Çerkezköy – Kapıkule', stops: ['cerkezkoy', 'buyukkaristiran', 'luleburgaz', 'babaeski', 'edirne', 'kapikule'], segments: [seg('cerkezkoy-kapikule', 0, E)], trains: ['bolgesel'] },
];

export function reverseService(s: Service): Service {
  return { ...s, ad: s.ad.split(' – ').reverse().join(' – '), stops: [...s.stops].reverse(), segments: [...s.segments].reverse().map(g => ({ ...g, from: g.to, to: g.from })) };
}

export type Match = { service: string; back: boolean };
/** Görülen konumlardan geçen seferler ve yönleri; en çok uyan önce. trail eskiden yeniye sıralıdır. */
export function matchServices(lines: Record<string, LineData>, trail: { lon: number; lat: number }[], except?: string): Match[] {
  if (!trail.length) return [];
  const found: (Match & { score: number; len: number })[] = [];
  for (const svc of SERVICES) {
    if (svc.id === except) continue;
    const r = buildRoute(lines, svc.segments), on = trail.map(q => project(r, q.lon, q.lat)).filter(q => q.cross <= 250), last = on[on.length - 1];
    // Şu an bulunulan yer seferin üstünde olmalı
    if (!last || project(r, trail[trail.length - 1].lon, trail[trail.length - 1].lat).cross > 250) continue;
    found.push({ service: svc.id, back: last.s < on[0].s - 200, score: on.length / trail.length, len: r.len });
  }
  const best = Math.max(0, ...found.map(f => f.score));
  return found.filter(f => f.score >= best - 0.1).sort((a, b) => b.score - a.score || a.len - b.len).slice(0, 3).map(({ service, back }) => ({ service, back }));
}

/** Sefer seçilmeden: son konum hangi hatta, sıradaki istasyon hangisi? Yön ancak ilerledikçe belli olur. */
export function whereAmI(lines: Record<string, LineData>, trail: { lon: number; lat: number }[]): { line: string; next: { ad: string; m: number } | null } | null {
  const p = trail[trail.length - 1];
  if (!p) return null;
  let line = '', cross = 250;
  for (const id of Object.keys(lines)) { const q = project(buildRoute(lines, [seg(id, 0, E)]), p.lon, p.lat); if (q.cross < cross) { cross = q.cross; line = id; } }
  if (!line) return null;
  for (const m of matchServices(lines, trail)) {
    const base = SERVICES.find(x => x.id === m.service)!, { route, stops } = openService(lines, m.back ? reverseService(base) : base);
    const s = project(route, p.lon, p.lat).s, from = trail.map(q => project(route, q.lon, q.lat)).find(q => q.cross <= 250);
    if (!from || s - from.s < 200) continue;
    const n = stops.find(x => x.s > s);
    if (n) return { line: lines[line].ad, next: { ad: n.ad, m: n.s - s } };
  }
  return { line: lines[line].ad, next: null };
}

export type OpenService = { route: Route; stops: Stop[]; restrictions: Restriction[]; paces: Pace[] };

/** Seferi hazırlar. only verilirse yalnız o duraklarda durulur (ekspres seferler). */
export function openService(lines: Record<string, LineData>, svc: Service, only?: string[]): OpenService {
  const route = buildRoute(lines, svc.segments);
  const at = (line: string, m: number) => {
    const [lon, lat] = pointAt(buildRoute(lines, [seg(line, 0, E)]), m);
    return project(route, lon, lat).s;
  };
  const stops = svc.stops.filter(id => !only || only.includes(id)).map(id => {
    const st = STATION[id];
    return { id, ad: st.ad, s: at(st.line, st.m), dwell: st.dwell };
  });
  const place = <T extends { line: string; from: number; to: number }>(list: T[]) => list.filter(q => svc.segments.some(g => g.line === q.line)).map(q => {
    const a = at(q.line, q.from), b = at(q.line, q.to);
    return { ...q, from: Math.min(a, b), to: Math.max(a, b) };
  });
  return { route, stops, restrictions: place(RESTRICTIONS), paces: place(PACES) };
}
