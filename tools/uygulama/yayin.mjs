// Web çıktısını yayın klasörüne hazırlar: node tools/uygulama/yayin.mjs mobil/dist uygulama
// Bütün yollar görelidir; klasör hangi adreste dursa çalışır. Jekyll `_` ile başlayanları ve node_modules'u
// yayınlamadığı için dosyalar düz adlarla kopyalanır. Klasör her seferinde baştan yazılır.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const [dist, out] = process.argv.slice(2), root = path.dirname(path.dirname(path.dirname(new URL(import.meta.url).pathname)));
const dir = path.join(dist, '_expo/static/js/web'), files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
if (files.length !== 1) throw new Error(`Tek JS dosyası bekleniyordu: ${files}`);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const hash = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 10), list = [];
const put = (name, data) => { fs.writeFileSync(path.join(out, name), data); list.push(name); };

let js = fs.readFileSync(path.join(dir, files[0]), 'utf8');
js = js.replace(/"(\/assets\/[^"]+\/([^"/]+)\.[0-9a-f]{32}\.(ttf|jpg))"/g, (_, u, n, e) => { if (!list.includes(`${n}.${e}`)) put(`${n}.${e}`, fs.readFileSync(path.join(dist, u))); return `"./${n}.${e}"`; });
if (js.includes('"/assets/')) throw new Error('Kopyalanmayan dosya kaldı');
const app = `app-${hash(js)}.js`; put(app, js);
put('canvaskit.wasm', fs.readFileSync(path.join(dist, 'canvaskit.wasm')));
put('barlow-lisans.txt', fs.readFileSync(path.join(root, 'mobil/node_modules/@expo-google-fonts/barlow/LICENSE_FONT')));
// Tarayıcılar simgeyi adresine göre saklar; içerik değişince ad da değişsin ki eskisi kalmasın
const resim = (ad, dosya) => { const b = fs.readFileSync(path.join(root, 'mobil/assets', dosya)), n = `${ad}-${hash(b)}.png`; put(n, b); return n; };
const simge = resim('simge', 'icon.png'), sekme = resim('sekme', 'favicon.png');
put('manifest.webmanifest', JSON.stringify({ name: 'Temirka', short_name: 'Temirka', lang: 'tr', start_url: './', scope: './', display: 'standalone', orientation: 'portrait', background_color: '#0C1A24', theme_color: '#0C1A24', icons: [{ src: simge, sizes: '1024x1024', type: 'image/png', purpose: 'any' }, { src: simge, sizes: '1024x1024', type: 'image/png', purpose: 'maskable' }] }));
put('index.html', `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><title>Temirka</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Hızlı tren haritası ve varış tahmini"><meta name="theme-color" content="#0C1A24">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Temirka"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="${sekme}"><link rel="apple-touch-icon" href="${simge}">
<style>html{background:#0C1A24}html,body,#root{height:100%;margin:0}body{overflow:hidden;overscroll-behavior:none}#root{display:flex}#acilis{position:fixed;inset:0;display:grid;place-items:center;color:#9BACB7;font:16px system-ui;z-index:-1;text-align:center}#acilis img{display:block;margin:0 auto 16px;border-radius:22px}body:has(#root>*) #acilis{display:none}</style></head>
<body><div id="acilis"><div><img src="${simge}" alt="" width="96" height="96">Temirka açılıyor</div></div><noscript>Bu sayfa için JavaScript gerekli.</noscript><div id="root"></div>
<script src="${app}" defer></script>
<script>if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})</script>
</body></html>
`);
const version = hash(list.map(f => hash(fs.readFileSync(path.join(out, f)))).join());
fs.writeFileSync(path.join(out, 'sw.js'), `// Üretilmiş dosya. İlk açılıştan sonra uygulama internetsiz çalışır.
const AD = 'demiryolu-${version}', DOSYALAR = ${JSON.stringify(['./', ...list])};
self.addEventListener('install', e => { e.waitUntil(caches.open(AD).then(c => c.addAll(DOSYALAR.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('demiryolu-') && x !== AD).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const yaz = r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(AD).then(c => c.put(e.request, k))); } return r; };
  // Sayfa: önce internet (yeni sürüm görülsün), 4 sn içinde gelmezse kayıt. Diğerleri: önce kayıt.
  if (e.request.mode === 'navigate') {
    const kayit = () => caches.open(AD).then(c => c.match('./'));
    const ag = fetch(e.request).then(yaz);
    e.respondWith(Promise.race([ag, new Promise((_, x) => setTimeout(x, 4000))]).catch(async () => (await kayit()) || ag));
  } else e.respondWith(caches.open(AD).then(c => c.match(e.request)).then(r => r || fetch(e.request).then(yaz)));
});
`);
console.log(`${out}: ${list.length + 1} dosya, ${(list.reduce((a, f) => a + fs.statSync(path.join(out, f)).size, 0) / 1e6).toFixed(1)} MB, sürüm ${version}`);
