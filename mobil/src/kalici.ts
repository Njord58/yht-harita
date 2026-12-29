// Süren yolculuğun küçük özeti (telefon). Uygulama kapanıp açılırsa kaldığı yerden sürer.
import { File, Paths } from 'expo-file-system';

const file = () => new File(Paths.document, 'suren.json');
export function saveText(x: string | null): void {
  try { const f = file(); if (x !== null) f.writeSync(x); else if (f.exists) f.delete(); } catch { /* saklanamazsa yolculuk yine sürer */ }
}
export function loadText(): string | null { try { const f = file(); return f.exists ? f.textSync() : null; } catch { return null; } }
