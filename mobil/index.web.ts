// Tarayıcıda Skia'nın WebAssembly dosyası uygulamadan önce yüklenmeli.
import { registerRootComponent } from 'expo';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

const wasm = (globalThis as { __CANVASKIT_URL__?: string }).__CANVASKIT_URL__;
LoadSkiaWeb({ locateFile: (f: string) => wasm ?? f }).then(() => {
  // require: App ancak Skia hazır olunca çalışır, ayrı dosyaya bölünmez
  registerRootComponent(require('./src/App').default);
});
