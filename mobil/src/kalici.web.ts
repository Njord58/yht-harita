// Süren yolculuğun küçük özeti (tarayıcı). Sayfa yenilenirse ya da tarayıcı sekmeyi boşaltırsa kaldığı yerden sürer.
export function saveText(x: string | null): void {
  try { if (x === null) localStorage.removeItem('suren'); else localStorage.setItem('suren', x); } catch { /* gizli sekme */ }
}
export function loadText(): string | null { try { return localStorage.getItem('suren'); } catch { return null; } }
