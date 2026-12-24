import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TRAINS } from '../data/trenler.ts';
import { SERVICES } from '../data/seferler.ts';
import { buildProfile } from './speedProfile.ts';
import { open } from './testkit.ts';

test('hiçbir yerde tavan aşılmaz, ivme ve fren sınırın içinde kalır, duraklarda durulur', () => {
  for (const s of SERVICES) for (const id of s.trains) {
    const { stops, profile: p } = open(s.id, false, id), tr = TRAINS[id];
    for (let i = 1; i < p.v.length; i++) {
      assert.ok(p.v[i] <= p.limit[i] + 1e-9);
      const a = (p.v[i] ** 2 - p.v[i - 1] ** 2) / (2 * p.step);
      assert.ok(a <= tr.kalkis + 1e-6 && a >= -tr.fren - 1e-6, `${s.id} ${i}: ${a}`);
    }
    for (const x of stops) assert.equal(p.v[Math.round(x.s / p.step)], 0, x.ad);
  }
});

test('timeAt ve posAt birbirinin tersi', () => {
  const { route, profile: p } = open('ank-kon');
  for (let s = 10; s < route.len; s += 3331) assert.ok(Math.abs(p.posAt(p.timeAt(s)) - s) < 0.5);
});

test('kısıt eklenince süre uzar', () => {
  const { route, stops, profile } = open('ank-siv');
  const q = buildProfile(route, stops, TRAINS.ht80000, [{ from: 100000, to: 110000, kmh: 50 }]);
  const d = q.timeAt(route.len) - profile.timeAt(route.len);
  assert.ok(d > 500 && d < 900, `${d}`);
});

// Yayımlanmış sefer saatleriyle karşılaştırma (dakika). Kaynaklar docs/notlar/01-iskelet.md içinde.
const T: [string, string, boolean, string[] | undefined, string, string, number, number][] = [
  ['Ankara–Eskişehir', 'ank-ist', true, undefined, 'ankara', 'eskisehir', 86, 3],
  ['Eskişehir–Bozüyük', 'ank-ist', true, undefined, 'eskisehir', 'bozuyuk', 16, 3],
  ['Bozüyük–Bilecik', 'ank-ist', true, undefined, 'bozuyuk', 'bilecik', 23, 3],
  // Tarifede bu arada Pamukova duruşu da görünüyor; bizde yok, fark ondan.
  ['Bilecik–Arifiye', 'ank-ist', true, undefined, 'bilecik', 'arifiye', 36, 4],
  ['Arifiye–İzmit', 'ank-ist', true, undefined, 'arifiye', 'izmit', 22, 3],
  ['İzmit–Gebze', 'ank-ist', true, undefined, 'izmit', 'gebze', 32, 3],
  ['Ankara–Konya', 'ank-kon', false, ['ankara', 'eryaman', 'selcuklu', 'konya'], 'ankara', 'konya', 141, 8],
];
for (const [ad, id, back, only, a, b, want, tol] of T) test(`${ad} süresi tarifeye yakın (${want} ± ${tol} dk)`, () => {
  const { stops, profile: p } = open(id, back, 'ht80000', only);
  const i = stops.findIndex(x => x.id === a), j = stops.findIndex(x => x.id === b);
  let t = p.timeAt(stops[j].s) - p.timeAt(stops[i].s);
  for (let k = i + 1; k < j; k++) t += stops[k].dwell;
  assert.ok(Math.abs(t / 60 - want) <= tol, `${(t / 60).toFixed(1)} dk`);
});
