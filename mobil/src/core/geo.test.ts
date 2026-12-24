import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STATIONS } from '../data/duraklar.ts';
import { reverseService, SERVICES } from '../data/seferler.ts';
import { buildRoute, distance, inTunnel, pointAt, project } from './geo.ts';
import { LINES, open } from './testkit.ts';

for (const s of SERVICES) for (const svc of [s, reverseService(s)]) {
  test(`${svc.ad}: güzergâh kopuksuz, duraklar sırayla ve hat üstünde`, () => {
    const r = buildRoute(LINES, svc.segments);
    for (let i = 1; i < r.cum.length; i++) {
      const d = r.cum[i] - r.cum[i - 1];
      assert.ok(d > 0, `${i}. nokta geri gidiyor`);
      // Koordinatlar arası mesafe ile ilerleme farkı aynı olmalı; ek yerinde 60 m'ye kadar pay
      assert.ok(Math.abs(distance(r.lon[i - 1], r.lat[i - 1], r.lon[i], r.lat[i]) - d) < 60, `${i}. noktada kopukluk`);
    }
    const { stops } = open(s.id, svc !== s);
    for (let i = 1; i < stops.length; i++) assert.ok(stops[i].s > stops[i - 1].s + 1000, `${stops[i].ad} sırası yanlış`);
    for (const x of stops) {
      const st = STATIONS.find(q => q.id === x.id)!, L = buildRoute(LINES, [{ line: st.line, from: 0, to: 1e9 }]);
      const a = pointAt(L, st.m), b = pointAt(r, x.s);
      assert.ok(distance(...a, ...b) < 60, `${x.ad} güzergâhın üstünde değil`);
    }
  });
}

test('ileri ve geri güzergâh aynı uzunlukta, tünelleri simetrik', () => {
  const a = open('ank-ist').route, b = open('ank-ist', true).route;
  assert.ok(Math.abs(a.len - b.len) < 1);
  assert.equal(a.tunnels.length, b.tunnels.length);
  for (const [u, v] of a.tunnels) assert.ok(inTunnel(b, b.len - (u + v) / 2));
});

test('izdüşüm: hattan 40 m yandaki nokta doğru metreyi bulur', () => {
  const r = open('ank-siv').route;
  for (let s = 500; s < r.len; s += 7919) {
    const [lon, lat] = pointAt(r, s), p = project(r, lon, lat + 40 / 111000);
    assert.ok(Math.abs(p.s - s) < 45 && p.cross < 41, `${s} m: ${p.s}`);
  }
});
