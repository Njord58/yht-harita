// Yolculuk kaydı deposu (telefon). Her yolculuk bir klasör dosyasıdır; satır satır eklenir:
// ilk satır bilgi, sonrakiler { fixes, etas } parçaları. Uygulama kapansa da yazılan satırlar kalır.
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import type { EtaRow, FixRow, Recording } from './core/recording';

export type Meta = Omit<Recording, 'fixes' | 'etas'> & { end: number; count: number };
export const RECORDING = true;

const dir = () => { const d = new Directory(Paths.document, 'yolculuk'); if (!d.exists) d.create({ intermediates: true, idempotent: true }); return d; };
const file = (id: string) => new File(dir(), `${id}.jsonl`);
type Part = { fixes: FixRow[]; etas: EtaRow[] };

export async function createRecording(m: Meta): Promise<void> { file(m.id).write(`${JSON.stringify(m)}\n`); }
export async function append(m: Meta, fixes: FixRow[], etas: EtaRow[]): Promise<void> { file(m.id).write(`${JSON.stringify({ fixes, etas })}\n`, { append: true }); }

async function read(f: File): Promise<{ meta: Meta; parts: Part[] } | null> {
  const parts: Part[] = []; let meta: Meta | null = null;
  for (const line of (await f.text()).split('\n')) {
    if (!line) continue;
    try { const o = JSON.parse(line); if (!meta) meta = o as Meta; else parts.push(o as Part); } catch { /* yarım kalmış son satır */ }
  }
  if (!meta?.service) return null; // başı bozuk dosya listede yer almaz, dosya silinmez
  const last = parts[parts.length - 1]?.fixes.at(-1);
  return { meta: { ...meta, count: parts.reduce((a, p) => a + p.fixes.length, 0), end: last ? last[0] : meta.start }, parts };
}
export async function listRecordings(): Promise<Meta[]> {
  const all = await Promise.all(dir().list().filter((f): f is File => f instanceof File && f.name.endsWith('.jsonl')).map(read));
  return all.flatMap(x => (x ? [x.meta] : [])).sort((a, b) => b.start - a.start);
}
export async function removeRecording(id: string): Promise<void> { file(id).delete(); }
export async function shareRecording(id: string): Promise<void> {
  const x = await read(file(id));
  if (!x) return;
  const { end: _e, count: _c, ...head } = x.meta;
  const rec: Recording = { ...head, fixes: x.parts.flatMap(p => p.fixes), etas: x.parts.flatMap(p => p.etas) };
  const out = new File(Paths.cache, `yolculuk-${id}.txt`);
  out.write(JSON.stringify(rec));
  await shareAsync(out.uri, { mimeType: 'text/plain', dialogTitle: 'Yolculuk kaydı' });
}
