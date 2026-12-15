/* Neon Arcade offline cache. Made by tools/update-offline-cache.py: run it again
   after changing anything in games/, rather than editing this file. */
const VERSION = '3db8157ac738';
const FILES = [
 "./",
 "coil.html",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "index.html",
 "lightclaim.html",
 "manifest.webmanifest",
 "mexican-train.html",
 "neon-apex.html",
 "neon-bloom.html",
 "neon-cavern.html",
 "neon-crossing.html",
 "neon-descent.html",
 "neon-digger.html",
 "neon-flip.html",
 "neon-guardian.html",
 "neon-horizon.html",
 "neon-labyrinth.html",
 "neon-overdrive.html",
 "neon-relic.html",
 "neon-riot.html",
 "neon-skyriders.html",
 "neon-stack.html",
 "neon-swarm.html",
 "neon-tower.html",
 "nye.html",
 "pong.html",
 "rimfall.html",
 "shatterline.html",
 "skyguard.html",
 "space-shooter.html",
 "stormydoku.html",
 "vendor/app.js",
 "vendor/fonts/ChakraPetch-latin-36ddbd.woff2",
 "vendor/fonts/ChakraPetch-latin-38fb27.woff2",
 "vendor/fonts/ChakraPetch-latin-ext-c99bed.woff2",
 "vendor/fonts/ChakraPetch-latin-ext-f07c71.woff2",
 "vendor/fonts/Fredoka-latin-c57139.woff2",
 "vendor/fonts/Fredoka-latin-ext-a1bdbb.woff2",
 "vendor/fonts/LilitaOne-latin-2d81a5.woff2",
 "vendor/fonts/LilitaOne-latin-ext-691403.woff2",
 "vendor/fonts/Nunito-latin-57f464.woff2",
 "vendor/fonts/Nunito-latin-ext-2a3013.woff2",
 "vendor/fonts/PressStart2P-latin-b48af8.woff2",
 "vendor/fonts/PressStart2P-latin-ext-a32990.woff2",
 "vendor/fonts/arcade.css",
 "vendor/fonts/fredoka.css",
 "vendor/fonts/train.css",
 "vendor/three/OrbitControls-r147.js",
 "vendor/three/three-r128.min.js",
 "vendor/three/three-r147.min.js",
 "vendor/three/three-r158.min.js"
];
const CACHE = 'neon-arcade-' + VERSION;

/* fetch every file once, then switch the open pages over to this version */
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('neon-arcade-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
/* answer from the cache at once and refresh that copy in the background; fall back to
   the network for anything not cached yet */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(res => { if (res.ok && res.type === 'basic') c.put(req, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })));
});
