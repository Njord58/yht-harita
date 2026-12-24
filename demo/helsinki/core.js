// Takip çekirdeği. Arayüz, ağ veya harita bilmez; hem tarayıcıda hem testte çalışır.
// Konum tek sayıdır: hat boyunca ilerleme (metre).
(function (root) {
  const RAD = Math.PI / 180;

  // Enlem/boylamı yerel düzleme (metre) çevirir.
  const LAT0 = 60.5, KX = 111320 * Math.cos(LAT0 * RAD), KY = 111440;
  const xy = (lon, lat) => [lon * KX, lat * KY];

  // Rotayı aramaya hazırlar: metre koordinatları ve birikimli uzunluk.
  function prepare(route) {
    const P = route.pts.map(p => xy(p[0], p[1])), cum = [0];
    for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return Object.assign(route, { P, cum, len: cum[cum.length - 1] });
  }

  const segAt = (r, s) => {
    let a = 0, b = r.cum.length - 2;
    while (a < b) { const m = (a + b + 1) >> 1; if (r.cum[m] <= s) a = m; else b = m - 1; }
    return a;
  };

  // İlerlemeden enlem/boylama.
  function pointAt(r, s) {
    s = Math.max(0, Math.min(r.len, s));
    const i = segAt(r, s), t = (s - r.cum[i]) / (r.cum[i + 1] - r.cum[i] || 1), a = r.pts[i], b = r.pts[i + 1];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  // Noktayı [lo, hi] aralığındaki hatta izdüşürür.
  function project(r, lon, lat, lo = 0, hi = Infinity) {
    const [x, y] = xy(lon, lat);
    let best = null;
    for (let i = segAt(r, Math.max(0, lo)); i < r.P.length - 1 && r.cum[i] <= hi; i++) {
      const a = r.P[i], b = r.P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q));
      const cross = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
      if (!best || cross < best.cross) best = { s: r.cum[i] + Math.sqrt(q) * t, cross, x, y };
    }
    return best;
  }

  // Hattın yanından iki kez geçilen yerlerde (halka hatları) tüm yakın adayları verir.
  function candidates(r, lon, lat, maxCross) {
    const out = [];
    for (let lo = 0; lo < r.len; lo += 1000) {
      const p = project(r, lon, lat, lo, lo + 1000);
      if (p && p.cross <= maxCross && !out.some(o => Math.abs(o.s - p.s) < 1500 && o.cross <= p.cross)) out.push(p);
    }
    return out;
  }

  const paceAt = (r, s) => r.pace[Math.max(0, Math.min(r.pace.length - 1, Math.floor(s / r.bin)))]; // sn/m

  const OUTAGE = 9;        // bu kadar saniye ölçüm yoksa "tahmini" moduna geç
  const MAX_CROSS = 200;   // raydan bundan uzak ölçüm tren konumu değildir

  function createTracker(r, opt = {}) {
    const st = { s: null, v: 0, sigma: 30, mode: 'bekliyor', tick: null, fixT: null, k: 1, dwell: 0, next: 0, rejected: 0 };
    let first = null, bad = [], blind = 0;

    const nextStop = s => { const i = r.stops.findIndex(x => x.s > s + 60); return i < 0 ? r.stops.length - 1 : i; };

    function start(s, v, t) {
      Object.assign(st, { s, v, sigma: 30, mode: 'gps', tick: t, fixT: t, next: nextStop(s), dwell: 0, k: 1 });
      bad = []; blind = 0;
    }

    // Zamanı t'ye ilerletir. GPS'ten bağımsız çağrılır.
    function tick(t) {
      if (st.s == null) return st;
      let dt = Math.min(1800, t - st.tick);
      if (dt <= 0) return st;
      st.tick = t;
      const gone = t - st.fixT, est = gone > OUTAGE;
      if (est) st.mode = 'tahmini';
      while (dt > 0) {
        const h = Math.min(1, dt); dt -= h;
        const stop = r.stops[st.next];
        if (opt.constant) { st.s = Math.min(r.len, st.s + st.v * h); blind += st.v * h; continue; } // karşılaştırma: sabit hız
        if (st.dwell > 0) { // durakta bekliyor
          st.dwell -= h; st.v = 0;
          if (st.dwell <= 0 && st.next < r.stops.length - 1) st.next++;
          if (est) st.sigma += 2 * h;
          continue;
        }
        // Son ölçülen hızdan o noktanın olağan hızına yumuşak geçiş
        const usual = st.k / paceAt(r, st.s);
        if (est) st.v += (usual - st.v) * Math.min(1, h / 12);
        const d = st.v * h;
        if (est && stop && st.s + d >= stop.s - 5) {
          st.s = Math.min(r.len, Math.max(st.s, stop.s)); 
          let wait = stop.dwell;
          if (opt.depart && opt.depart[st.next]) wait = Math.max(wait, opt.depart[st.next] - t + dt); // tarifeden önce kalkmaz
          st.dwell = st.next === r.stops.length - 1 ? 1e9 : Math.max(5, wait);
        } else st.s = Math.min(r.len, st.s + d);
        if (est) st.sigma += .22 * d + 5 * h;
      }
      return st;
    }

    // Yeni ölçüm. true: kabul, false: ret.
    function fix(t, lon, lat, v) {
      if (st.s == null) { // ilk konum: hareket yönüyle uyuşan aday
        const c = candidates(r, lon, lat, MAX_CROSS);
        if (!c.length) { first = null; return false; }
        if (c.length === 1) { start(c[0].s, v, t); return true; }
        if (first && t > first.t) {
          for (const a of first.c) for (const b of c) {
            const d = b.s - a.s;
            if (d > 25 && d < (t - first.t) * 65 + 100) { start(b.s, v, t); return true; }
          }
          if (t - first.t < 40) return false;
        }
        first = { t, c };
        return false;
      }
      if (t <= st.fixT) return false;
      tick(t);
      const gate = Math.max(250, 3 * st.sigma + 150);
      const p = project(r, lon, lat, st.s - gate, st.s + gate);
      if (!p || p.cross > MAX_CROSS) {
        // Tek uçuk konum reddedilir; birbirini tutan 4 ölçüm gelirse takip yeniden kurulur.
        st.rejected++;
        const q = project(r, lon, lat);
        if (q.cross > MAX_CROSS) { bad = []; return false; }
        const l = bad[bad.length - 1];
        if (l && (q.s < l.s - 30 || q.s - l.s > (t - l.t) * 65 + 60)) bad = [];
        bad.push({ s: q.s, t });
        if (bad.length >= 4) start(q.s, v, t);
        return st.mode === 'gps' && st.fixT === t;
      }
      bad = [];
      const usual = 1 / paceAt(r, p.s);
      if (v > 8 && usual > 8) st.k += (Math.max(.75, Math.min(1.2, v / usual)) - st.k) * .04; // olağana göre tempo
      Object.assign(st, { s: p.s, v, sigma: 30, mode: 'gps', fixT: t, dwell: 0 });
      blind = 0;
      const n = nextStop(p.s), prev = r.stops[n - 1];
      st.next = prev && v < 1 && Math.abs(prev.s - p.s) < 150 ? n - 1 : n;
      return true;
    }

    // Her kalan durağa varış zamanı ve ± payı (saniye).
    function eta() {
      if (st.s == null) return [];
      const out = [];
      let t = st.tick, s = st.s, i = st.next, far = 0;
      const atStop = st.dwell > 0 || (st.v < 1 && Math.abs(r.stops[i].s - s) < 150);
      const leave = (j, t0, min) => { const w = Math.min(min, 1e6); let x = t0 + w; if (opt.depart && opt.depart[j]) x = Math.max(x, opt.depart[j]); return x; };
      if (atStop) {
        if (i === r.stops.length - 1) return [{ i, t, err: 0, here: true }];
        out.push({ i, t, err: 0, here: true });
        t = leave(i, t, st.dwell > 0 ? st.dwell : 10); s = r.stops[i].s; i++;
      }
      for (; i < r.stops.length; i++) {
        const goal = r.stops[i].s;
        while (s < goal) {
          const e = Math.min(goal, (Math.floor(s / r.bin) + 1) * r.bin + 1e-6), d = e - s;
          const k = 1 + (st.k - 1) * Math.exp(-far / 5000); // bugünkü tempo uzaktaki durağa daha az yansır
          t += d * paceAt(r, s) / k; far += d; s = e;
        }
        out.push({ i, t, err: 30 + .11 * (t - st.tick) + st.sigma * paceAt(r, st.s) });
        t = leave(i, t, r.stops[i].dwell);
      }
      return out;
    }

    return { state: st, tick, fix, eta };
  }

  root.Takip = { prepare, pointAt, project, candidates, paceAt, createTracker };
})(typeof globalThis !== 'undefined' ? globalThis : this);
