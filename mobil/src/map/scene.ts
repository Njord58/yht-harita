// Veriyi bir kez Skia yollarına çevirir; sonra yalnız kamera değişir.
import { FillType, Skia, type SkPath } from '@shopify/react-native-skia';
import { buildRoute, decode, pointAt, type Route } from '../core/geo.ts';
import { BASE, LINES } from '../data';
import { STATIONS } from '../data/duraklar.ts';
import { toWorld } from './world.ts';

function polygons(list: number[][][]): SkPath {
  const b = Skia.PathBuilder.Make().setFillType(FillType.EvenOdd);
  for (const rings of list) for (const ring of rings) {
    const { lon, lat } = decode(ring);
    lon.forEach((x, i) => { const [X, Y] = toWorld(x, lat[i]); if (i) b.lineTo(X, Y); else b.moveTo(X, Y); });
    b.close();
  }
  return b.build();
}
function lines(list: { lon: number[]; lat: number[] }[]): SkPath {
  const b = Skia.PathBuilder.Make();
  for (const { lon, lat } of list) lon.forEach((x, i) => { const [X, Y] = toWorld(x, lat[i]); if (i) b.lineTo(X, Y); else b.moveTo(X, Y); });
  return b.build();
}
/** Güzergâhın [a, b] metre arası. */
export function slice(r: Route, a: number, b: number): { lon: number[]; lat: number[] } {
  const p = [pointAt(r, a)];
  for (let i = 0; i < r.cum.length; i++) if (r.cum[i] > a && r.cum[i] < b) p.push([r.lon[i], r.lat[i]]);
  p.push(pointAt(r, b));
  return { lon: p.map(q => q[0]), lat: p.map(q => q[1]) };
}
export const slicePath = (r: Route, a: number, b: number) => lines([slice(r, a, b)]);
export const tunnelPath = (r: Route) => lines(r.tunnels.map(t => slice(r, t[0], t[1])));

const whole = Object.keys(LINES).map(k => buildRoute(LINES, [{ line: k, from: 0, to: 1e9 }]));
export const LINE_ROUTES: Record<string, Route> = Object.fromEntries(Object.keys(LINES).map((k, i) => [k, whole[i]]));

export const STATION_POINTS = STATIONS.map(s => {
  const [lon, lat] = pointAt(LINE_ROUTES[s.line], s.m), [x, y] = toWorld(lon, lat);
  return { ...s, x, y };
});

export const SCENE = {
  komsu: polygons(BASE.komsu), turkiye: polygons(BASE.turkiye), gol: polygons(BASE.gol),
  il: lines(BASE.il.map(decode)), nehir: lines(BASE.nehir.map(decode)), ray: lines(BASE.ray.map(decode)),
  yapim: lines(BASE.yapim.map(y => ({ lon: y.cizgi.map(p => p[0]), lat: y.cizgi.map(p => p[1]) }))),
  yht: lines(whole), tunel: lines(whole.flatMap(r => r.tunnels.map(t => slice(r, t[0], t[1])))),
};
