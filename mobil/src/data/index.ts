import type { LineData } from '../core/geo.ts';
import altlik from './altlik.json';
import hat from './hat.json';

export const LINES = hat as unknown as Record<string, LineData>;
export type Base = {
  turkiye: number[][][]; komsu: number[][][]; gol: number[][][];
  il: number[][]; nehir: number[][]; ray: number[][];
  yer: [string, number, number, number, number][]; // ad, boylam, enlem, sıra, nüfus
  ilce: [string, number, number][];
  /** yapımı süren hatlar, yaklaşık güzergâh */ yapim: { id: string; ad: string; durum: string; km: number; cizgi: [number, number][] }[];
};
export const BASE = altlik as unknown as Base;
