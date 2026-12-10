const CACHE = 'push-post-v1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c =>
    c.addAll(['/', '/manifest.json', '/icon.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', e => e.waitUntil(clients.claim()));

// Network first, saved copy when offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request))
  );
});