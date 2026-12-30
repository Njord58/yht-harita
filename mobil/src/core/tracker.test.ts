import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyGlitches, type Glitch } from '../sources/glitch.ts';
import { createTrain } from '../sources/simulated.ts';
import { estimate } from './eta.ts';
import { pointAt } from './geo.ts';
import { matchServices, whereAmI } from '../data/seferler.ts';
import { LINES, open, pct } from './testkit.ts';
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

test('durağa girerken ve durakta beklerken son durağın saati sıçramaz', () => {
  let prev: number | null = null, was = false, seen = 0, worst = 0;
  drive('ank-ist', 3, [], (t, k, train) => {
    const e = estimate(k.state, open_ist.stops, open_ist.profile), end = e[e.length - 1], here = !!e[0]?.here;
    if (prev !== null && here && !was && train.s > 1000 && end) { seen++; worst = Math.max(worst, Math.abs(end.t - prev)); }
    prev = end?.t ?? null; was = here;
  });
  assert.ok(seen >= 10 && worst < 25, `${seen} durak, en çok ${worst.toFixed(0)} sn`);
});
const open_ist = open('ank-ist');

test('durak noktasından 200 m uzakta duran tren durakta sayılır, kalkınca sıradakine geçilir', () => {
  const o = open('ank-ist'), i = o.stops.findIndex(x => x.id === 'eskisehir');
  for (const d of [-200, -100, 100, 200]) {
    const k = createTracker(o.route, o.stops, o.profile), at = (t: number, s: number, v: number) => { const [lon, lat] = pointAt(o.route, s); k.fix({ t, lon, lat, v, acc: 10 }); };
    for (let t = 1; t < 60; t++) at(t, o.stops[i].s + d, 0);
    assert.ok(k.state.here && k.state.next === i, `${d}`);
    const left = estimate(k.state, o.stops, o.profile);
    assert.ok(left[0].here && left[1].stop === i + 1);
    for (let t = 60; t < 70; t++) at(t, o.stops[i].s + d + 5 * (t - 59), 5);
    assert.ok(!k.state.here && k.state.next === i + 1, `${d} kalkış`);
  }
});

test('başka hatta giden tren: seçilen hat boyunca ilerletilmez, doğru sefer ve yön önerilir', () => {
  const o = open('ank-esk'), other = open('ank-kon'), k = createTracker(o.route, o.stops, o.profile), trail: { lon: number; lat: number }[] = [];
  for (let t = 1; t < 1200; t++) {
    const [lon, lat] = pointAt(other.route, 85000 + 60 * t);
    k.fix({ t, lon, lat, v: 60, acc: 10 }); k.tick(t);
    if (t % 20 === 0) trail.push({ lon, lat });
  }
  assert.ok(k.state.off);
  const m = matchServices(LINES, trail, 'ank-esk');
  assert.equal(m[0].service, 'ank-kon'); assert.equal(m[0].back, false);
  assert.equal(matchServices(LINES, [...trail].reverse(), 'ank-esk')[0].back, true);
  const frozen = k.state.s; k.tick(5000); assert.equal(k.state.s, frozen);
  const [lon, lat] = pointAt(o.route, frozen!); // hatta geri dönünce takip sürer
  for (let t = 5001; t < 5010; t++) k.fix({ t, lon, lat, v: 0, acc: 10 });
  assert.equal(k.state.off, null);
});

test('sefer seçmeden konum: hat ve yön bulunur, hattan uzakta boş döner', () => {
  const { route, stops } = open('ank-esk'), at = (s: number) => { const [lon, lat] = pointAt(route, s); return { lon, lat }; };
  const polatli = stops.find(x => x.id === 'polatli')!, p = whereAmI(LINES, [at(40000), at(41000), at(42000)])!;
  assert.equal(p.next!.ad, polatli.ad); assert.ok(Math.abs(p.next!.m - (polatli.s - 42000)) < 300);
  assert.equal(whereAmI(LINES, [at(42000), at(41000), at(40000)])!.next!.ad, 'Eryaman');
  assert.equal(whereAmI(LINES, [at(42000)])!.next, null); // dururken yön bilinmez
  assert.equal(whereAmI(LINES, [{ lon: 36, lat: 41.5 }]), null);
  const t = performance.now(); for (let i = 0; i < 5; i++) whereAmI(LINES, [at(40000), at(41000), at(42000)]);
  assert.ok((performance.now() - t) / 5 < 200);
});

test('baz istasyonu konumu: hat dışı, ters yön ya da durma kanıtı sayılmaz; tahmini yakınında tutar', () => {
  const o = open('ank-siv'), train = createTrain(o.route, o.stops, o.profile, 5), k = createTracker(o.route, o.stops, o.profile), err: number[] = [];
  let inside = 0;
  for (let t = 1; t < 7000 && !train.done; t++) {
    train.step();
    if (t % 40 === 0) {
      // Doğruluğu 100 m diyen ama birkaç km yanılan, bazen hattan 6 km uzaktaki konum; 60 sn boyunca aynısı yinelenir
      const at = pointAt(o.route, Math.max(0, Math.min(o.route.len, train.s + 2500 * Math.sin(t)))), away = t % 200 === 0 ? 0.055 : 0;
      for (let j = 0; j < 3; j++) k.fix({ t: t + j * 0.1, lon: at[0], lat: at[1] + away, v: null, acc: 100 });
    }
    k.tick(t + 0.5);
    assert.equal(k.state.off, null); assert.equal(k.state.reverse, false); assert.notEqual(k.state.mode, 'gps');
    if (k.state.s !== null && t > 300) { const e = Math.abs(k.state.s - train.s); err.push(e); if (e <= 2 * k.state.sigma) inside++; }
  }
  assert.ok(err.length > 5000);
  assert.ok(pct(err, 0.5) < 2000, `ortanca ${pct(err, 0.5)}`);
  assert.ok(inside / err.length > 0.85, `bant içinde ${inside / err.length}`);
});

test('uydu yokken baz istasyonuyla başlanır, uydu gelince yeri düzelir', () => {
  const o = open('ank-siv'), k = createTracker(o.route, o.stops, o.profile), [a, b] = pointAt(o.route, 120000);
  assert.equal(k.fix({ t: 1, lon: a, lat: b, v: null, acc: 300 }), true);
  k.tick(20); assert.equal(k.state.mode, 'tahmini'); assert.ok(k.state.sigma >= 1000);
  for (let t = 21; t < 27; t++) { const [x, y] = pointAt(o.route, 122500 + 60 * (t - 21)); k.fix({ t, lon: x, lat: y, v: 60, acc: 12 }); }
  assert.equal(k.state.mode, 'gps'); assert.ok(Math.abs(k.state.s! - 122800) < 100);
});

test('yolda durak çıkarılınca takip kaldığı yerden sürer, geçilen durağa dönülmez', () => {
  const full = open('ank-siv'), less = open('ank-siv', false, 'ht80000', ['ankara', 'elmadag', 'yozgat', 'yildizeli', 'sivas']), k = createTracker(full.route, full.stops, full.profile);
  for (let t = 1; t < 10; t++) { const [lon, lat] = pointAt(full.route, 50000 + 60 * t); k.fix({ t, lon, lat, v: 60, acc: 10 }); }
  k.tick(60); // GPS yok, tahminle gidiyor
  const n = createTracker(less.route, less.stops, less.profile, k.state.k, { ...k.state });
  assert.equal(n.state.s, k.state.s); assert.equal(n.state.mode, 'tahmini'); assert.equal(less.stops[n.state.next].id, 'yozgat');
  const at = (st: typeof k.state, o: typeof full) => estimate(st, o.stops, o.profile).at(-1)!.t;
  assert.ok(at(k.state, full) - at(n.state, less) > 600, 'dört durak az: varış en az 10 dk erkene gelir');
  n.tick(120); assert.ok(n.state.s! > k.state.s! + 3000);
  const g = createTracker(full.route, full.stops, full.profile), [lon, lat] = pointAt(full.route, full.stops[2].s);
  for (let t = 1; t < 5; t++) g.fix({ t, lon, lat, v: 0, acc: 10 });
  const h = createTracker(full.route, full.stops, full.profile, 1, { ...g.state });
  assert.ok(h.state.here); assert.equal(h.state.next, 2);
});
