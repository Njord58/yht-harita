import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTrain } from '../sources/simulated.ts';
import { estimate } from './eta.ts';
import { analyse, fromRow, guessHead, surplus, toRow, type Recording } from './recording.ts';
import { SERVICES } from '../data/seferler.ts';
import { open } from './testkit.ts';
import { createTracker } from './tracker.ts';

test('kayıt: Bilecik’te binilen trenin varışları, duruşları ve tahmin hataları bulunur', () => {
  const o = open('ank-ist'), from = o.stops.find(x => x.id === 'bilecik')!, k = createTracker(o.route, o.stops, o.profile);
  const train = createTrain(o.route, o.stops, o.profile, 4, from.s);
  const rec: Recording = { surum: 1, id: 'x', service: 'ank-ist', back: false, train: 'ht80000', stops: o.stops.map(s => s.id), start: 1, fixes: [], etas: [] };
  const real: Record<string, number> = {};
  for (let t = 1; t < 20000 && !train.done; t++) {
    train.step();
    const f = train.measure(t);
    if (f) { const row = toRow(f); rec.fixes.push(row); k.fix(fromRow(row)); }
    k.tick(t);
    const at = o.stops.find(x => Math.abs(x.s - train.s) < 1);
    if (at && (train.v === 0 || train.done)) real[at.id] ??= t;
    if (t % 60 === 0) rec.etas.push([t, k.state.s!, k.state.mode, k.state.k, estimate(k.state, o.stops, o.profile).filter(e => !e.here).map(e => [o.stops[e.stop].id, e.t, e.err])]);
  }
  const a = analyse(rec, o.route, o.stops, o.profile);
  assert.deepEqual(a.legs.map(l => l.to), ['Bozüyük', 'Eskişehir', 'Polatlı', 'Eryaman', 'Ankara']);
  for (const s of a.stops) if (s.arrive !== null && s.id !== 'bilecik') assert.ok(Math.abs(s.arrive - real[s.id]) <= 25, `${s.ad}: ${s.arrive - real[s.id]} sn`);
  assert.ok(a.etas.length > 100 && a.gaps.length > 0);
  assert.equal(a.stops.find(s => s.id === 'halkali')!.arrive, null);
});

test('kayıt: bilgi satırı kaybolursa sefer addan, yön ilk tahminden bulunur', () => {
  const h = guessHead('1798569796-ank-ist', [[1, 0, 'gps', 1, [['bozuyuk', 2, 1], ['eskisehir', 3, 1]]]], SERVICES)!;
  assert.deepEqual([h.service, h.back, h.start, h.stops[0], h.train], ['ank-ist', false, 1798569796, 'halkali', 'ht80000']);
  const r = guessHead('1798569796-ank-ist', [[1, 0, 'gps', 1, [['eskisehir', 2, 1], ['bozuyuk', 3, 1]]]], SERVICES)!;
  assert.deepEqual([r.back, r.stops[0]], [true, 'ankara']);
  assert.equal(guessHead('1798569796-yok', [], SERVICES), null);
  assert.equal(guessHead('bozuk', [], SERVICES), null);
});

test('kayıt: en eski yolculuklar silinir, tanınmayan ada dokunulmaz', () => {
  const ids = ['300-ank-ist', 'not', '100-ank-siv', '200-ist-siv'];
  assert.deepEqual(surplus(ids, 2), ['100-ank-siv']);
  assert.deepEqual(surplus(ids), []);
});
