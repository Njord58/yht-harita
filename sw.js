// Kök adresi uygulamaya yönlendirir. Yalnız eski sürümün deposunu siler: uygulamanın dosyalarına dokunmaz.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(caches.delete('yht-harita-v1').then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const kok = new URL(self.registration.scope), u = new URL(e.request.url);
  if (e.request.mode === 'navigate' && u.origin === kok.origin && (u.pathname === kok.pathname || u.pathname === `${kok.pathname}index.html`)) e.respondWith(Response.redirect(new URL('uygulama/', kok)));
});
