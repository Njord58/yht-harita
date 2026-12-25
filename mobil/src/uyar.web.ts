// İniş uyarısı (tarayıcı): bip sesi ve destekleyen telefonda titreşim. Sayfa açıkken çalışır.
let audio: AudioContext | null = null;

/** Tarayıcı sesi ancak dokunuştan sonra açar; "GPS ile başla" düğmesinde çağrılır. */
export function prepareWarning(): void { try { audio ??= new AudioContext(); void audio.resume(); } catch { audio = null; } }
export function warn(_title: string, _body: string): void {
  try { navigator.vibrate?.([600, 300, 600, 300, 600]); } catch { /* titreşim yok */ }
  if (!audio) return;
  void audio.resume();
  for (let i = 0; i < 4; i++) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.45;
    o.frequency.value = 880; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.32);
  }
}
