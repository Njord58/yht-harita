import { Canvas, createPicture, Picture, PaintStyle, Skia, StrokeCap, StrokeJoin, useFont, type SkPath } from '@shopify/react-native-skia';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { useAnimatedReaction, useDerivedValue, useSharedValue, withDecay, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { BASE } from '../data';
import { C } from '../theme';
import { placeLabels, type LabelItem, type Placed } from './labels';
import { SCENE, STATION_POINTS } from './scene';
import { toWorld, TURKEY, type Bounds } from './world';

const K_MIN = 1 / 9000, K_MAX = 1.8;

/** Trenin haritadaki hâli. cars: vagonların dünya koordinatları [x1, y1, x2, y2, …], baştan sona. */
export type TrainShape = { x: number; y: number; cars: number[]; /** tahminde trenin bulunabileceği hat parçası */ blur: SkPath | null };
/** Sefer seçilmeden gösterilen kendi konumun; r dünya biriminde doğruluk yarıçapı. */
export type MePoint = { x: number; y: number; r: number };
export type TripLayer = { all: SkPath; tunnels: SkPath; stops: string[] };
export type MapHandle = { fit(b: Bounds, animated?: boolean): void; zoom(f: number): void; scaleTo(k: number): void; go(x: number, y: number, k: number): void };

type Props = {
  train: SharedValue<TrainShape | null>;
  done: SharedValue<SkPath | null>;
  me: SharedValue<MePoint | null>;
  trip: TripLayer | null;
  follow: boolean;
  onPan(): void;
  onStation(id: string | null): void;
  selected: string | null;
  /** Panelin örttüğü alt boşluk; harita merkezi kalan alana göre ayarlanır. */
  bottom: number;
  handle: (h: MapHandle) => void;
};

const stroke = (color: string) => {
  const p = Skia.Paint();
  p.setStyle(PaintStyle.Stroke); p.setColor(Skia.Color(color)); p.setAntiAlias(true);
  p.setStrokeCap(StrokeCap.Round); p.setStrokeJoin(StrokeJoin.Round);
  return p;
};
const fill = (color: string) => { const p = Skia.Paint(); p.setColor(Skia.Color(color)); p.setAntiAlias(true); return p; };
const PAINT = {
  komsu: fill(C.komsu), turkiye: fill(C.kara), deniz: fill(C.deniz),
  il: stroke(C.il), kiyi: stroke(C.kiyi), nehir: stroke(C.nehir), ray: stroke(C.ray), kilif: stroke('#0F1920'), yht: stroke(C.yht), yhtSonuk: stroke(C.yhtSonuk),
  sefer: stroke(C.sefer), gecilen: stroke(C.gecilen), vagon: stroke('#FFFFFF'), tren: fill(C.sefer), beyaz: fill('#FFFFFF'), pay: stroke('rgba(255,180,60,0.32)'),
  durak: fill('#DDF5F4'), durakSefer: fill(C.sefer), koyu: fill('#0F1920'),
  yazi: fill(C.yazi), yer: fill('#7F929E'), ilce: fill('#647783'), yapim: stroke('#8FB4B5'), ben: fill(C.ben), benAlan: fill('rgba(90,170,255,0.18)'), hale: stroke('rgba(12,22,30,0.85)'),
};
PAINT.hale.setStrokeWidth(3);
PAINT.yapim.setStrokeCap(StrokeCap.Butt);
PAINT.vagon.setStrokeCap(StrokeCap.Butt); // vagon araları görünsün
const DENIZ = Skia.Color(C.deniz);
const FIRST: Bounds = TURKEY;

export function MapView({ train, done, me, trip, follow, onPan, onStation, selected, bottom, handle }: Props) {
  const w = useSharedValue(0), h = useSharedValue(0), pad = useSharedValue(bottom);
  const cx = useSharedValue((FIRST[0] + FIRST[2]) / 2), cy = useSharedValue((FIRST[1] + FIRST[3]) / 2), k = useSharedValue(1 / 5200);
  const box = useRef<ComponentRef<typeof View>>(null), size = useRef({ w: 0, h: 0 });
  const fontS = useFont(require('@expo-google-fonts/barlow/600SemiBold/Barlow_600SemiBold.ttf'), 14);
  const fontC = useFont(require('@expo-google-fonts/barlow/500Medium/Barlow_500Medium.ttf'), 12.5);

  const fontD = useFont(require('@expo-google-fonts/barlow/500Medium/Barlow_500Medium.ttf'), 11.5);

  useEffect(() => { pad.value = withTiming(bottom, { duration: 250 }); }, [bottom, pad]);

  const fit = useCallback((b: Bounds, animated = true) => {
    const { w: W, h: H } = size.current;
    if (!W) return;
    const kk = Math.max(K_MIN, Math.min(K_MAX, Math.min((W - 56) / (b[2] - b[0]), (H - bottom - 130) / (b[3] - b[1]))));
    const go = (v: number) => (animated ? withTiming(v, { duration: 600 }) : v);
    cx.value = go((b[0] + b[2]) / 2); cy.value = go((b[1] + b[3]) / 2); k.value = go(kk);
  }, [bottom, cx, cy, k]);
  const zoom = useCallback((f: number) => { k.value = withTiming(Math.max(K_MIN, Math.min(K_MAX, k.value * f)), { duration: 250 }); }, [k]);
  const scaleTo = useCallback((v: number) => { k.value = withTiming(v, { duration: 700 }); }, [k]);
  const go = useCallback((x: number, y: number, v: number) => { cx.value = withTiming(x, { duration: 700 }); cy.value = withTiming(y, { duration: 700 }); k.value = withTiming(v, { duration: 700 }); }, [cx, cy, k]);
  useEffect(() => handle({ fit, zoom, scaleTo, go }), [handle, fit, zoom, scaleTo, go]);

  // --- yazılar: yalnız yakınlık basamağı değişince yeniden yerleştirilir ---
  const [level, setLevel] = useState(Math.round(Math.log2(1 / 5200) * 3));
  useAnimatedReaction(() => Math.round(Math.log2(k.value) * 3), (a, b) => { if (a !== b) scheduleOnRN(setLevel, a); });
  const tripStops = trip?.stops;
  const items = useMemo<LabelItem[]>(() => {
    if (!fontS || !fontC || !fontD) return [];
    const width = (f: typeof fontS, t: string) => f.getGlyphWidths(f.getGlyphIDs(t)).reduce((a, b) => a + b, 0);
    const names = new Set(STATION_POINTS.map(s => s.ad));
    const st = STATION_POINTS.map(s => {
      const inTrip = tripStops?.includes(s.id) ?? false, off = tripStops !== undefined && !inTrip;
      return {
        id: s.id, text: s.ad, x: s.x, y: s.y, width: width(fontS, s.ad), station: true,
        rank: (s.id === selected ? -1 : inTrip ? 0 : 1) * 10 + (['halkali', 'ankara', 'sivas', 'konya', 'eskisehir'].includes(s.id) ? 0 : s.onem) + (off ? 5 : 0),
        minScale: s.id === selected || s.onem === 1 ? 0 : inTrip ? 1 / 2600 : 1 / 1700,
      };
    });
    const city = BASE.yer.filter(y => !names.has(y[0])).map(([ad, lon, lat, , pop], i) => {
      const [x, y] = toWorld(lon, lat);
      return { id: `yer${i}`, text: ad, x, y, width: width(fontC, ad), station: false, rank: 40 + i, minScale: pop > 900000 ? 0 : pop > 250000 ? 1 / 3000 : 1 / 1800 };
    });
    // İlçeler: yalnız yakında, boş kalan yere. Adını taşıyan istasyon ya da şehir varsa yinelenmez.
    const shown = new Set([...names, ...BASE.yer.map(y => y[0])]);
    const town = BASE.ilce.filter(y => !shown.has(y[0])).map(([ad, lon, lat], i) => {
      const [x, y] = toWorld(lon, lat);
      return { id: `ilce${i}`, text: ad, x, y, width: width(fontD, ad), station: false, town: true, rank: 500, minScale: 1 / 700 };
    });
    return [...st, ...city, ...town];
  }, [fontS, fontC, fontD, tripStops, selected]);
  const placed = useMemo(() => {
    const flat = (p: Placed) => ({ t: p.item.text, x: p.item.x, y: p.item.y, dx: p.dx, dy: p.dy, st: p.item.station, town: !!p.item.town });
    return placeLabels(items, 2 ** (level / 3)).map(flat);
  }, [items, level]);
  const dots = useMemo(() => {
    const kk = 2 ** (level / 3);
    return items.filter(i => i.station && kk >= i.minScale).map(i => ({ x: i.x, y: i.y, on: tripStops?.includes(i.id) ?? false, sel: i.id === selected }));
  }, [items, level, tripStops, selected]);

  const dash = useMemo(() => { const u = 2 ** (-level / 3); return Skia.PathEffect.MakeDash([7 * u, 5 * u], 0); }, [level]);

  // --- çizim ---
  const S = SCENE, P = PAINT;
  const picture = useDerivedValue(() => {
    const kk = k.value, W = w.value, H = h.value, z = Math.log2(kk * 6000), t = train.value;
    const ox = W / 2 - cx.value * kk, oy = (H - pad.value) / 2 - cy.value * kk;
    const line = Math.max(2, Math.min(7, 1.6 + z * 0.42)), px = 1 / kk;
    return createPicture(c => {
      c.drawColor(DENIZ);
      c.save(); c.translate(ox, oy); c.scale(kk, kk);
      c.drawPath(S.komsu, P.komsu); c.drawPath(S.turkiye, P.turkiye); c.drawPath(S.gol, P.deniz);
      P.kiyi.setStrokeWidth(px); c.drawPath(S.turkiye, P.kiyi);
      if (kk < 1 / 60) { // il sınırı ve nehirler kaba veri; çok yakında yanlış yeri gösterir
        P.nehir.setStrokeWidth(1.3 * px); c.drawPath(S.nehir, P.nehir);
        P.il.setStrokeWidth(px); c.drawPath(S.il, P.il);
      }
      if (kk < 1 / 120) { P.ray.setStrokeWidth(1.2 * px); c.drawPath(S.ray, P.ray); }
      if (!trip && kk < 1 / 200) { P.yapim.setPathEffect(dash); P.yapim.setStrokeWidth(line * 0.8 * px); c.drawPath(S.yapim, P.yapim); } // yaklaşık çizgi, yakında gösterilmez
      P.kilif.setStrokeWidth((line + 2.5) * px); c.drawPath(S.yht, P.kilif);
      const yp = trip ? P.yhtSonuk : P.yht;
      yp.setStrokeWidth(line * px); c.drawPath(S.yht, yp);
      // Tünel: içi boş çizgi
      P.kilif.setStrokeWidth(line * 0.45 * px); if (z > 1.5) c.drawPath(S.tunel, P.kilif);
      if (trip) {
        P.kilif.setStrokeWidth((line + 4) * px); c.drawPath(trip.all, P.kilif);
        P.sefer.setStrokeWidth((line + 1) * px); c.drawPath(trip.all, P.sefer);
        if (done.value) { P.gecilen.setStrokeWidth((line + 1) * px); c.drawPath(done.value, P.gecilen); }
        P.kilif.setStrokeWidth((line + 1) * 0.45 * px); if (z > 1.5) c.drawPath(trip.tunnels, P.kilif);
      }
      if (t?.blur) { P.pay.setStrokeWidth((line + 14) * px); c.drawPath(t.blur, P.pay); }
      c.restore();

      const r = Math.max(2.4, Math.min(6, line * 0.95));
      for (const d of dots) {
        const X = d.x * kk + ox, Y = d.y * kk + oy;
        if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue;
        const q = d.sel ? r + 2.5 : r;
        c.drawCircle(X, Y, q + 1.8, P.koyu); c.drawCircle(X, Y, q, d.on ? P.durakSefer : P.durak); c.drawCircle(X, Y, q * 0.45, P.koyu);
      }
      if (fontS && fontC && fontD) for (const l of placed) {
        const X = l.x * kk + ox + l.dx, Y = l.y * kk + oy + l.dy;
        if (X < -160 || X > W + 20 || Y < -20 || Y > H + 20) continue;
        const f = l.st ? fontS : l.town ? fontD : fontC;
        c.drawText(l.t, X, Y, P.hale, f); c.drawText(l.t, X, Y, l.st ? P.yazi : l.town ? P.ilce : P.yer, f);
      }
      const m = me.value;
      if (m && !trip) {
        const X = m.x * kk + ox, Y = m.y * kk + oy;
        c.drawCircle(X, Y, Math.max(14, m.r * kk), P.benAlan); c.drawCircle(X, Y, 9, P.beyaz); c.drawCircle(X, Y, 6.5, P.ben);
      }
      if (t) {
        if (kk > 1 / 9 && t.cars.length) {
          // Yakında tren gerçek boyuyla, vagon vagon çizilir
          const cw = Math.max(6, 3.2 * 1.29 * kk); // Mercator: 1/cos(39°)
          for (const [p, e] of [[P.kilif, 3.5], [P.vagon, 0]] as const) {
            p.setStrokeWidth(cw + e);
            for (let i = 0; i < t.cars.length; i += 4) c.drawLine(t.cars[i] * kk + ox, t.cars[i + 1] * kk + oy, t.cars[i + 2] * kk + ox, t.cars[i + 3] * kk + oy, p);
          }
          c.drawCircle(t.cars[0] * kk + ox, t.cars[1] * kk + oy, cw * 0.42, P.tren);
        } else {
          const X = t.x * kk + ox, Y = t.y * kk + oy;
          c.drawCircle(X, Y, 11, P.koyu); c.drawCircle(X, Y, 9, P.beyaz); c.drawCircle(X, Y, 6, P.tren);
        }
      }
    });
  }, [trip, placed, dots, dash, fontS, fontC, fontD]);

  // --- hareketler ---
  const followed = useSharedValue(follow);
  useEffect(() => { followed.value = follow; }, [follow, followed]);
  useAnimatedReaction(() => train.value, (t, old) => {
    if (!t || !followed.value) return;
    // Trenin kat ettiği yol aynen eklenir, yalnız aradaki fark yumuşakça kapanır: hızlı trende de geride kalmaz
    const dx = old ? t.x - old.x : 0, dy = old ? t.y - old.y : 0;
    cx.value += dx + (t.x - cx.value - dx) * 0.12; cy.value += dy + (t.y - cy.value - dy) * 0.12;
  });
  const px0 = useSharedValue(0), py0 = useSharedValue(0), k0 = useSharedValue(1);
  const pan = usePanGesture({
    maxPointers: 2, minDistance: 4,
    onActivate: () => { 'worklet'; px0.value = 0; py0.value = 0; scheduleOnRN(onPan); },
    onUpdate: e => {
      'worklet';
      cx.value -= (e.translationX - px0.value) / k.value; cy.value -= (e.translationY - py0.value) / k.value;
      px0.value = e.translationX; py0.value = e.translationY;
    },
    onDeactivate: e => {
      'worklet';
      if (Math.hypot(e.velocityX, e.velocityY) < 120) return;
      cx.value = withDecay({ velocity: -e.velocityX / k.value, deceleration: 0.996 });
      cy.value = withDecay({ velocity: -e.velocityY / k.value, deceleration: 0.996 });
    },
  });
  const pinch = usePinchGesture({
    onActivate: () => { 'worklet'; k0.value = k.value; },
    onUpdate: e => {
      'worklet';
      const old = k.value, kk = Math.max(K_MIN, Math.min(K_MAX, k0.value * e.scale));
      if (!followed.value) { // parmakların altındaki yer sabit kalır
        cx.value += (e.focalX - w.value / 2) * (1 / old - 1 / kk);
        cy.value += (e.focalY - (h.value - pad.value) / 2) * (1 / old - 1 / kk);
      }
      k.value = kk;
    },
  });
  const pick = useCallback((x: number, y: number) => {
    const kk = k.value; let best: string | null = null, bd = 26;
    for (const s of STATION_POINTS) {
      if (kk < 1 / 1700 && s.onem === 2 && !tripStops?.includes(s.id)) continue;
      const d = Math.hypot((s.x - cx.value) * kk + w.value / 2 - x, (s.y - cy.value) * kk + (h.value - pad.value) / 2 - y);
      if (d < bd) { bd = d; best = s.id; }
    }
    onStation(best);
  }, [k, cx, cy, w, h, pad, onStation, tripStops]);
  const tap = useTapGesture({ onActivate: e => { 'worklet'; scheduleOnRN(pick, e.x, e.y); } });
  const gesture = useSimultaneousGestures(pan, pinch, tap);

  // Tarayıcıda fare tekerleği
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = box.current as unknown as HTMLElement | null;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const q = el!.getBoundingClientRect(), old = k.value, kk = Math.max(K_MIN, Math.min(K_MAX, old * Math.exp(-e.deltaY * 0.0016)));
      if (!followed.value) {
        cx.value += (e.clientX - q.left - w.value / 2) * (1 / old - 1 / kk);
        cy.value += (e.clientY - q.top - (h.value - pad.value) / 2) * (1 / old - 1 / kk);
      }
      k.value = kk;
    };
    el?.addEventListener('wheel', wheel, { passive: false });
    return () => el?.removeEventListener('wheel', wheel);
  }, [cx, cy, k, w, h, pad, followed]);

  return (
    <GestureDetector gesture={gesture}>
      <View ref={box} style={StyleSheet.absoluteFill} collapsable={false} accessibilityLabel="Demiryolu haritası"
        onLayout={e => {
          const { width, height } = e.nativeEvent.layout, first = !size.current.w;
          size.current = { w: width, h: height }; w.value = width; h.value = height;
          if (first) fit(FIRST, false);
        }}>
        <Canvas style={StyleSheet.absoluteFill}><Picture picture={picture} /></Canvas>
      </View>
    </GestureDetector>
  );
}
