const CACHE_NAME = 'metrology-helper-v1.1';

// 오프라인에서 사용할 파일 목록
const ASSETS_TO_CACHE = [
  './',
  './foce.html',
  './loadcell-data.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).catch(() => caches.match('./foce.html'));
    })
  );
});

// foce.html에서 현재 캐시 버전을 물어볼 때 응답
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'GET_VERSION') {
    const match = CACHE_NAME.match(/v[\d.]+/i);
    const version = match ? match[0] : CACHE_NAME;
    event.source.postMessage({ type: 'VERSION_INFO', version: version });
  }
});
