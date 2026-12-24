// Konum takibi. GPS ölçümlerini hatta oturtur; ölçüm kesilince hız profiliyle ilerler.
// Arayüz, harita veya saat bilmez: zaman hep dışarıdan verilir (saniye).
import { project, type Route, type Stop } from './geo.ts';
import type { Profile } from './speedProfile.ts';

export type Fix = { t: number; lon: number; lat: number; /** m/s; bilinmiyorsa null */ v: number | null; /** m */ acc?: number };
export type Mode = 'bekliyor' | 'gps' | 'tahmini';
export type TrackerState = {
  s: number | null;   // güzergâh boyunca ilerleme (m)
  v: number;          // m/s
  sigma: number;      // konum belirsizliği (m)
  mode: Mode;
  k: number;          // tempo: profile göre hız oranı
  next: number;       // sıradaki (ya da içinde durulan) durak
  dwell: number;      // durakta kalan bekleme (sn), yalnız tahminde
  tick: number; fixT: number;
  rejected: number;   // reddedilen ölçüm sayısı
  reverse: boolean;   // tren seçilen seferin tersine gidiyor
};

const OUTAGE = 9;          // bu kadar saniye ölçüm yoksa "tahmini"
const MAX_CROSS = 250;     // hattan bundan uzak ölçüm tren konumu sayılmaz (m)
const MAX_SPEED = 90;      // m/s; iki ölçüm arası bundan hızlıysa sıçramadır
const DIRECTION_WINDOW = 30; // yön, son 30 saniyenin net ilerlemesinden bulunur

export type Tracker = { state: TrackerState; tick(t: number): TrackerState; fix(f: Fix): boolean };

export function createTracker(r: Route, stops: Stop[], profile: Profile): Tracker {
  const st: TrackerState = { s: null, v: 0, sigma: 30, mode: 'bekliyor', k: 1, next: 0, dwell: 0, tick: 0, fixT: 0, rejected: 0, reverse: false };
  let bad: { s: number; t: number }[] = [];     // birbirini tutan reddedilmişler
  let past: { s: number; t: number }[] = [];    // yön için son ölçümler
  let resid = 0;                                // gerçek hız − profil hızı, tahminde söner
  let base = 30, lag = 0;                       // belirsizlik: kat edilen yoldan (m) ve duruş süresinden (sn)

  /** Sıradaki durak; durakta beklerken o durağın kendisi. */
  const stopFor = (s: number, v: number): number => {
    const here = stops.findIndex(x => Math.abs(x.s - s) < 150);
    if (here >= 0 && v < 1) return here;
    const i = stops.findIndex(x => x.s > s + 60);
    return i < 0 ? stops.length - 1 : i;
  };

  /** Telefon hız vermiyorsa: son birkaç saniyenin ölçülen konumlarından. Ters yönde 0 döner. */
  function measured(s: number, t: number): number | null {
    const p = [...past].reverse().find(x => t - x.t >= 3 && t - x.t <= 15);
    return p ? Math.max(0, (s - p.s) / (t - p.t)) : null;
  }

  function accept(s: number, v: number, f: Fix) {
    v = Math.min(MAX_SPEED, v);
    st.s = s; st.v = v; st.mode = 'gps'; st.fixT = f.t; st.tick = f.t; st.dwell = 0;
    st.sigma = base = Math.max(15, Math.min(150, f.acc ?? 25)); lag = 0;
    st.next = stopFor(s, v);
    resid = v - profile.speedAt(s);
    past = past.filter(p => f.t - p.t <= DIRECTION_WINDOW);
    if (past.length && f.t - past[0].t >= 15) {
      const net = s - past[0].s;
      if (net < -200) st.reverse = true; else if (net > 200) st.reverse = false;
    }
    past.push({ s, t: f.t });
    bad = [];
  }

  function tick(t: number): TrackerState {
    if (st.s === null) return st;
    let dt = Math.min(3600, t - st.tick);
    if (dt <= 0) return st;
    st.tick = t;
    const est = t - st.fixT > OUTAGE;
    if (est) st.mode = 'tahmini';
    while (dt > 1e-9) {
      const h = Math.min(1, dt); dt -= h;
      if (!est) { st.s = Math.min(r.len, st.s + st.v * h); continue; }
      const stop = stops[st.next], last = st.next === stops.length - 1;
      if (st.dwell > 0) {
        st.dwell -= h; st.v = 0;
        if (st.dwell <= 0 && !last) st.next++;
        continue;
      }
      resid *= Math.exp(-h / 12);
      const usual = profile.posAt(profile.timeAt(st.s) + h * st.k) - st.s;
      const d = Math.max(0, usual + resid * h);
      if (st.s + d >= stop.s - 1) {
        st.s = Math.max(st.s, stop.s); st.v = 0; resid = 0;
        st.dwell = last ? Infinity : Math.max(5, stop.dwell);
        lag += 0.3 * stop.dwell + 5; // ne kadar duracağını bilmiyoruz: kalkınca hızla çarpılıp metreye döner
      } else { st.s += d; st.v = d / h; }
      base += 0.08 * d + 1.5 * h;
      st.sigma = base + lag * st.v;
    }
    return st;
  }

  function fix(f: Fix): boolean {
    if (f.acc !== undefined && f.acc > 500) return false;
    if (st.s === null) {
      const p = project(r, f.lon, f.lat);
      if (p.cross > MAX_CROSS) { st.rejected++; return false; }
      accept(p.s, Math.max(0, f.v ?? 0), f);
      return true;
    }
    if (f.t <= st.fixT) return false;
    tick(f.t);
    const gate = Math.max(300, 3 * st.sigma + 150);
    const p = project(r, f.lon, f.lat, st.s - gate, st.s + gate);
    if (p.cross > MAX_CROSS || Math.abs(p.s - st.s) > gate) {
      // Tek uçuk konum reddedilir. Birbirini tutan 4 ölçüm gelirse yanılan biziz: takip yeniden kurulur.
      st.rejected++;
      const q = project(r, f.lon, f.lat);
      if (q.cross > MAX_CROSS) { bad = []; return false; }
      const l = bad[bad.length - 1];
      if (l && Math.abs(q.s - l.s) > (f.t - l.t) * MAX_SPEED + 60) bad = [];
      bad.push({ s: q.s, t: f.t });
      if (bad.length < 4) return false;
      const v = f.v ?? Math.abs(q.s - bad[0].s) / (f.t - bad[0].t);
      past = [];
      accept(q.s, v, f);
      return true;
    }
    const v = Math.max(0, f.v ?? measured(p.s, f.t) ?? st.v);
    // Tempo yalnız tren olağan hızla giderken öğrenilir; kalkış ve fren yanıltır.
    const usual = profile.speedAt(p.s);
    if (v > 15 && usual > 15) st.k += (Math.max(0.75, Math.min(1.1, v / usual)) - st.k) * 0.02;
    accept(p.s, v, f);
    return true;
  }

  return { state: st, tick, fix };
}
