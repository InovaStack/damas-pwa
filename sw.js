const CACHE_NAME = 'damas-arena-pwa-v9';

const PRECACHE_ASSETS = [
  "./",
  "./404.html",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
  "./images/arena-bg.jpg",
  "./images/arena-hero-aerial.jpg",
  "./images/arena-hero-castle.jpg",
  "./images/arena-map-bg.jpg",
  "./index.html",
  "./manifest.webmanifest",
  "./_next/static/4HtwhE7wDCE69ZeuXW0-k/_buildManifest.js",
  "./_next/static/4HtwhE7wDCE69ZeuXW0-k/_ssgManifest.js",
  "./_next/static/chunks/139.7a5a8e93a21948c1.js",
  "./_next/static/chunks/255-22389c8140f86248.js",
  "./_next/static/chunks/338.74641cc0d7814ebe.js",
  "./_next/static/chunks/4bd1b696-c023c6e3521b1417.js",
  "./_next/static/chunks/646.f342b7cffc01feb0.js",
  "./_next/static/chunks/88-3b4ebec223a7943f.js",
  "./_next/static/chunks/app/layout-d4506424f3599c8c.js",
  "./_next/static/chunks/app/page-af6d275dc2112717.js",
  "./_next/static/chunks/app/_not-found/page-209b325fabe59441.js",
  "./_next/static/chunks/framework-28b60818f5cffd83.js",
  "./_next/static/chunks/main-47386549c36c606f.js",
  "./_next/static/chunks/main-app-8d5589719615b94a.js",
  "./_next/static/chunks/pages/_app-82835f42865034fa.js",
  "./_next/static/chunks/pages/_error-013f4188946cdd04.js",
  "./_next/static/chunks/polyfills-42372ed130431b0a.js",
  "./_next/static/chunks/webpack-79377f8717cc7882.js",
  "./_next/static/css/df164f50d2f43a7e.css"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
