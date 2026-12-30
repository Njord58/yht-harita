// Yolculuğu yürütür: kaynak → takip → tahmin. Ekrana saniyede 2 kez özet, haritaya her karede konum verir.
import type { SkPath } from '@shopify/react-native-skia';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { warnNow } from './core/bilet';
import { estimate, type Eta } from './core/eta';
import { inTunnel, pointAt } from './core/geo';
import { buildProfile } from './core/speedProfile';
import { clock, span } from './core/format';
import { toRow, type EtaRow, type FixRow } from './core/recording';
import { createTracker, isCoarse, type Mode, type TrackerState } from './core/tracker';
import { LINES } from './data';
import { matchServices, openService, reverseService, SERVICES, type Match, type OpenService } from './data/seferler';
import { TRAINS } from './data/trenler';
import { append, createRecording, updateRecording, RECORDING, type Meta } from './kayit';
import { loadText, saveText } from './kalici';
import type { TrainShape, TripLayer } from './map/MapView';
import { slicePath, tunnelPath } from './map/scene';
import { toWorld } from './map/world';
import { createGpsSource } from './sources/gps';
import { createSimulatedSource, createTrain } from './sources/simulated';
import { warn } from './uyar';

export type TripConfig = {
  service: string; back: boolean; train: string; stops: string[]; source: 'gps' | 'sahte'; seed: number;
  /** inilecek durak */ getOff: string; /** biletteki varış saati, gece yarısından beri dakika */ ticket: number | null;
  /** yarım kalan yolculuk */ resume?: { meta: Meta | null; k: number; warned: boolean; /** yolda ayar değişti: takip buradan sürer */ at?: { state: TrackerState; now: number } };
};
export type Snapshot = {
  now: number; mode: Mode; s: number; v: number; next: number; atStop: boolean; tunnel: boolean; etas: Eta[];
  /** GPS seçilen hattın dışını gösteriyor; o yere uyan seferler */ off: Match[] | null;
  /** İniş uyarısı verildi */ warned: boolean;
  /** Son GPS ölçümünden bu yana geçen süre (sn) */ silent: number;
};
export type Ahead = { text: string } | null;

export const serviceOf = (id: string, back: boolean) => { const s = SERVICES.find(x => x.id === id)!; return back ? reverseService(s) : s; };

const RESUME = 1800; // bundan eski yarım yolculuk sürdürülmez (sn)
/** Uygulama yolculuk sürerken kapandıysa ayarını geri verir. */
export function interrupted(): TripConfig | null {
  try {
    const x = JSON.parse(loadText() ?? 'null') as { config: TripConfig; meta: Meta | null; k: number; at: number; warned?: boolean } | null;
    if (!x || Date.now() / 1000 - x.at > RESUME) return null;
    const svc = SERVICES.find(s => s.id === x.config.service);
    if (!svc || !TRAINS[x.config.train] || x.config.stops.length < 2 || !x.config.stops.every(id => svc.stops.includes(id)) || !x.config.stops.includes(x.config.getOff)) return null;
    return { ...x.config, resume: { meta: x.meta, k: x.k, warned: !!x.warned } };
  } catch { return null; }
}

export function useTrip(config: TripConfig | null, speed: number, onReverse: () => void) {
  const train = useSharedValue<TrainShape | null>(null), done = useSharedValue<SkPath | null>(null);
  const [last, setSnap] = useState<(Snapshot & { of: unknown }) | null>(null), [error, setError] = useState<string | null>(null), [recording, setRecording] = useState<'yok' | 'acik' | 'hata'>('yok');
  const rate = useRef(speed); rate.current = speed;
  const flip = useRef(onReverse); flip.current = onReverse;
  const live = useRef<(() => TripConfig['resume']) | null>(null);

  const trip = useMemo(() => {
    if (!config) return null;
    const o: OpenService = openService(LINES, serviceOf(config.service, config.back), config.stops);
    const model = TRAINS[config.train];
    const skipped = openService(LINES, serviceOf(config.service, config.back)).stops.filter(x => !config.stops.includes(x.id));
    return { ...o, model, skipped, profile: buildProfile(o.route, o.stops, model, o.restrictions, o.paces) };
  }, [config]);
  const snap = last && last.of === trip ? last : null; // durak listesi değişince eski görüntünün durak numaraları yenisine uymaz
  const layer = useMemo<TripLayer | null>(() => trip && { all: slicePath(trip.route, 0, trip.route.len), tunnels: tunnelPath(trip.route), stops: trip.stops.map(s => s.id) }, [trip]);

  useEffect(() => {
    setSnap(null); setError(null); setRecording(config?.resume?.at && config.resume.meta ? 'acik' : 'yok'); train.value = null; done.value = null;
    if (!trip || !config) { saveText(null); return; }
    const { route, stops, profile, model } = trip, tracker = createTracker(route, stops, profile, config.resume?.k, config.resume?.at?.state), at = config.resume?.at;
    const source = config.source === 'gps' ? createGpsSource() : createSimulatedSource(createTrain(route, stops, profile, config.seed, at?.state.s ?? stops[0].s), () => rate.current);
    if (at) { const gap = source.now() - at.now, st = tracker.state; if (config.source === 'sahte') { st.tick += gap; st.fixT += gap; st.since += gap; } }
    let raf = 0, shown: number | null = null, lastSnap = 0, lastDone = -1e9, alive = true;

    // Gerçek yolculuk kendiliğinden kaydedilir: ham ölçümler ve dakikada bir ekrandaki tahmin
    const rec = config.source === 'gps' && RECORDING, start = Date.now() / 1000;
    const meta: Meta = config.resume?.meta ? { ...config.resume.meta } : { surum: 1, id: `${Math.round(start)}-${config.service}`, service: config.service, back: config.back, train: config.train, stops: config.stops, start, end: start, count: 0 };
    let fixes: FixRow[] = [], shownEtas: EtaRow[] = [], lastEta = 0, lastWrite = start, created = !!config.resume?.meta, changed = created && !!at;
    const flush = () => {
      if (!rec || !fixes.length) return;
      const f = fixes, e = shownEtas;
      fixes = []; shownEtas = []; lastWrite = Date.now() / 1000; meta.end = f[f.length - 1][0]; meta.count += f.length;
      const m = { ...meta }, first = !created, again = changed;
      created = true; changed = false;
      (first ? createRecording(m) : again ? updateRecording(m) : Promise.resolve()).then(() => append(m, f, e)).then(() => { if (alive) setRecording('acik'); }, () => { if (alive) setRecording('hata'); });
    };
    // Sayfa yenilenir ya da uygulama kapanırsa yolculuk buradan sürer
    let lastSave = 0, warned = !!config.resume?.warned;
    const getOff = stops.findIndex(q => q.id === config.getOff);
    const save = () => {
      if (config.source !== 'gps') return;
      lastSave = Date.now() / 1000;
      const { resume: _r, ...plain } = config;
      saveText(JSON.stringify({ config: plain, meta: created ? meta : null, k: Math.round(tracker.state.k * 1000) / 1000, at: lastSave, warned }));
    };
    save();
    live.current = () => { flush(); return { meta: created ? { ...meta } : null, k: tracker.state.k, warned, at: { state: { ...tracker.state }, now: source.now() } }; };
    // Son yarım saatte görülen yerler: sefer yanlış seçildiyse doğrusu bunlardan bulunur
    let trail: { t: number; lon: number; lat: number }[] = [], matches: Match[] | null = null, lastMatch = 0;
    const look = () => {
      const o = tracker.state.off, now = Date.now() / 1000;
      if (!o) { matches = null; return; }
      if (matches && now - lastMatch < 30) return;
      lastMatch = now; matches = matchServices(LINES, [...trail, o], config.service);
    };
    const hidden = AppState.addEventListener('change', st => { if (st !== 'active') { flush(); save(); } });

    // Arka planda ekran döngüsü durur; kayıt ve bildirim bu yüzden ölçüm geldikçe de yürütülür
    let lastNotice = 0, noticeStop = -1;
    const housekeep = (now: number): Eta[] => {
      const st = tracker.state;
      if (rec && Date.now() / 1000 - lastWrite > 10) flush();
      if (Date.now() / 1000 - lastSave > 10) save();
      look();
      if (st.off && source.notice && now - lastNotice >= 60) { lastNotice = now; noticeStop = -2; source.notice('Seçtiğin hatta değilsin', 'Doğru seferi seçmek için uygulamayı aç.'); }
      if (st.s === null || st.off) return [];
      const s = st.s, etas = estimate(st, stops, profile);
      if (rec && now - lastEta >= 60) {
        lastEta = now;
        shownEtas.push([Math.round(now), Math.round(s), st.mode, Math.round(st.k * 1000) / 1000, etas.filter(e => !e.here).map(e => [stops[e.stop].id, Math.round(e.t), Math.round(e.err)])]);
      }
      const left = warnNow(etas, getOff, now, warned);
      if (left !== null) { warned = true; save(); warn(`${stops[getOff].ad} durağına ${span(left)} kaldı`, 'İnmek için hazırlan.'); }
      const e = etas.find(q => !q.here);
      if (source.notice && (now - lastNotice >= 60 || (e?.stop ?? -1) !== noticeStop)) {
        lastNotice = now; noticeStop = e?.stop ?? -1;
        if (e) source.notice(`${stops[e.stop].ad}, varış ${clock(e.t)}`, `${span(e.t - now)}, ${((stops[e.stop].s - s) / 1000).toFixed(0)} km kaldı`);
        else source.notice('Yolculuk bitti', `${stops[stops.length - 1].ad} durağındasın. Kaydı kapatmayı unutma.`);
      }
      return etas;
    };

    source.start(f => {
      // Hat üstünde hiç görülmediyse kaydedilmez: evde açılan ekran kayıt üretmesin
      if (!alive) return;
      if (!isCoarse(f) && (f.acc ?? 0) <= 100 && f.t - (trail[trail.length - 1]?.t ?? 0) >= 20) trail = [...trail.slice(-89), { t: f.t, lon: f.lon, lat: f.lat }];
      if (!(tracker.fix(f) || tracker.state.s !== null)) return;
      if (rec) fixes.push(toRow(f));
      if (AppState.currentState !== 'active') housekeep(f.t);
      else setError(null);
    }, m => { if (alive) setError(m); });

    const frame = () => {
      if (rec && Date.now() / 1000 - lastWrite > 10) flush();
      raf = requestAnimationFrame(frame);
      source.poll();
      const now = source.now(), st = tracker.tick(now), real = Date.now();
      if (st.off) {
        const [x, y] = toWorld(st.off.lon, st.off.lat);
        shown = null; train.value = { x, y, cars: [], blur: null };
      } else if (st.s !== null) {
        // Düzeltmeler ekranda sıçrama değil kısa bir kayma olarak görünür
        shown = shown === null || Math.abs(st.s - shown) > 3000 ? st.s : shown + (st.s - shown) * 0.12;
        const [x, y] = toWorld(...pointAt(route, shown)), cars: number[] = [], len = model.boy / model.vagon;
        for (let i = 0; i < model.vagon; i++) {
          const a = shown - i * len - 1.5, b = shown - (i + 1) * len + 1.5;
          if (b < 0) break;
          cars.push(...toWorld(...pointAt(route, a)), ...toWorld(...pointAt(route, b)));
        }
        train.value = { x, y, cars, blur: st.mode === 'tahmini' ? slicePath(route, Math.max(0, shown - 2 * st.sigma), Math.min(route.len, shown + 2 * st.sigma)) : null };
        if (Math.abs(shown - lastDone) > 40 && shown > 1) { lastDone = shown; done.value = slicePath(route, 0, shown); }
      }
      if (real - lastSnap > 500) {
        lastSnap = real;
        const s = st.s ?? 0, etas = housekeep(now);
        setSnap({
          of: trip, now, mode: st.mode, s, v: st.v, next: st.next, tunnel: st.s !== null && inTunnel(route, s), silent: now - st.fixT,
          atStop: st.s !== null && st.here, etas, off: st.off ? matches ?? [] : null, warned,
        });
        if (st.reverse) flip.current();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { flush(); live.current = null; hidden.remove(); alive = false; cancelAnimationFrame(raf); source.stop(); };
  }, [trip, config, train, done]);

  /** Önümüzdeki yavaşlama nedeni. */
  const ahead = useCallback((s: number): Ahead => {
    if (!trip) return null;
    const km = (m: number) => (m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
    const q = trip.restrictions.find(r => s >= r.from && s <= r.to);
    if (q) return { text: `Geçici kısıt: ${q.kmh} km/sa, ${km(q.to - s)} km sürer` };
    const cur = trip.route.limits.find(l => s >= l[0] && s < l[1]), next = trip.route.limits.find(l => l[0] > s && l[0] - s < 15000 && cur && l[2] < cur[2] - 25);
    const t = trip.route.tunnels.find(x => s >= x[0] && s <= x[1]);
    if (t) return { text: `Tüneldesin, çıkışa ${km(t[1] - s)} km` };
    if (next) return { text: `${km(next[0] - s)} km sonra hız ${next[2]} km/sa’ye iniyor` };
    const u = trip.route.tunnels.find(x => x[0] > s && x[0] - s < 10000);
    if (u) return { text: `${km(u[0] - s)} km sonra tünel, ${km(u[1] - u[0])} km` };
    return cur ? { text: `Bu kesimde sınır ${cur[2]} km/sa` } : null;
  }, [trip]);

  /** Yolculuk sürerken tren ya da durak listesi değişince yeni ayar; takip ve kayıt kaldığı yerden sürer. */
  const adjust = useCallback((c: TripConfig, change: Partial<Pick<TripConfig, 'train' | 'stops' | 'getOff'>>): TripConfig => {
    const next = { ...c, ...change }, r = live.current?.();
    return { ...next, resume: r && { ...r, meta: r.meta && { ...r.meta, train: next.train, stops: next.stops } } };
  }, []);

  return { trip, layer, train, done, snap, error, ahead, recording, adjust };
}
