// Service Worker for オピオイドローテーション計算機
// オフライン対応 - キャッシュファースト戦略

const CACHE_NAME = 'opioid-calc-v1';
const ASSETS = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

// インストール時：全アセットをキャッシュ
self.addEventListener('install', (event) => {
  console.log('[SW] Installing...');
  self.skipWaiting(); // 即座にアクティブ化
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching all assets');
      return cache.addAll(ASSETS);
    })
  );
});

// アクティベート時：古いキャッシュを削除
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// フェッチ時：キャッシュから返す（オフライン対応）
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // キャッシュにあればそれを返す
      if (cachedResponse) {
        return cachedResponse;
      }
      // なければネットワークから取得し、キャッシュにも保存
      return fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      }).catch(() => {
        // オフラインでキャッシュにもない場合はindex.htmlを返す
        return caches.match('./index.html');
      });
    })
  );
});
