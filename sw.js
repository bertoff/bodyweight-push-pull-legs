// Makes the app open and work with no signal.
// Code is fetched fresh when there is a connection, so updates arrive by themselves. Pictures and fonts come from the phone.
const CACHE = 'ppl-2';
const CORE = ['./', 'index.html', 'app.css', 'app.js', 'logic.js', 'data.js', 'manifest.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['barlow-latin-400-normal', 'barlow-latin-500-normal', 'barlow-latin-600-normal', 'barlow-condensed-latin-700-normal'].map(f => `fonts/${f}.woff2`)];
const ART = `archer-push-up-1-s archer-push-up-1 archer-push-up-3-s archer-push-up-3 arm-circles-1-s arm-circles-1 bodyweight-squat-1-s bodyweight-squat-1 bodyweight-squat-3-s bodyweight-squat-3 bulgarian-split-squat-1-s bulgarian-split-squat-1 bulgarian-split-squat-3-s bulgarian-split-squat-3 dead-hang-1-s dead-hang-1 diamond-push-up-1-s diamond-push-up-1 diamond-push-up-3-s diamond-push-up-3 dip-1-s dip-1 dip-3-s dip-3 doorway-row-1-s doorway-row-1 doorway-row-3-s doorway-row-3 face-pull-1-s face-pull-1 face-pull-3-s face-pull-3 incline-push-up-1-s incline-push-up-1 incline-push-up-3-s incline-push-up-3 inverted-row-1-s inverted-row-1 inverted-row-3-s inverted-row-3 jump-squat-1-s jump-squat-1 jump-squat-3-s jump-squat-3 l-sit-hold-1-s l-sit-hold-1 l-sit-hold-2-s l-sit-hold-2 l-sit-hold-3-s l-sit-hold-3 plank-1-s plank-1 pull-up-1-s pull-up-1 pull-up-3-s pull-up-3 push-up-1-s push-up-1 push-up-3-s push-up-3 ring-dip-1-s ring-dip-1 romanian-deadlift-1-s romanian-deadlift-1 romanian-deadlift-3-s romanian-deadlift-3 seated-forward-fold-stretch-1-s seated-forward-fold-stretch-1 split-squat-1-s split-squat-1 split-squat-3-s split-squat-3 step-up-1-s step-up-1 step-up-2-s step-up-2 wall-push-up-1-s wall-push-up-1 wall-push-up-3-s wall-push-up-3 weighted-dip-1-s weighted-dip-1 weighted-dip-3-s weighted-dip-3 weighted-pull-up-1-s weighted-pull-up-1 weighted-pull-up-3-s weighted-pull-up-3 weighted-push-up-1-s weighted-push-up-1 weighted-push-up-3-s weighted-push-up-3 weighted-ring-dip-1-s weighted-ring-dip-1`.split(' ').map(f => `art/${f}.svg`);

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
  await Promise.all(ART.map(u => c.add(u).catch(() => {}))); // a missing picture must not stop the app installing
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ppl-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit && /\/(art|fonts|icons)\//.test(u.pathname)) { net.catch(() => {}); return hit; }
    if (!hit) return net.catch(async err => { if (e.request.mode === 'navigate') return (await c.match('./')) || Promise.reject(err); throw err; });
    // Weak gym signal: wait two seconds for the network, then use what is saved.
    return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(() => r(hit.clone()), 2000))]);
  })());
});
