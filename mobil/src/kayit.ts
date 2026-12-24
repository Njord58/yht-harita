// Yolculuk kaydı deposu. Telefon uygulamasında henüz yok; web sürümü kayit.web.ts içinde.
import type { EtaRow, FixRow, Recording } from './core/recording';

export type Meta = Omit<Recording, 'fixes' | 'etas'> & { end: number; count: number };
export const RECORDING = false;
export async function createRecording(_: Meta): Promise<void> {}
export async function append(_m: Meta, _f: FixRow[], _e: EtaRow[]): Promise<void> {}
export async function listRecordings(): Promise<Meta[]> { return []; }
export async function removeRecording(_: string): Promise<void> {}
export async function shareRecording(_: string): Promise<void> {}
