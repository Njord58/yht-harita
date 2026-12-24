// Harita düzlemi: Mercator, merkez 35°D 39°K, birim ekvatorda metre. y aşağı doğru artar (ekran gibi).
const R = 6378137, RAD = Math.PI / 180;
const my = (lat: number) => R * Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const Y0 = my(39);

export const toWorld = (lon: number, lat: number): [number, number] => [(lon - 35) * RAD * R, Y0 - my(lat)];
export type Bounds = [number, number, number, number]; // x0, y0, x1, y1

export function boundsOf(lon: number[], lat: number[]): Bounds {
  const b: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < lon.length; i++) {
    const [x, y] = toWorld(lon[i], lat[i]);
    b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
  }
  return b;
}
export const TURKEY: Bounds = (() => { const a = toWorld(25.6, 42.2), b = toWorld(44.9, 35.8); return [a[0], a[1], b[0], b[1]]; })();
