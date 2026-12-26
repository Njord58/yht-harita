// Üretilmiş dosya. İlk açılıştan sonra uygulama internetsiz çalışır.
const AD = 'demiryolu-2801f88b07', DOSYALAR = ["./","Barlow_600SemiBold.ttf","Barlow_500Medium.ttf","ht80-numara.jpg","ikisi.jpg","ht80-dis.jpg","ht80-ekonomi.jpg","ht80-business.jpg","ht80-loca.jpg","ht65-dis.jpg","ht65-business.jpg","Barlow_700Bold.ttf","app-3b6a69be89.js","canvaskit.wasm","barlow-lisans.txt","simge-1c33798495.png","sekme-7ca973e093.png","manifest.webmanifest","index.html"];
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
