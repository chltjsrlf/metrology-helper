const CACHE_NAME = 'metrology-helper-v1.2';

// 오프라인에서 사용할 기본 파일 목록
const ASSETS_TO_CACHE = [
  './foce.html',
  './unit.html',
  './loadcell-data.js',
  './manifest.json'
];

// 설치 단계: 기본 파일들을 캐시에 저장하고 즉시 활성화 대기
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// 활성화 단계: 이전 버전 캐시 자동 삭제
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

// 요청 처리: 네트워크 우선(Network-First) 방식
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // 정상 응답(200 OK)인 경우 캐시에 최신 파일 자동 갱신
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // 오프라인(네트워크 연결 실패)일 때만 저장된 캐시 사용
        return caches.match(event.request).then((cached) => {
          return cached || caches.match('./foce.html');
        });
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
