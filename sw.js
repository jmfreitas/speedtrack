// Offline support. Files come from the network first, so updates show up right
// away when online; the cached copy is used when offline.
const CACHE = 'speedtrack-v2';
const FILES = ['./', 'index.html', 'game.js', 'sound.js', 'pwa.js', 'track.json', 'terrain.json', 'manifest.webmanifest',
  'vendor/three-r128.min.js', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('speedtrack-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, host = new URL(r.url).host;
  const font = host === 'fonts.googleapis.com' || host === 'fonts.gstatic.com';
  if (r.method !== 'GET' || (host !== location.host && !font)) return;
  const cached = () => caches.match(r, { ignoreSearch: r.mode === 'navigate' });
  const net = async () => {
    const res = await fetch(r);
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy)));
    }
    return res;
  };
  e.respondWith((async () => {
    if (font) return (await cached()) || net();
    try { return await net(); }
    catch { return (await cached()) || (r.mode === 'navigate' && await caches.match('./')) || Response.error(); }
  })());
});
