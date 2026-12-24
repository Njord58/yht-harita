// Tek dosyalık demoyu üretir. Kullanım: node pack.mjs <veri klasörü> <routes.json>
import fs from 'node:fs';
const [dir, rf] = process.argv.slice(2), D = new URL('../../demo/helsinki/', import.meta.url), T = s => Date.parse(s) / 1000;
const rec = JSON.parse(fs.readFileSync(dir + '/rec2.json'));
const pick = [[8677, 'P: gerçek tünelli havalimanı halkası'], [9681, 'R: Helsinki – Riihimäki'], [9843, 'Z: Helsinki – Lahti']];
const kayit = pick.map(([num, ad]) => {
  const r = rec.find(x => x.num === num && x.day === '2026-12-21'), R = r.rows, t0 = T(R[0][3]), t1 = T(R.at(-1)[3]); let l = 0;
  return { num, ad, line: r.line, sat: R.map(x => [x[0], x[1], T(x[2])]), fix: r.fix.map(f => [T(f[0]), f[1], f[2], +(f[3] / 3.6).toFixed(1)]).filter(f => f[0] >= t0 - 20 && f[0] <= t1 + 5 && f[0] - l >= 3 && (l = f[0])) };
});
const data = JSON.stringify({ routes: JSON.parse(fs.readFileSync(rf)), su: JSON.parse(fs.readFileSync(dir + '/su.json')), kayit });
const html = fs.readFileSync(new URL('template.html', D), 'utf8').replace('/*CORE*/', () => fs.readFileSync(new URL('core.js', D), 'utf8')).replace('/*DATA*/null', () => data);
fs.writeFileSync(new URL('index.html', D), html); console.log((html.length / 1024).toFixed(0) + ' KB');
