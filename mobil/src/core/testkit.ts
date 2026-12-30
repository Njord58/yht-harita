// Testlerin ortak kurulumu.
import fs from 'node:fs';
import { openService, reverseService, SERVICES } from '../data/seferler.ts';
import { TRAINS } from '../data/trenler.ts';
import type { LineData } from './geo.ts';
import { buildProfile } from './speedProfile.ts';

export const LINES: Record<string, LineData> = JSON.parse(fs.readFileSync(new URL('../data/hat.json', import.meta.url), 'utf8'));

export function open(id: string, back = false, train = 'ht80000', only?: string[]) {
  const s = SERVICES.find(x => x.id === id)!;
  const o = openService(LINES, back ? reverseService(s) : s, only);
  return { ...o, profile: buildProfile(o.route, o.stops, TRAINS[train], o.restrictions, o.paces) };
}
/** Dizinin p. yüzdeliği. */
export const pct = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
