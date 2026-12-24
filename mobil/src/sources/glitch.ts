// Bozucu: herhangi bir kaynağın ölçümlerini bozar. Testlerde ve "bozuk GPS" denemesinde kullanılır.
import type { Fix } from '../core/tracker.ts';
import type { Source } from './types.ts';

export type Glitch =
  | { kind: 'outage'; from: number; to: number }                                   // ölçüm yok
  | { kind: 'jump'; from: number; to: number; dLon: number; dLat: number };        // konum başka yere sıçrar

export function applyGlitches(f: Fix, glitches: Glitch[]): Fix | null {
  let out: Fix = f;
  for (const g of glitches) {
    if (f.t < g.from || f.t > g.to) continue;
    if (g.kind === 'outage') return null;
    out = { ...out, lon: out.lon + g.dLon, lat: out.lat + g.dLat };
  }
  return out;
}

export function withGlitches(source: Source, glitches: Glitch[]): Source {
  return { ...source, start: (onFix, onError) => source.start(f => { const g = applyGlitches(f, glitches); if (g) onFix(g); }, onError) };
}
