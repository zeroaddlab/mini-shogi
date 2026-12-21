// ミニしょうぎ Service Worker
// 同じ Organization（同じオリジン）の別アプリと Cache Storage を共有しているため、
// このアプリのキャッシュ名には必ず接頭辞「minishogi-」を付ける。
const CACHE_PREFIX = 'minishogi-';
const CACHE_NAME = CACHE_PREFIX + 'step2-pwa-v5';
// 旧版（v1）で使っていた、このアプリ自身のキャッシュ名の接頭辞。引き継ぎ時の削除専用。
const LEGACY_CACHE_PREFIX = 'mini-shogi-step2-pwa-';
// ここに書いたファイルが1つでも見つからないと、新しい Service Worker の準備が失敗する。ファイルを追加・移動したら必ず更新すること。
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'];

// 削除してよいのは「このアプリのキャッシュ」だけ。
// 「minishogi-」または旧版の「mini-shogi-step2-pwa-」で始まり、現在の CACHE_NAME ではないものに限る。
// 他のアプリのキャッシュは、名前の判定に一致しないため削除しない。caches.keys() の全件削除はしない。
const isOwnOldCache = key =>
  key !== CACHE_NAME && (key.startsWith(CACHE_PREFIX) || key.startsWith(LEGACY_CACHE_PREFIX));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(isOwnOldCache).map(key => caches.delete(key)))),
    self.clients.claim()
  ]));
});

// 読み出しは、このアプリのキャッシュだけを対象にする（caches.match() はオリジン内の全キャッシュを検索するため使わない）。
const matchOwn = request => caches.open(CACHE_NAME).then(cache => cache.match(request));

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  const url = new URL(event.request.url);
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then(response => {
      if (response.ok) {const copy=response.clone(); caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy));}
      return response;
    }).catch(() => matchOwn('./index.html')));
    return;
  }
  event.respondWith(matchOwn(event.request).then(cached => cached || fetch(event.request)));
});
