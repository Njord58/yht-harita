import assert from 'node:assert/strict';
import test from 'node:test';
import { lateBy, lateText, parseClock, warnNow } from './bilet.ts';
import { estimate } from './eta.ts';
import { open } from './testkit.ts';
import { createTracker } from './tracker.ts';
import { createTrain } from '../sources/simulated.ts';

test('biletteki saat farklı yazımlarla okunur, bozuk olan reddedilir', () => {
  assert.equal(parseClock('14.05'), 845); assert.equal(parseClock(' 14:05 '), 845); assert.equal(parseClock('1405'), 845); assert.equal(parseClock('9.30'), 570);
  for (const x of ['', '25.00', '14.75', 'on dört', '14']) assert.equal(parseClock(x), null);
});

test('gecikme gece yarısını aşan yolculukta da doğru', () => {
  const at = (h: number, m: number) => new Date(2026, 11, 25, h, m).getTime() / 1000;
  assert.equal(lateBy(at(14, 9), 845), 240); assert.equal(lateBy(at(14, 0), 845), -300);
  assert.equal(lateBy(at(0, 5), 23 * 60 + 55), 600); assert.equal(lateBy(at(23, 55), 5), -600);
  assert.equal(lateText(240), 'Bilete göre 4 dk geç'); assert.equal(lateText(-300), 'Bilete göre 5 dk erken'); assert.equal(lateText(20), 'Bilete göre zamanında');
});

test('iniş uyarısı bir kez ve 10 dakika kala verilir', () => {
  const { route, stops, profile } = open('ank-ist'), stop = stops.findIndex(s => s.id === 'eskisehir');
  const from = stops[stop].s - 90000, train = createTrain(route, stops, profile, 3, from), tr = createTracker(route, stops, profile);
  let given: number | null = null, count = 0, arrive = 0;
  for (let t = 0; t < 5000 && !arrive; t++) {
    train.step(); const f = train.measure(t); if (f) tr.fix(f);
    const st = tr.tick(t), left = warnNow(estimate(st, stops, profile), stop, t, given !== null);
    if (left !== null) { count++; given = t; assert.ok(left > 540 && left <= 600, `kalan ${left}`); }
    if (train.s >= stops[stop].s - 1) arrive = t;
  }
  assert.equal(count, 1);
  assert.ok(Math.abs(arrive - given! - 600) < 120, `uyarıdan ${arrive - given!} sn sonra varıldı`);
});
