import type { Fix } from '../core/tracker.ts';

/** Konum kaynağı. Saat de kaynaktan gelir: benzetimde zaman hızlandırılabilir. */
export interface Source {
  now(): number; // saniye
  start(onFix: (f: Fix) => void, onError?: (message: string) => void): void;
  /** Arayüz döngüsünden çağrılır; benzetim ve kayıt kaynakları ölçümleri burada üretir. */
  poll(): void;
  /** Kilit ekranındaki bildirimi yeniler (yalnız telefonda). */
  notice?(title: string, body: string): void;
  stop(): void;
}
