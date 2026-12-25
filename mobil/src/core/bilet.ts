// Biletteki varış saati ve iniş uyarısı.
import type { Eta } from './eta.ts';

/** "14.05", "14:05" ya da "1405" → gece yarısından beri dakika. */
export function parseClock(x: string): number | null {
  const m = /^(\d{1,2})[.: ]?(\d{2})$/.exec(x.trim());
  return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
}

/** Tahmin biletteki saatten kaç saniye geç (eksi: erken). Gece yarısını aşan yolculukta en yakın gün sayılır. */
export function lateBy(t: number, minutes: number): number {
  const d = new Date(t * 1000), day = 86400, x = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() - minutes * 60;
  return ((x + day * 1.5) % day) - day / 2;
}

export const lateText = (s: number) => { const m = Math.round(Math.abs(s) / 60); return m === 0 ? 'Bilete göre zamanında' : `Bilete göre ${m} dk ${s > 0 ? 'geç' : 'erken'}`; };

export const WARN = 600; // inişten bu kadar önce uyarılır (sn)
/** İniş uyarısı şimdi verilmeli mi? Verilecekse kalan süreyi (sn) döndürür. */
export function warnNow(etas: Eta[], stop: number, now: number, done: boolean): number | null {
  const e = done ? undefined : etas.find(q => q.stop === stop);
  return e && !e.here && e.t - now <= WARN ? Math.max(0, e.t - now) : null;
}
