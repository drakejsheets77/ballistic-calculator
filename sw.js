/* Offline support: keeps the app's files on the phone so it opens with no signal.
   Network first: with signal you always get the current version (a quick "has it
   changed?" check, not a full download). With no signal, or a signal too weak to
   answer within a few seconds, the saved copy opens instead. Bump CACHE on every
   release so installed apps replace their saved copy. */
const CACHE = 'ballistic-v3';
const WAIT = 3500;
const FILES = ['./', 'index.html', 'solver.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'fonts/Barlow-400.woff2', 'fonts/Barlow-500.woff2', 'fonts/Barlow-600.woff2', 'fonts/Barlow-700.woff2',
  'fonts/BarlowCondensed-500.woff2', 'fonts/BarlowCondensed-600.woff2', 'fonts/BarlowCondensed-700.woff2'];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's own cache, so the saved copy is the version on the server now
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const nav = req.mode === 'navigate';
  // 'no-cache' asks the server whether the file changed instead of trusting a copy up to 10 minutes old
  const net = fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'});
  e.waitUntil(net.then(res => {
    if (!res.ok) return;
    const copy = res.clone();
    return caches.open(CACHE).then(c => c.put(req.url, copy));
  }).catch(() => {}));
  const saved = () => caches.match(req, {ignoreSearch: true}).then(hit => hit || (nav ? caches.match('index.html') : undefined));
  e.respondWith((async () => {
    const slow = new Promise(r => setTimeout(() => r('slow'), WAIT));
    const res = await Promise.race([net.catch(() => null), slow]);
    if (res && res !== 'slow' && res.ok) return res;
    const hit = await saved();
    if (hit) return hit;
    const late = res === 'slow' ? await net.catch(() => null) : res;
    return late || new Response('Offline', {status: 503, headers: {'Content-Type': 'text/plain'}});
  })());
});
