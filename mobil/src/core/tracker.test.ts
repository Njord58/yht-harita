import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyGlitches, type Glitch } from '../sources/glitch.ts';
import { createTrain } from '../sources/simulated.ts';
import { estimate } from './eta.ts';
import { pointAt } from './geo.ts';
import { open, pct } from './testkit.ts';
import { createTracker } from './tracker.ts';

type Row = { t: number; real: number; s: number; sigma: number; mode: string };

/** Sahte treni baştan sona sürer; takipçi yalnız ölçümleri görür. */
function drive(id: string, seed: number, glitches: Glitch[] = [], each?: (t: number, k: ReturnType<typeof createTracker>, train: ReturnType<typeof createTrain>) => void, max = 40000) {
  const o = open(id), train = createTrain(o.route, o.stops, o.profile, seed), k = createTracker(o.route, o.stops, o.profile), rows: Row[] = [];
  for (let t = 1; t < max && !train.done; t++) {
    train.step();
    const f = train.measure(t), g = f && applyGlitches(f, glitches);
    if (g) k.fix(g);
    k.tick(t);
    if (k.state.s !== null) rows.push({ t, real: train.s, s: k.state.s, sigma: k.state.sigma, mode: k.state.mode });
    each?.(t, k, train);
  }
  return { ...o, rows, k, train };
}

test('120 sn kesinti: ortanca sapma 250 m altında, gerçek konum ± payın içinde ≥ %90', () => {
  const err: number[] = []; let inside = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const cuts: Glitch[] = [];
    for (let t = 400; t < 8000; t += 500) cuts.push({ kind: 'outage', from: t, to: t + 120 });
    const { rows } = drive('ank-siv', seed, cuts);
    for (let t = 400; t < 8000; t += 500) {
      const r = rows.find(x => x.t === t + 120);
      if (!r) continue;
      const e = Math.abs(r.s - r.real); err.push(e); if (e <= 2 * r.sigma) inside++;
    }
  }
  console.log(`  kesinti ${err.length} kez: ortanca ${pct(err, .5).toFixed(0)} m, %90 ${pct(err, .9).toFixed(0)} m, en çok ${Math.max(...err).toFixed(0)} m; payın içinde %${(100 * inside / err.length).toFixed(0)}`);
  assert.ok(pct(err, .5) <= 250);
  assert.ok(inside / err.length >= .9);
});

test('5 km sıçrama her zaman reddedilir', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const j: Glitch[] = [];
    for (let t = 300; t < 5000; t += 200) j.push({ kind: 'jump', from: t, to: t, dLon: 0.055, dLat: 0.01 });
    const { rows } = drive('ank-kon', seed, j);
    for (const g of j) {
      const r = rows.find(x => x.t === g.from);
      if (r && r.mode === 'gps') assert.ok(Math.abs(r.s - r.real) < 400, `t=${g.from}: ${Math.abs(r.s - r.real)}`);
    }
  }
});

test('GPS geri gelince 10 sn içinde düzelir', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const { rows } = drive('ank-siv', seed, [{ kind: 'outage', from: 2000, to: 3200 }]);
    const r = rows.find(x => x.t > 3210 && x.mode === 'gps')!;
    assert.ok(r.t < 3500 && Math.abs(r.s - r.real) < 100, `${r.t} ${Math.abs(r.s - r.real)}`);
    const back = rows.filter(x => x.t > 3200 && x.mode === 'gps')[0];
    assert.ok(Math.abs(rows.find(x => x.t === back.t + 10)!.s - rows.find(x => x.t === back.t + 10)!.real) < 100);
  }
});

test('takip yanlış yere kurulmuşsa birbirini tutan ölçümlerle yeniden kurulur', () => {
  const o = open('ank-kon'), k = createTracker(o.route, o.stops, o.profile);
  const f = (t: number, s: number) => { const [lon, lat] = pointAt(o.route, s); return { t, lon, lat, v: 60 }; };
  k.fix(f(1, 20000));
  for (let i = 0; i < 6; i++) k.fix(f(2 + i, 90000 + 60 * i));
  assert.ok(Math.abs(k.state.s! - 90300) < 100, `${k.state.s}`);
});

test('ters yöne giden tren fark edilir', () => {
  const o = open('ank-kon'), k = createTracker(o.route, o.stops, o.profile);
  for (let t = 1; t < 40; t++) { const [lon, lat] = pointAt(o.route, 90000 - 60 * t); k.fix({ t, lon, lat, v: 60 }); }
  assert.equal(k.state.reverse, true);
});

// Tarayıcı ve bazı telefonlar hız vermez; arayüz de ölçümler arasında saniyede çok kez tick çağırır.
for (const [ad, yon] of [['ileri', 1], ['ters', -1]] as const) test(`hız verilmeyen ölçümlerle takip (${ad})`, () => {
  const o = open('ank-siv'), k = createTracker(o.route, o.stops, o.profile);
  for (let t = 1; t <= 60; t++) {
    const s = 262000 + yon * 65 * t, [lon, lat] = pointAt(o.route, s);
    k.fix({ t, lon, lat, v: null, acc: 10 });
    for (let i = 0; i < 10; i++) k.tick(t + i / 10);
    if (t > 6) assert.ok(Math.abs(k.state.v - (yon > 0 ? 65 : 0)) < 3 && Math.abs(k.state.s! - s) < 80, `t=${t}: ${k.state.v} m/s, ${k.state.s! - s} m`);
  }
  assert.equal(k.state.reverse, yon < 0);
});

test('hattan uzaktaki konumla takip başlamaz', () => {
  const o = open('ank-kon'), k = createTracker(o.route, o.stops, o.profile);
  assert.equal(k.fix({ t: 1, lon: 30.7, lat: 36.9, v: 0 }), false);
  assert.equal(k.state.s, null);
});

test('30 dk uzaktaki durağa varış tahmini ortanca 3 dk içinde (sahte tren)', () => {
  const err: number[] = []; let inside = 0;
  for (const id of ['ank-siv', 'ank-kon', 'ank-ist']) for (let seed = 1; seed <= 3; seed++) {
    const o = open(id), asked: { stop: number; t: number; err: number }[] = [], arrive: number[] = [];
    drive(id, seed, [], (t, k, train) => {
      const i = k.state.next;
      if (train.v === 0 && arrive[i] === undefined && Math.abs(train.s - o.stops[i].s) < 2) arrive[i] = t;
      if (t % 60 === 0) for (const e of estimate(k.state, o.stops, o.profile)) if (!e.here && e.t - t > 1740 && e.t - t < 1860) asked.push({ stop: e.stop, t: e.t, err: e.err });
    }, 20000);
    for (const q of asked) if (arrive[q.stop] !== undefined) { const e = Math.abs(q.t - arrive[q.stop]); err.push(e); if (e <= q.err) inside++; }
  }
  console.log(`  ${err.length} tahmin: ortanca ${(pct(err, .5) / 60).toFixed(1)} dk, %90 ${(pct(err, .9) / 60).toFixed(1)} dk; payın içinde %${(100 * inside / err.length).toFixed(0)}`);
  assert.ok(err.length > 50 && pct(err, .5) <= 180);
});
