// Yolculuk kaydı deposu (telefon). Her yolculuk bir klasör dosyasıdır; satır satır eklenir:
// ilk satır bilgi, sonrakiler { fixes, etas } parçaları. Uygulama kapansa da yazılan satırlar kalır.
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { guessHead, surplus, type EtaRow, type FixRow, type Recording } from './core/recording';
import { SERVICES } from './data/seferler';

export type Meta = Omit<Recording, 'fixes' | 'etas'> & { end: number; count: number };
export const RECORDING = true;

const dir = () => { const d = new Directory(Paths.document, 'yolculuk'); if (!d.exists) d.create({ intermediates: true, idempotent: true }); return d; };
const file = (id: string) => new File(dir(), `${id}.jsonl`);
const files = () => dir().list().filter((f): f is File => f instanceof File && f.name.endsWith('.jsonl')), idOf = (f: File) => f.name.replace(/\.jsonl$/, '');
type Part = { fixes: FixRow[]; etas: EtaRow[] };

// writeSync şart: write arka planda yazar. Bilgi satırı ile ilk parça yarışınca bilgi satırı kaybolmuş, liste bu dosyada çökmüştü.
export async function createRecording(m: Meta): Promise<void> {
  file(m.id).writeSync(`${JSON.stringify(m)}\n`);
  try { for (const id of surplus(files().map(idOf))) file(id).delete(); } catch { /* silinemezse kayıt yine sürer */ }
}
/** Yolda tren ya da durak listesi değişti: yeni bilgi satırı eklenir, okurken sonuncusu geçerlidir. */
export async function updateRecording(m: Meta): Promise<void> { file(m.id).writeSync(`${JSON.stringify(m)}\n`, { append: true }); }
export async function append(m: Meta, fixes: FixRow[], etas: EtaRow[]): Promise<void> { file(m.id).writeSync(`${JSON.stringify({ fixes, etas })}\n`, { append: true }); }

async function read(f: File): Promise<{ meta: Meta; parts: Part[] } | null> {
  const parts: Part[] = []; let meta: Omit<Meta, 'end' | 'count'> | null = null;
  for (const line of (await f.text()).split('\n')) {
    if (!line) continue;
    try { const o = JSON.parse(line) as Meta | Part; if ('fixes' in o) parts.push(o); else if (o.service) meta = o; } catch { /* yarım kalmış son satır */ }
  }
  if (!SERVICES.some(s => s.id === meta?.service)) meta = guessHead(idOf(f), parts.flatMap(p => p.etas), SERVICES);
  if (!meta) return null; // okunamayan dosya listede yer almaz, dosya silinmez
  const last = parts[parts.length - 1]?.fixes.at(-1);
  return { meta: { ...meta, count: parts.reduce((a, p) => a + p.fixes.length, 0), end: last ? last[0] : meta.start }, parts };
}
export async function listRecordings(): Promise<Meta[]> {
  const all = await Promise.all(files().map(read));
  return all.flatMap(x => (x ? [x.meta] : [])).sort((a, b) => b.start - a.start);
}
export async function removeRecording(id: string): Promise<void> { file(id).delete(); }
export async function shareRecording(id: string): Promise<void> {
  const x = await read(file(id));
  if (!x) return;
  const { end: _e, count: _c, ...head } = x.meta;
  const rec: Recording = { ...head, fixes: x.parts.flatMap(p => p.fixes), etas: x.parts.flatMap(p => p.etas) };
  const out = new File(Paths.cache, `yolculuk-${id}.txt`);
  out.writeSync(JSON.stringify(rec));
  await shareAsync(out.uri, { mimeType: 'text/plain', dialogTitle: 'Yolculuk kaydı' });
}
