// EVERWORLD service worker — offline play after the first online load.
// App shell is precached, including the vendored Three.js module
// (vendor/three.module.min.js, three@0.160.0). Bump VERSION to refresh.
const VERSION = 'everworld-v11';
const SHELL = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './vendor/three.module.min.js',
  './src/main.js',
  './src/world.js',
  './src/player.js',
  './src/input.js',
  './src/game.js',
  './src/ui.js',
  './src/audio.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png',
  './icons/icon-512-maskable.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        // Runtime-cache successful GETs (any same-version assets not already
        // in the precached shell) for offline play.
        if (res && (res.status === 200 || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => {
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});
