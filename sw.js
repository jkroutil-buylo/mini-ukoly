// Mini Úkoly – aplikace se otevře i bez signálu (data jsou uložená v telefonu, změny se dorovnají po připojení).
const CACHE = 'miniukoly-v6';
const SHELL = ['./', 'index.html', 'style.css?v=6', 'config.js?v=6', 'sync.js?v=6', 'app.js?v=6', 'claude.js?v=6', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'miniukoly-share').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Sdílet → Mini Úkoly (nahrávka hovoru z aplikace Telefon / Soubory): uložit a otevřít aplikaci
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData();
        const f = fd.get('audio');
        if (f && f.size) {
          const c = await caches.open('miniukoly-share');
          await c.put('shared-audio', new Response(f, { headers: { 'Content-Type': f.type || 'audio/mp4', 'X-Name': encodeURIComponent(f.name || 'nahravka.m4a') } }));
        }
      } catch (err) { }
      return Response.redirect(new URL('./?share=1', self.registration.scope).href, 303);
    })());
    return;
  }
  // Vlastní soubory: nejdřív síť (aktualizace), bez sítě z mezipaměti. Google API se necachují.
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: false }).then(r => r || caches.match('index.html'))));
});
