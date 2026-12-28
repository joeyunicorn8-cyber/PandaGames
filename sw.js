/* The PandaGames app's helper. The first time it runs it saves a copy of the site (and the engines it borrows from
   other websites) so the games can start with no internet. Whenever there is a connection it asks the internet
   first, so a new version shows up as soon as it is deployed. The database itself is never saved. */
const CACHE = 'pandagames-v2';
const OWN = ['./', 'index.html', 'app.js', 'mode.js', 'soundboard.js', 'obbyfort.js', 'planesim.js', 'boat.js', 'birdie.js', 'homegame.js',
  'gunny-maps.js', 'gunny.js', 'gunny-skins.js', 'gunny-wardrobe.js', 'gunny-menu.js', 'gunny-vip.js', 'manifest.webmanifest', 'icon-192.png'];
// these never change (the version is in the address), so the saved copy is used straight away
const ENGINES = ['https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js',
  'https://www.gstatic.com/firebasejs/9.22.2/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/9.22.2/firebase-database-compat.js'];

const save = (cache, url) => fetch(url, { cache: 'reload' }).then(res => { if (res.ok) return cache.put(url, res); }).catch(() => {});
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(OWN.concat(ENGINES).map(u => save(c, u)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (ENGINES.includes(req.url)) {
    e.respondWith(caches.match(req.url).then(hit => hit || fetch(req)));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy))); }
    return res;
  }).catch(async () => (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
