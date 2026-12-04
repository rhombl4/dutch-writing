const CACHE_NAME = 'schrijfmaatje-nl-v3';
const CORE_ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/alphabet.js',
  './js/human-samples.js',
  './js/pen-canvas.js',
  './js/audio.js',
  './data/human-strokes.json',
  './manifest.json',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/real-samples/schoolschrift.png',
  './assets/real-samples/sentence_wikikids.png',
  './assets/real-samples/schoonschrift.jpg',
  './assets/real-samples/krabbendijke.jpg',
  './assets/real-samples/lier1938.jpg',
  './assets/real-samples/words/gaat.png',
  './assets/real-samples/words/schrijven.png',
  './assets/real-samples/words/onderwerp.png',
  './assets/real-samples/words/artikel.png'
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
