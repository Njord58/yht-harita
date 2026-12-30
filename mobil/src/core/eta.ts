// Duraklara varış tahmini: profil süresi + duruşlar + bugünkü tempo.
import type { Stop } from './geo.ts';
import type { Profile } from './speedProfile.ts';
import type { TrackerState } from './tracker.ts';

export type Eta = { stop: number; /** varış, saniye */ t: number; /** ± saniye */ err: number; here: boolean };

// Pay, iki gerçek yolculuğun kaydıyla ayarlandı: eski ±'nın içinde kalma %74, bununla %87
const FLOOR = 60;    // en yakın durakta bile (sn)
const PER_STOP = 45; // aradaki her durağın beklemesi yolcuya göre değişir; birbirinden bağımsız sayılır (sn)
const REACH = 40000; // bugünkü temponun etkisi bu mesafede söner (m)

export function estimate(st: TrackerState, stops: Stop[], profile: Profile): Eta[] {
  if (st.s === null) return [];
  const out: Eta[] = [], now = st.tick, last = stops.length - 1;
  let i = st.next, s = st.s, t = now, far = 0, waits = 0;
  if (st.here) {
    out.push({ stop: i, t, err: 0, here: true });
    if (i === last) return out;
    // Kalan bekleme. İlk durakta kaç dakikadır beklendiği bilinmez; hemen kalkacak sayılır.
    t += st.dwell > 0 ? st.dwell : i === 0 ? 15 : Math.max(15, stops[i].dwell - (now - st.since));
    s = Math.max(s, stops[i].s); i++;
  } else {
    // Olağandan yavaşsak yeniden hızlanmanın bedeli (0,35 m/s² ortalama ivme varsayımı)
    const u = profile.speedAt(s), gap = u - st.v;
    if (gap > 3) t += (gap * gap) / (2 * 0.35 * u);
  }
  const blur = st.sigma / Math.max(5, profile.speedAt(st.s));
  for (; i <= last; i++) {
    for (const goal = stops[i].s; s < goal;) {
      const e = Math.min(goal, s + 1000), k = 1 + (st.k - 1) * Math.exp(-far / REACH);
      t += (profile.timeAt(e) - profile.timeAt(s)) / k;
      far += e - s; s = e;
    }
    out.push({ stop: i, t, err: FLOOR + 0.06 * (t - now) + PER_STOP * Math.sqrt(waits) + blur, here: false });
    t += stops[i].dwell; waits++;
  }
  return out;
}
