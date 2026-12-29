// Offline support. When online, every file is revalidated with the server, so a new
// version is picked up on the next load. The cached copy is used when offline or when
// the network takes too long. There is no version number to bump by hand.
const CACHE = 'speedtrack-v9';
const FILES = ['./', 'index.html', 'game.js', 'sound.js', 'pwa.js', 'tracks.js', 'cars.js', 'bike.js', 'woods.js', 'track.json', 'terrain.json', 'loop.json', 'loop-terrain.json', 'island.json', 'island-terrain.json', 'bike.json', 'bike-terrain.json', 'art/hill.webp', 'art/loop.webp', 'art/island.webp', 'art/bike.webp', 'manifest.webmanifest',
  'vendor/three-r128.min.js', 'icons/racing-192.png', 'icons/racing-512.png'];
const PATIENCE = 5000; // ms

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
  if (r.cache === 'no-store') return; // update checks go straight to the server
  const cached = async () => (await caches.match(r, { ignoreSearch: r.mode === 'navigate' }))
    || (r.mode === 'navigate' ? caches.match('./') : undefined);
  const net = (async () => {
    const res = font ? await fetch(r) : await fetch(r, { cache: 'no-cache' });
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      await caches.open(CACHE).then(c => c.put(r, copy)).catch(() => {});
    }
    return res;
  })();
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    if (font) { const c = await cached(); if (c) return c; }
    const slow = new Promise(ok => setTimeout(ok, PATIENCE)).then(cached);
    try {
      return (await Promise.race([net, slow])) || await net;
    } catch {
      return (await cached()) || Response.error();
    }
  })());
});
