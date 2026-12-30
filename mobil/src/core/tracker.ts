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
  here: boolean;      // tren sıradaki durakta duruyor
  since: number;      // durağa giriş anı; here iken geçerli
  dwell: number;      // durakta kalan bekleme (sn), yalnız tahminde
  tick: number; fixT: number;
  rejected: number;   // reddedilen ölçüm sayısı
  reverse: boolean;   // tren seçilen seferin tersine gidiyor
  /** Telefon konum alıyor ama seçilen hattın üstünde değil: son görülen yer. Hatta dönünce null. */
  off: { lon: number; lat: number } | null;
};

const OUTAGE = 9;          // bu kadar saniye ölçüm yoksa "tahmini"
const MAX_CROSS = 250;     // hattan bundan uzak ölçüm tren konumu sayılmaz (m)
const MAX_SPEED = 90;      // m/s; iki ölçüm arası bundan hızlıysa sıçramadır
const AT_STOP = 250;       // duran tren durak noktasına bu kadar yakınsa durakta sayılır: tren 200 m, telefon herhangi bir vagonda (m)
const OFF_TIME = 20;       // iyi ölçümler bu kadar saniye hattın dışını gösterirse sefer yanlış seçilmiştir
const DIRECTION_WINDOW = 30; // yön, son 30 saniyenin net ilerlemesinden bulunur

const STALE = 30;          // baz istasyonu konumu bu kadar saniye sonra bayat sayılır: tren gider, konum aynı kalır

/** Uydudan değil baz istasyonundan gelen konum: hızı yoktur. Söylediği doğruluk (100 m) tutmaz; gerçek kayıtta yanılma birkaç km idi. */
export const isCoarse = (f: Fix): boolean => f.v === null && (f.acc ?? 0) >= 90;

export type Tracker = { state: TrackerState; tick(t: number): TrackerState; fix(f: Fix): boolean };

export function createTracker(r: Route, stops: Stop[], profile: Profile, k = 1, from?: TrackerState): Tracker {
  const st: TrackerState = { s: null, v: 0, sigma: 30, mode: 'bekliyor', k, next: 0, here: false, since: 0, dwell: 0, tick: 0, fixT: 0, rejected: 0, reverse: false, off: null };
  let bad: { s: number; t: number }[] = [];     // birbirini tutan reddedilmişler
  let past: { s: number; t: number }[] = [];    // yön için son ölçümler
  let resid = 0;                                // gerçek hız − profil hızı, tahminde söner
  let served = -1;                              // trenin durup kalktığı son durak
  let offSince = 0;                             // hat dışı ölçümlerin başladığı an; 0: yok
  let base = 30, lag = 0;                       // belirsizlik: kat edilen yoldan (m) ve duruş süresinden (sn)

  const seen = new Map<string, number>();       // kaba konumların ilk görülme anı
  let far: { s: number; t: number }[] = [];     // tahminden çok uzak kaba konumlar

  // Yolculuk sürerken durak listesi değişti: yer, hız ve belirsizlik eski takipten devralınır
  if (from && from.s !== null) {
    const s = from.s, at = from.here ? stops.findIndex(x => Math.abs(x.s - s) <= AT_STOP) : -1, i = at >= 0 ? at : stops.findIndex(x => x.s > s);
    Object.assign(st, from, { next: i < 0 ? stops.length - 1 : i, here: at >= 0, dwell: at >= 0 ? from.dwell : 0 });
    served = st.next - 1; base = from.sigma; resid = from.v - profile.speedAt(s);
  }

  /** Sıradaki durağı ve durakta olunup olunmadığını yeniler. Durak, tren orada durup kalkınca ya da perondan çıkınca geride kalır. */
  function place(s: number, v: number, t: number) {
    const stop = stops.findIndex((x, i) => i > served && Math.abs(x.s - s) <= AT_STOP);
    const here = stop >= 0 && v < (st.here && stop === st.next ? 2 : 1); // GPS gürültüsü duran treni kalkmış göstermesin
    if (here) {
      if (!st.here || st.next !== stop) st.since = t;
      st.next = stop; st.here = true;
      return;
    }
    if (st.here && st.next < stops.length - 1) served = st.next;
    st.here = false;
    while (served >= 0 && s < stops[served].s - 2 * AT_STOP) served--; // yanlış yere kurulmuş takip düzelince
    const i = stops.findIndex((x, j) => j > served && x.s > s - AT_STOP);
    st.next = i < 0 ? stops.length - 1 : i;
  }

  /** Telefon hız vermiyorsa: son birkaç saniyenin ölçülen konumlarından. Ters yönde 0 döner. */
  function measured(s: number, t: number): number | null {
    const p = [...past].reverse().find(x => t - x.t >= 3 && t - x.t <= 15);
    return p ? Math.max(0, (s - p.s) / (t - p.t)) : null;
  }

  function accept(s: number, v: number, f: Fix) {
    v = Math.min(MAX_SPEED, v);
    st.s = s; st.v = v; st.mode = 'gps'; st.fixT = f.t; st.tick = f.t; st.dwell = 0;
    st.sigma = base = Math.max(15, Math.min(150, f.acc ?? 25)); lag = 0;
    place(s, v, f.t);
    st.off = null; offSince = 0;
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
    if (st.off) return st; // tren başka hatta: seçilen hat boyunca ilerletmek uydurma olur
    const est = t - st.fixT > OUTAGE;
    if (est && st.mode === 'gps') {
      st.mode = 'tahmini';
      if (st.here) st.dwell = st.next === stops.length - 1 ? Infinity : Math.max(5, stops[st.next].dwell - (t - st.since));
    }
    while (dt > 1e-9) {
      const h = Math.min(1, dt); dt -= h;
      if (!est) { st.s = Math.min(r.len, st.s + st.v * h); continue; }
      const stop = stops[st.next], last = st.next === stops.length - 1;
      if (st.dwell > 0) {
        st.dwell -= h; st.v = 0;
        if (st.dwell <= 0 && !last) { served = st.next; st.next++; st.here = false; }
        continue;
      }
      if (st.s > stop.s + 1 && !last) { st.next++; continue; } // peronda durmadan geçilmiş
      resid *= Math.exp(-h / 12);
      const usual = profile.posAt(profile.timeAt(st.s) + h * st.k) - st.s;
      const d = Math.max(0, usual + resid * h);
      if (st.s + d >= stop.s - 1) {
        st.s = Math.max(st.s, stop.s); st.v = 0; resid = 0;
        st.dwell = last ? Infinity : Math.max(5, stop.dwell); st.here = true; st.since = t - dt;
        lag += 0.3 * stop.dwell + 5; // ne kadar duracağını bilmiyoruz: kalkınca hızla çarpılıp metreye döner
      } else { st.s += d; st.v = d / h; }
      base += 0.08 * d + 1.5 * h;
      st.sigma = base + lag * st.v;
    }
    return st;
  }

  function outside(f: Fix) {
    if ((f.acc ?? 0) > 100) return; // kaba konum hattın dışını kanıtlamaz
    offSince ||= f.t;
    if (st.off || f.t - offSince >= OFF_TIME) { st.off = { lon: f.lon, lat: f.lat }; st.v = Math.max(0, f.v ?? 0); st.here = false; }
  }

  /** Kaba konum: hat dışını, hızı ve durmayı kanıtlamaz. Yalnız tahmini, ikisinin belirsizliği oranında kendine çeker. */
  function rough(f: Fix): boolean {
    const key = `${f.lon},${f.lat}`, first = seen.get(key) ?? f.t, acc = f.acc ?? 0;
    seen.set(key, first);
    if (st.off) return false;
    const p = project(r, f.lon, f.lat);
    if (st.s !== null && st.mode !== 'gps' && f.t >= st.tick) {
      tick(f.t);
      // Garın kendi konumu gelmeyi sürdürüyorsa tren hâlâ duruyordur (en çok 10 dk)
      if (st.here && acc <= 150 && p.cross <= AT_STOP && Math.abs(p.s - stops[st.next].s) <= AT_STOP && f.t - st.since < 600) { st.dwell = Math.max(st.dwell, 10); return true; }
    }
    if (f.t - first > STALE) return false;
    const R = 1000 + 5 * Math.min(600, acc);
    if (p.cross > Math.max(1000, 1.5 * acc)) return false;
    if (st.s === null) {
      st.s = p.s; st.v = 0; st.mode = 'tahmini'; st.tick = f.t; st.fixT = f.t - OUTAGE - 1; st.sigma = base = R; lag = 0;
      place(p.s, Infinity, f.t);
      const i = stops.findIndex(x => Math.abs(x.s - p.s) <= 2 * AT_STOP);
      if (i >= 0) { st.next = i; st.here = true; st.since = f.t; st.dwell = i === stops.length - 1 ? Infinity : stops[i].dwell; }
      return true;
    }
    if (f.t < st.tick - STALE) return false;
    tick(f.t);
    if (st.mode === 'gps') return false;
    const P = st.sigma, gap = p.s - st.s;
    if (Math.abs(gap) > 3 * Math.hypot(P, R)) {
      // Tek uzak konum atlanır; birbirini tutan üç ayrı konum gelirse yanılan tahmindir
      far = far.filter(x => f.t - x.t < 300 && p.s - x.s > -R && p.s - x.s < (f.t - x.t) * MAX_SPEED + R);
      if (!far.some(x => x.s === p.s)) far.push({ s: p.s, t: f.t });
      if (far.length < 3) return false;
      served = -1; st.s = p.s; st.sigma = base = R;
    } else {
      const K = (P * P) / (P * P + R * R), s = st.s + K * gap;
      if (st.here && Math.abs(s - stops[st.next].s) < Math.max(2000, P)) return true; // durakta bekleyen tahmini yerinden oynatmaz
      if (st.here && s > st.s) served = st.next;
      // Kalkılan durağın gerisine dönülmez; yoksa aynı durakta yeniden beklenirdi
      st.s = Math.max(served >= 0 ? stops[served].s + 2 : 0, Math.min(r.len, s));
      st.sigma = base = Math.max(1000, P * Math.sqrt(1 - K));
    }
    far = []; lag = 0; st.here = false; st.dwell = 0;
    const at = st.s, i = stops.findIndex((x, j) => j > served && x.s > at - 1000), stop = stops[i < 0 ? stops.length - 1 : i];
    st.next = i < 0 ? stops.length - 1 : i;
    // Durağı bir iki yüz metre geçmiş görünmek geçtiğini göstermez: durakta sayılır
    if (at >= stop.s) { st.s = stop.s; st.v = 0; st.here = true; st.since = f.t; st.dwell = st.next === stops.length - 1 ? Infinity : stop.dwell; }
    return true;
  }

  function fix(f: Fix): boolean {
    if (isCoarse(f)) return rough(f);
    if (f.acc !== undefined && f.acc > 500) return false;
    if (st.s === null) {
      const p = project(r, f.lon, f.lat);
      if (p.cross > MAX_CROSS) { st.rejected++; outside(f); return false; }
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
      if (q.cross > MAX_CROSS) { bad = []; outside(f); return false; }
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
