// Tren kayıtlarından hat çizgisi, durak konumu ve olağan tempo çıkarır.
// Kullanım: node build.mjs <veri klasörü> <çıktı.json>
import fs from 'node:fs';
import '../../demo/helsinki/core.js';
const { prepare, project, pointAt } = globalThis.Takip;
const [dir, out] = process.argv.slice(2);
const rec = JSON.parse(fs.readFileSync(dir + '/rec2.json')), st = JSON.parse(fs.readFileSync(dir + '/st.json'));
const T = s => s ? Date.parse(s) / 1000 : null, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
const KX = 111320 * Math.cos(60.5 * Math.PI / 180), KY = 111440, BIN = 50;
const dist = (a, b) => Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY);
const DAY = '2026-12-22'; // öğrenme günü; 21 Aralık yalnızca sınavda kullanılır

export function trip(r) {
  const R = r.rows, t0 = T(R[0][3] || R[0][2]), t1 = T(R.at(-1)[3] || R.at(-1)[2]);
  return r.fix.map(f => [T(f[0]), f[1], f[2], f[3] / 3.6]).filter(f => f[0] >= t0 - 20 && f[0] <= t1 + 20);
}
export function stopsOf(r) { // [kod, varış, kalkış, tarifeli varış, tarifeli kalkış]
  const o = [];
  for (const [c, ty, sch, act] of r.rows) {
    if (ty === 'DEPARTURE' && o.length && o.at(-1)[0] === c && o.at(-1)[2] == null) { o.at(-1)[2] = T(act || sch); o.at(-1)[4] = T(sch); }
    else o.push(ty === 'ARRIVAL' ? [c, T(act || sch), null, T(sch), null] : [c, null, T(act || sch), null, T(sch)]);
  }
  return o;
}
// Kaydı hatta sırayla oturtur: geri atlama ve halka karışıklığı olmaz.
export function along(route, F) {
  let s = 0; const o = [];
  for (const f of F) {
    const gap = o.length ? f[0] - o.at(-1).t : 30, p = project(route, f[1], f[2], s - 150, s + gap * 60 + 400);
    if (p && p.cross < 120) { s = Math.max(s, p.s); o.push({ t: f[0], s, v: f[3], lon: f[1], lat: f[2], cross: p.cross, raw: p.s }); }
  }
  return o;
}
function spline(P) { // Catmull-Rom, tünel boşluğunu doldurmak için
  const o = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [a, b, c, d] = P.slice(i - 1, i + 3), n = Math.max(1, Math.round(dist(b, c) / BIN)), L = dist(b, c), m1 = dist(a, c) || 1, m2 = dist(b, d) || 1;
    for (let k = 0; k < n; k++) {
      const u = k / n, h1 = 2 * u ** 3 - 3 * u ** 2 + 1, h2 = u ** 3 - 2 * u ** 2 + u, h3 = -2 * u ** 3 + 3 * u ** 2, h4 = u ** 3 - u ** 2;
      o.push([0, 1].map(q => h1 * b[q] + h2 * (c[q] - a[q]) / m1 * L + h3 * c[q] + h4 * (d[q] - b[q]) / m2 * L));
    }
  }
  return o;
}
const xyOf = c => [st[c].longitude, st[c].latitude];

function buildLine(list) {
  const code = stopsOf(list[0]).map(x => x[0]);
  list = list.filter(r => stopsOf(r).map(x => x[0]).join() === code.join());
  // 1) en kesintisiz kayıttan taban çizgi
  let base = null, score = 1e9;
  for (const r of list) {
    const P = []; let worst = 0;
    for (const f of trip(r)) { if (f[3] < 2) continue; const p = [f[1], f[2]]; if (!P.length) { P.push(p); continue; } const d = dist(P.at(-1), p);
      if (d < 60) continue; if (P.length > 1) { const a = P.at(-2), b = P.at(-1), dot = (b[0] - a[0]) * (p[0] - b[0]) * KX * KX + (b[1] - a[1]) * (p[1] - b[1]) * KY * KY; if (dot < 0) continue; }
      worst += d > 400 ? d : 0; P.push(p); }
    if (worst < score) { score = worst; base = P; }
  }
  base.unshift(xyOf(code[0])); base.push(xyOf(code.at(-1)));
  // 2) uzun boşluk = tünel: aradaki yer altı duraklarından geçen eğri
  let P = [], tun = [];
  for (let i = 0; i < base.length; i++) {
    P.push(base[i]);
    const a = base[i], b = base[i + 1];
    if (b && dist(a, b) > 1500) {
      const inn = code.map(xyOf).filter(c => dist(a, c) + dist(c, b) < dist(a, b) * 1.5 && dist(a, c) > 700 && dist(c, b) > 700).sort((p, q) => dist(a, p) - dist(a, q));
      tun.push([a, b]);
      P.push(...spline([base[Math.max(0, i - 4)], a, ...inn, b, base[Math.min(base.length - 1, i + 5)]]).slice(1));
    }
  }
  let route = prepare({ pts: P, stops: [], pace: [1], bin: BIN });
  // 3) tüm trenlerin ortancasıyla düzelt, 50 m'ye örnekle
  for (let pass = 0; pass < 2; pass++) {
    const n = Math.ceil(route.len / BIN) + 1, B = Array.from({ length: n }, () => []);
    for (const r of list) for (const q of along(route, trip(r))) if (q.v > 2) B[Math.min(n - 1, Math.round(q.raw / BIN))].push(q);
    let N = B.map((b, i) => {
      const s = Math.min(route.len, i * BIN), c = pointAt(route, s), a = pointAt(route, s - 25), e = pointAt(route, s + 25);
      if (b.length < 3) return c;
      const dx = (e[0] - a[0]) * KX, dy = (e[1] - a[1]) * KY, L = Math.hypot(dx, dy) || 1;
      const off = med(b.map(q => { const m = pointAt(route, q.raw); return ((q.lon - m[0]) * KX * -dy + (q.lat - m[1]) * KY * dx) / L; }));
      return [c[0] - dy / L * off / KX, c[1] + dx / L * off / KY];
    });
    N = N.map((p, i) => { const w = N.slice(Math.max(0, i - 2), i + 3); return i < 2 || i > N.length - 3 ? p : [0, 1].map(k => w.reduce((s, q) => s + q[k], 0) / w.length); });
    route = prepare({ pts: N, stops: [], pace: [1], bin: BIN });
  }
  // Tünel ancak trenlerin çoğunda ölçüm yoksa tüneldir; tek kaydın boşluğu sayılmaz
  const seenBin = new Map();
  for (const r of list) for (const b of new Set(along(route, trip(r)).map(q => Math.floor(q.raw / 250)))) seenBin.set(b, (seenBin.get(b) || 0) + 1);
  const tunnels = tun.map(([a, b]) => [project(route, ...a).s, project(route, ...b).s]).filter(t => t[1] > t[0]).map(([a, b]) => {
    let i = Math.floor(a / 250), j = Math.floor(b / 250); const quiet = k => (seenBin.get(k) || 0) <= list.length / 3;
    while (i < j && !quiet(i)) i++; while (j > i && !quiet(j)) j--; return [i * 250, (j + 1) * 250];
  }).filter(t => t[1] - t[0] > 1500);
  // 4) durak yeri: trenlerin gerçekten durduğu nokta
  const tracks = list.map(r => ({ q: along(route, trip(r)), st: stopsOf(r) }));
  let s0 = 0;
  const stops = code.map((c, i) => {
    const g = project(route, ...xyOf(c), i ? s0 + 200 : 0, i ? s0 + 40000 : 800); let s = g.s;
    if (i === code.length - 1) s = project(route, ...xyOf(c), route.len - 800).s;
    const seen = tracks.map(k => { const [, a, d] = k.st[i], z = k.q.filter(q => q.v < .5 && q.t > (a ?? d - 60) - 30 && q.t < (d ?? a + 30) + 30 && Math.abs(q.s - s) < 500); return z.length ? med(z.map(q => q.s)) : null; }).filter(x => x != null);
    if (seen.length > 2 && i && i < code.length - 1) s = med(seen);
    s0 = s;
    const dw = tracks.map(k => k.st[i]).filter(x => x[1] && x[2]).map(x => x[2] - x[1]).filter(x => x > 0);
    return { code: c, name: st[c].stationName.replace(/ asema$/, ''), s: Math.round(s), dwell: dw.length ? Math.max(15, Math.min(90, med(dw) - 10)) : 0 };
  });
  // 5) olağan tempo: 50 m'yi geçme süresi, durak beklemesi hariç
  const nb = Math.ceil(route.len / BIN), S = Array.from({ length: nb }, () => []);
  for (const k of tracks) {
    const A = k.q.filter(q => q.v > .8 || !stops.some(x => Math.abs(x.s - q.s) < 200)).map(q => [q.t, q.s]);
    for (const [i, x] of k.st.entries()) if (tunnels.some(t => stops[i].s > t[0] && stops[i].s < t[1])) A.push([x[1], stops[i].s], [x[2], stops[i].s + .01]);
    A.sort((a, b) => a[0] - b[0]);
    const tmp = new Float64Array(nb), cov = new Float64Array(nb);
    for (let i = 1; i < A.length; i++) {
      const [ta, sa] = A[i - 1], [tb, sb] = A[i], d = sb - sa; if (d < 1 || tb - ta > 700) continue;
      const mid = stops.find(x => x.s >= sa && x.s <= sb && d < 300); let dt = tb - ta; if (mid) dt = Math.min(dt, d / 4); // durma anı ayıklanır
      for (let s = sa; s < sb;) { const j = Math.floor(s / BIN), e = Math.min(sb, (j + 1) * BIN + 1e-6); if (j < nb) { tmp[j] += dt * (e - s) / d; cov[j] += e - s; } s = e; }
    }
    for (let j = 0; j < nb; j++) if (cov[j] > 15) S[j].push(tmp[j] / cov[j]);
  }
  let last = .06;
  const pace = S.map(a => last = a.length ? Math.max(1 / 60, Math.min(.5, med(a))) : last);
  return { pts: route.pts.map(p => p.map(v => +v.toFixed(6))), stops, pace: pace.map(v => +v.toFixed(4)), bin: BIN, tunnels: tunnels.map(t => t.map(Math.round)) };
}

const key = r => `${r.line} ${r.a}-${r.b}`, G = {};
for (const r of rec) if (r.day === DAY) (G[key(r)] ??= []).push(r);
const routes = {};
for (const [k, l] of Object.entries(G)) {
  routes[k] = { id: k, line: l[0].line, ...buildLine(l) };
  const r = prepare({ ...routes[k] }); console.log(k, (r.len / 1000).toFixed(1) + ' km', r.stops.length + ' durak', 'tünel', JSON.stringify(r.tunnels), 'sıra', r.stops.every((s, i) => !i || s.s > r.stops[i - 1].s));
}
fs.writeFileSync(out, JSON.stringify(routes));
