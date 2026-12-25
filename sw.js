// Athar service worker: keeps the app working on weak desert signal.
// App files: network first, fall back to the saved copy. Photos, fonts and libraries: saved copy first.
const CACHE = 'athar-v67';
const CORE = [
  './', 'index.html', 'assets/photo-plain/palm-grove.jpg', 'assets/photo-plain/liwa-fort.jpg', 'assets/photo-plain/falcon.jpg', 'assets/photo-plain/moreeb.jpg', 'emergency.html', 'app/emergency/mm.js', 'lab/mm-eval/scenarios.json', 'classic.html', 'dune.html', 'manifest.webmanifest', 'assets/fonts/fonts.css', 'assets/dune/motion.css',
  'app/core.js', 'app/nasib.js', 'app/nasib-ui.js', 'app/nasib-host.js', 'app/nasib-config.js', 'app/nasib.css', 'app/story.css', 'app/modes.css', 'app/modes.js', 'app/community-rewards.js', 'app/community-rewards.css', 'app/feed-data.js', 'app/biz-config.js', 'app/messages.js', 'app/whatchanged.js', 'app/story-text.js', 'app/story-ui.js', 'app/story-ai.js', 'app/story-intro.js', 'app/filters.js', 'app/stamps.js', 'app/camera.js', 'app/traces.js', 'app/stories.js', 'app/feedback.js', 'app/demo.js', 'app/demo-mode/isolate.js', 'app/demo-mode/engine.js', 'app/demo-mode/panel.js', 'app/demo-mode/host.js', 'app/demo-mode/demo-mode.css', 'app/vendor/qrcode.js', 'app/vendor/jsQR.js', 'app/demo-guide.js', 'app/rewind.js', 'app/places.json', 'app/business.html', 'app/app.css', 'app/business-athar.css',
  'assets/brand/athar-app-icon.svg', 'assets/icons-app/icon-192.png',
  'team/amr.png', 'team/mohammad.jpg', 'team/mousa.png'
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
