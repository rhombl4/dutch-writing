const CACHE_NAME = 'schrijfmaatje-nl-v5';
const CORE_ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/alphabet.js',
  './js/human-samples.js',
  './js/pen-canvas.js',
  './js/audio.js',
  './manifest.json',
  './assets/fonts/SchoolschriftLG.ttf',
  './assets/fonts/Loblosch-Pennenstreken.ttf',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/real-samples/crebolder1962.jpg',
  './assets/real-samples/crebolder_lines.jpg',
  './assets/real-samples/koog1900.jpg',
  './assets/real-samples/koog_text.jpg',
  './assets/real-samples/krabbendijke.jpg',
  './assets/real-samples/roermond1915.jpg',
  './assets/real-samples/lier1938.jpg',
  './assets/real-samples/haersolte1948.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((res) => {
      if (res.ok && event.request.url.startsWith(self.location.origin)) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return res;
    }).catch(() => cached))
  );
});
