// Yolculuk kaydı deposu (tarayıcı, IndexedDB). Kayıt parça parça yazılır: sayfa kapansa da son 10 saniye dışında kayıp olmaz.
import { surplus, type EtaRow, type FixRow, type Recording } from './core/recording';
import type { Meta } from './kayit';

export type { Meta };
export const RECORDING = typeof indexedDB !== 'undefined';

let db: Promise<IDBDatabase> | null = null;
const openDb = () => db ??= new Promise((ok, no) => {
  const q = indexedDB.open('demiryolu', 1);
  q.onupgradeneeded = () => { q.result.createObjectStore('yolculuk', { keyPath: 'id' }); q.result.createObjectStore('parca', { autoIncrement: true }).createIndex('id', 'id'); };
  q.onsuccess = () => ok(q.result); q.onerror = () => { db = null; no(q.error); };
});
async function run<T>(mode: IDBTransactionMode, f: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  const d = await openDb();
  return new Promise((ok, no) => {
    const t = d.transaction(['yolculuk', 'parca'], mode), q = f(t);
    t.oncomplete = () => ok(q ? q.result : undefined); t.onerror = () => no(t.error); t.onabort = () => no(t.error);
  });
}
export async function createRecording(m: Meta): Promise<void> {
  navigator.storage?.persist?.().catch(() => {}); // tarayıcı yer açmak için silmesin
  await run('readwrite', t => { t.objectStore('yolculuk').put(m); });
  try { for (const id of surplus((await listRecordings()).map(x => x.id))) await removeRecording(id); } catch { /* silinemezse kayıt yine sürer */ }
}
export const updateRecording = async (m: Meta): Promise<void> => { await run('readwrite', t => { t.objectStore('yolculuk').put(m); }); };
export const append = async (m: Meta, fixes: FixRow[], etas: EtaRow[]): Promise<void> => {
  await run('readwrite', t => { t.objectStore('parca').add({ id: m.id, fixes, etas }); t.objectStore('yolculuk').put(m); });
};
export const listRecordings = async (): Promise<Meta[]> => ((await run('readonly', t => t.objectStore('yolculuk').getAll())) as Meta[]).sort((a, b) => b.start - a.start);
export async function removeRecording(id: string): Promise<void> {
  await run('readwrite', t => {
    t.objectStore('yolculuk').delete(id);
    const q = t.objectStore('parca').index('id').openCursor(IDBKeyRange.only(id));
    q.onsuccess = () => { if (q.result) { q.result.delete(); q.result.continue(); } };
  });
}
export async function shareRecording(id: string): Promise<void> {
  const m = (await run('readonly', t => t.objectStore('yolculuk').get(id))) as Meta;
  const parts = (await run('readonly', t => t.objectStore('parca').index('id').getAll(id))) as { fixes: FixRow[]; etas: EtaRow[] }[];
  const { end: _e, count: _c, ...head } = m;
  const rec: Recording = { ...head, fixes: parts.flatMap(p => p.fixes), etas: parts.flatMap(p => p.etas) };
  const d = new Date(m.start * 1000), two = (n: number) => String(n).padStart(2, '0');
  const name = `yolculuk-${m.service}-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.txt`;
  const file = new File([JSON.stringify(rec)], name, { type: 'text/plain' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
