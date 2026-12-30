// Yolculuk kaydını modelle karşılaştırır. Node 22.18+:
// node tools/uygulama/karsilastir.ts kayit.txt [kayit2.txt …]
import fs from 'node:fs';
import { analyse, type Recording } from '../../mobil/src/core/recording.ts';
import { buildProfile } from '../../mobil/src/core/speedProfile.ts';
import { openService, reverseService, SERVICES } from '../../mobil/src/data/seferler.ts';
import { TRAINS } from '../../mobil/src/data/trenler.ts';

const LINES = JSON.parse(fs.readFileSync(new URL('../../mobil/src/data/hat.json', import.meta.url), 'utf8'));
const min = (s: number) => (s / 60).toFixed(1).padStart(6), signed = (s: number) => `${s >= 0 ? '+' : '-'}${(Math.abs(s) / 60).toFixed(1)}`.padStart(6);
const saat = (t: number | null) => (t === null ? '  -  ' : new Date(t * 1000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }));
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];

for (const file of process.argv.slice(2)) {
  const rec: Recording = JSON.parse(fs.readFileSync(file, 'utf8')), svc = SERVICES.find(s => s.id === rec.service)!;
  const o = openService(LINES, rec.back ? reverseService(svc) : svc, rec.stops);
  const a = analyse(rec, o.route, o.stops, buildProfile(o.route, o.stops, TRAINS[rec.train], o.restrictions, o.paces));
  console.log(`\n${file}\n${rec.back ? reverseService(svc).ad : svc.ad}, ${TRAINS[rec.train].ad}: ${a.used} ölçüm, ${a.off} atılan, ${a.gaps.length} kesinti (en uzunu ${Math.max(0, ...a.gaps.map(g => g.to - g.from)).toFixed(0)} sn)`);
  console.log('\nKesim (dk)                       gerçek  model   fark');
  for (const l of a.legs) console.log(`${`${l.from}–${l.to}`.padEnd(30)} ${min(l.real)} ${min(l.model)} ${signed(l.real - l.model)}`);
  console.log('\nDurak              varış  kalkış  bekleme  varsayılan (sn)');
  for (const s of a.stops) if (s.arrive !== null || s.depart !== null) console.log(`${s.ad.padEnd(18)} ${saat(s.arrive)}  ${saat(s.depart)}  ${String(s.dwell === null ? '-' : Math.round(s.dwell)).padStart(6)}  ${String(s.planned).padStart(6)}`);
  console.log('\nEkrandaki tahmin       adet  ortanca hata (dk)  pay içinde');
  for (const [lo, hi] of [[0, 10], [10, 20], [20, 40], [40, 80], [80, 240]]) {
    const e = a.etas.filter(x => x.ahead >= lo * 60 && x.ahead < hi * 60);
    if (e.length) console.log(`${`${lo}–${hi} dk önceden`.padEnd(20)} ${String(e.length).padStart(6)}  ${min(mid(e.map(x => Math.abs(x.error)))).padStart(15)}  ${`%${Math.round((100 * e.filter(x => x.inside).length) / e.length)}`.padStart(10)}`);
  }
}
