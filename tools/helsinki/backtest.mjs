// Algoritmanın hiç görmediği günde (21 Aralık) ölçüm yapar.
// Kullanım: node backtest.mjs <veri klasörü> <routes.json> [gün]
import fs from 'node:fs';
import '../../demo/helsinki/core.js';
const { prepare, project, createTracker } = globalThis.Takip;
const [dir, rf, day = '2026-12-21'] = process.argv.slice(2), routes = JSON.parse(fs.readFileSync(rf));
Object.values(routes).forEach(prepare);
const rec = JSON.parse(fs.readFileSync(dir + '/rec2.json')).filter(r => r.day === day);
const T = s => s ? Date.parse(s) / 1000 : null, q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(p * b.length))] : NaN; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(6.28318 * rnd());
function load(r) {
  const R = r.rows, route = routes[`${r.line} ${r.a}-${r.b}`], t0 = T(R[0][3] || R[0][2]), t1 = T(R.at(-1)[3] || R.at(-1)[2]), arr = [], dep = [];
  let i = -1; for (const [c, ty, sch, act] of R) { if (ty === 'ARRIVAL' || i < 0) i++; if (ty === 'ARRIVAL') arr[i] = T(act); else dep[i] = T(sch); }
  let s = 0, F = []; // referans: ölçümün hatta izdüşümü
  for (const f of r.fix) { const t = T(f[0]); if (t < t0 || t > t1 || (F.length && t <= F.at(-1).t)) continue; const p = project(route, f[1], f[2], s - 150, s + (F.length ? t - F.at(-1).t : 30) * 60 + 400); if (p && p.cross < 120) { s = Math.max(s, p.s); F.push({ t, lon: f[1], lat: f[2], v: f[3] / 3.6, s: p.s }); } }
  return { r, route, F, arr, dep };
}
const D = rec.map(load).filter(d => d.route && d.F.length > 200 && d.arr.length === d.route.stops.length);
console.log(`${D.length}/${rec.length} sınav seferi, ${D.reduce((a, d) => a + d.F.length, 0)} ölçüm`);
const noisy = f => [f.lon + gauss() * 15 / 54800, f.lat + gauss() * 15 / 111440];

console.log('\n1) Yapay GPS kesintisi (+15 m gürültü), kesinti sonu sapması');
for (const cut of [60, 120, 300]) for (const constant of [true, false]) {
  const E = [], inside = []; let rec0 = [], fail = 0; seed = 7;
  for (const d of D) for (let k = 0; k < 6; k++) {
    const a = d.F[Math.floor(d.F.length * (.1 + .7 * rnd()))].t, b = a + cut, tr = createTracker(d.route, { constant, depart: d.dep });
    let back = null, end = null;
    for (const f of d.F) {
      if (f.t < a - 400) continue; if (f.t > b + 60) break;
      if (f.t > a && f.t < b) { tr.tick(f.t); if (tr.state.s != null) { const e = Math.abs(tr.state.s - f.s); if (f.t > a + 10) inside.push(e <= 2 * tr.state.sigma ? 1 : 0); if (f.t > b - 6) end = e; } }
      else { tr.fix(f.t, ...noisy(f), f.v); if (f.t >= b && back == null && tr.state.s != null && Math.abs(tr.state.s - f.s) < 60) back = f.t - b; }
    }
    if (end != null) { E.push(end); if (back == null) fail++; else rec0.push(back); }
  }
  console.log(`${cut} sn ${constant ? 'sabit hız ' : 'hız profili'} n=${E.length} medyan ${q(E, .5).toFixed(0)} m, %90 ${q(E, .9).toFixed(0)} m, ±2σ içinde %${(100 * inside.reduce((a, b) => a + b, 0) / inside.length).toFixed(0)}, toparlanma medyan ${q(rec0, .5).toFixed(0)} sn %90 ${q(rec0, .9).toFixed(0)} sn, 60 sn'de dönemeyen ${fail}`);
}

console.log('\n2) Gerçek tünel (havalimanı halkası, P ve I): GPS kendiliğinden kesiliyor');
for (const constant of [true, false]) {
  const ex = [], at = [];
  for (const d of D) { const tn = d.route.tunnels[0]; if (!tn) continue;
    const tr = createTracker(d.route, { constant, depart: d.dep }); let done = new Set(), prev = null;
    for (const f of d.F) {
      if (prev && f.t - prev.t > 200) {
        for (let t = prev.t + 1; t < f.t; t++) { tr.tick(t); d.route.stops.forEach((s, i) => { if (s.s > prev.s && s.s < f.s && !done.has(i) && tr.state.s >= s.s - 30) { done.add(i); if (d.arr[i]) at.push(Math.abs(t - d.arr[i])); } }); }
        tr.tick(f.t); ex.push(Math.abs(tr.state.s - f.s));
      }
      tr.fix(f.t, f.lon, f.lat, f.v); prev = f;
    } }
  console.log(`${constant ? 'sabit hız ' : 'hız profili'} çıkış sapması n=${ex.length} medyan ${q(ex, .5).toFixed(0)} m, en kötü ${Math.max(...ex).toFixed(0)} m; yer altı durağına varış hatası n=${at.length} medyan ${q(at, .5).toFixed(0)} sn, en kötü ${Math.max(...at).toFixed(0)} sn`);
}

console.log('\n3) Varış tahmini (gerçekleşen varışa göre)');
const H = [[0, 5], [5, 15], [15, 30], [30, 60]], er = H.map(() => []), hit = [], naive = H.map(() => []);
for (const d of D) { const tr = createTracker(d.route, { depart: d.dep }); let nxt = 0;
  for (const f of d.F) { tr.fix(f.t, f.lon, f.lat, f.v); if (f.t < nxt || tr.state.s == null) continue; nxt = f.t + 60;
    for (const e of tr.eta()) { const a = d.arr[e.i]; if (!a || e.here || a <= f.t) continue; const h = H.findIndex(x => (a - f.t) / 60 >= x[0] && (a - f.t) / 60 < x[1]); if (h < 0) continue; er[h].push(Math.abs(e.t - a)); hit.push(Math.abs(e.t - a) <= e.err ? 1 : 0); if (f.v > 1) naive[h].push(Math.abs(f.t + (d.route.stops[e.i].s - f.s) / f.v - a)); } } }
H.forEach((h, i) => console.log(`${h[0]}–${h[1]} dk sonrası n=${er[i].length}: medyan ${q(er[i], .5).toFixed(0)} sn, %90 ${q(er[i], .9).toFixed(0)} sn | eski yöntem (mesafe/hız) medyan ${q(naive[i], .5).toFixed(0)} sn`));
console.log(`gösterilen ± aralığına düşen: %${(100 * hit.reduce((a, b) => a + b, 0) / hit.length).toFixed(0)}`);

console.log('\n4) 5 km sahte sıçrama ve ters yön');
let ok = 0, n = 0, dir2 = 0, nd = 0;
for (const d of D) { const tr = createTracker(d.route, { depart: d.dep }); let c = 0;
  for (const f of d.F) { if (++c % 97 === 0 && tr.state.s != null) { n++; const s = tr.state.s; const a = tr.fix(f.t - .5, f.lon + (rnd() - .5 > 0 ? .09 : -.09), f.lat, f.v); if (!a && Math.abs(tr.state.s - s) < 200) ok++; } tr.fix(f.t, f.lon, f.lat, f.v); } 
  const [l, x] = d.r.line === 'P' ? ['I', d.r] : d.r.line === 'I' ? ['P', d.r] : []; }
console.log(`reddedilen ${ok}/${n}`);
