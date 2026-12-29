// Installation, offline mode and detection of new versions.
{
  const $ = id => document.getElementById(id);

  // ---------- Install button ----------
  let offer = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; $('install').hidden = false; });
  addEventListener('appinstalled', () => { $('install').hidden = true; });
  $('install').onclick = async () => { if (!offer) return; offer.prompt(); await offer.userChoice; offer = null; $('install').hidden = true; };

  // ---------- New versions ----------
  // Compares a fingerprint of the files this page started with against the server's.
  // Any change pushed to the site is detected; nothing has to be numbered by hand.
  const FILES = ['./', 'game.js', 'sound.js', 'pwa.js', 'tracks.js', 'cars.js', 'bike.js', 'woods.js', 'track.json', 'terrain.json', 'loop.json', 'loop-terrain.json', 'island.json', 'island-terrain.json', 'bike.json', 'bike-terrain.json'];
  const EVERY = 10 * 60 * 1000; // ms between checks while the app stays open
  const fingerprint = async cache => {
    const texts = await Promise.all(FILES.map(async f => {
      const r = await fetch(f, { cache });
      if (!r.ok) throw Error(f + ' ' + r.status);
      return r.text();
    }));
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texts.join('\0')));
    return [...new Uint8Array(hash)].slice(0, 4).map(b => b.toString(16).padStart(2, '0')).join('');
  };
  let current = null, registration = null, busy = false, last = 0;
  const check = async () => {
    if (!current || busy || !navigator.onLine || Date.now() - last < 15000) return;
    busy = true; last = Date.now();
    try {
      registration?.update().catch(() => {});
      if (await fingerprint('no-store') !== current) $('update').hidden = false; // shown in the menu, never mid-run
    } catch { /* offline or server unavailable: try again later */ }
    busy = false;
  };
  $('reload').onclick = () => { $('reload').textContent = 'Updating…'; location.reload(); };

  addEventListener('load', async () => {
    try { current = await fingerprint('default'); $('build').textContent = 'Build ' + current + '.'; } catch { return; }
    check();
    setInterval(check, EVERY);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    addEventListener('online', check);
    $('pause').addEventListener('click', check);
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .then(r => { registration = r; }).catch(e => console.warn('Offline mode unavailable:', e));
}
