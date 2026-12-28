// Registers the service worker and shows an install button when the browser offers one.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline mode unavailable:', e));
{
  const btn = document.getElementById('install');
  let offer = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; btn.hidden = false; });
  addEventListener('appinstalled', () => { btn.hidden = true; });
  btn.onclick = async () => { if (!offer) return; offer.prompt(); await offer.userChoice; offer = null; btn.hidden = true; };
}
