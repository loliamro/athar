// Athar service worker: keeps the app working on weak desert signal.
// App files: network first, fall back to the saved copy. Photos, fonts and libraries: saved copy first.
const CACHE = 'athar-lt-1';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'assets/fonts/fonts.css',
  'app/thread.css', 'app/config.js', 'app/core.js', 'app/seed.js', 'app/i18n.js', 'app/data.js', 'app/visitor.js',
  'app/host.html', 'app/host.js', 'app/vendor/jsQR.js', 'app/vendor/qrcode.js', 'assets/brand/athar-app-icon.svg', 'assets/icons-app/icon-192.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const longLived = /upload\.wikimedia\.org|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.host);

  if (sameOrigin) {
    // network first, so updates arrive; saved copy when offline
    // 'no-cache' revalidates with GitHub Pages instead of reusing its 10-minute HTTP cache
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
  } else if (longLived) {
    // saved copy first, refresh in the background
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
