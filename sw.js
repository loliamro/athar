// Athar service worker: keeps the app working on weak desert signal.
// App files: network first, fall back to the saved copy. Photos, fonts and libraries: saved copy first.
const CACHE = 'athar-v67';
const CORE = [
  './', 'index.html', 'assets/photo-plain/palm-grove.jpg', 'assets/photo-plain/liwa-fort.jpg', 'assets/photo-plain/falcon.jpg', 'assets/photo-plain/moreeb.jpg', 'emergency.html', 'app/emergency/mm.js', 'lab/mm-eval/scenarios.json', 'classic.html', 'dune.html', 'manifest.webmanifest', 'assets/fonts/fonts.css', 'assets/dune/motion.css',
  'app/core.js', 'app/nasib.js', 'app/nasib-ui.js', 'app/nasib-host.js', 'app/nasib-config.js', 'app/nasib.css', 'app/story.css', 'app/modes.css', 'app/modes.js', 'app/community-rewards.js', 'app/community-rewards.css', 'app/feed-data.js', 'app/biz-config.js', 'app/messages.js', 'app/whatchanged.js', 'app/story-text.js', 'app/story-ui.js', 'app/story-ai.js', 'app/story-intro.js', 'app/filters.js', 'app/stamps.js', 'app/camera.js', 'app/traces.js', 'app/stories.js', 'app/feedback.js', 'app/demo.js', 'app/demo-mode/isolate.js', 'app/demo-mode/engine.js', 'app/demo-mode/panel.js', 'app/demo-mode/host.js', 'app/demo-mode/demo-mode.css', 'app/vendor/qrcode.js', 'app/vendor/jsQR.js', 'app/demo-guide.js', 'app/rewind.js', 'app/places.json', 'app/business.html', 'app/app.css', 'app/business-athar.css',
  'assets/brand/athar-app-icon.svg', 'assets/icons-app/icon-192.png',
  'team/amr.png', 'team/mohammad.jpg', 'team/mousa.png'
];
// also wanted without a connection from the first visit on; if one of them fails, Athar is still installed
const MORE = [
  'assets/fonts/BricolageGrotesque/BricolageGrotesque-latin-400-800.woff2', 'assets/fonts/IBMPlexMono/IBMPlexMono-latin-400.woff2', 'assets/fonts/IBMPlexMono/IBMPlexMono-latin-500.woff2', 'assets/fonts/IBMPlexSansArabic/IBMPlexSansArabic-arabic-400.woff2', 'assets/fonts/IBMPlexSansArabic/IBMPlexSansArabic-arabic-500.woff2', 'assets/fonts/IBMPlexSansArabic/IBMPlexSansArabic-arabic-600.woff2', 'assets/fonts/IBMPlexSansArabic/IBMPlexSansArabic-arabic-700.woff2', 'assets/fonts/IBMPlexSansArabic/IBMPlexSansArabic-latin-400.woff2', 'assets/fonts/IBMPlexSansArabic/IBMPlexSansArabic-latin-500.woff2', 'assets/fonts/IBMPlexSansArabic/IBMPlexSansArabic-latin-600.woff2', 'assets/fonts/IBMPlexSansArabic/IBMPlexSansArabic-latin-700.woff2', 'assets/fonts/ReemKufi/ReemKufi-arabic-400-700.woff2', 'assets/fonts/ReemKufi/ReemKufi-latin-400-700.woff2',
  'docs/partnerships/khairat-house/photos/business-logo.png', 'docs/partnerships/khairat-house/photos/storefront.jpg', 'docs/partnerships/khairat-house/photos/fresh-produce.jpg',
  'assets/dune/weave/weave-autumn-x2.svg', 'assets/dune/weave/weave-caravan.svg', 'assets/dune/weave/weave-coast.svg', 'assets/dune/weave/weave-date-season.svg', 'assets/dune/weave/weave-dhafrawi.svg', 'assets/dune/weave/weave-family.svg', 'assets/dune/weave/weave-festival.svg', 'assets/dune/weave/weave-gathering.svg', 'assets/dune/weave/weave-grain-road.svg', 'assets/dune/weave/weave-harvest.svg', 'assets/dune/weave/weave-horse-teeth.svg', 'assets/dune/weave/weave-keepers.svg', 'assets/dune/weave/weave-liwa-noon.svg', 'assets/dune/weave/weave-majlis.svg', 'assets/dune/weave/weave-moreeb-dusk.svg', 'assets/dune/weave/weave-night-loom.svg', 'assets/dune/weave/weave-ring-chain.svg', 'assets/dune/weave/weave-spring-x2.svg', 'assets/dune/weave/weave-summer-x3.svg', 'assets/dune/weave/weave-winter-x1.svg', 'assets/avatars/abusaeed.farm.jpg', 'assets/avatars/aysha.co.jpg', 'assets/avatars/fatima.souq.jpg', 'assets/avatars/hamdan.liwa.jpg', 'assets/avatars/joy.stamps.jpg', 'assets/avatars/khalid.halves.jpg', 'assets/avatars/lena.v.jpg', 'assets/avatars/liwa.karak.jpg', 'assets/avatars/mariam.k.jpg', 'assets/avatars/noura.fest.jpg', 'assets/avatars/rashid.mirfa.jpg', 'assets/avatars/salem.lens.jpg', 'assets/dune/editorial/rule-teeth.svg', 'assets/dune/photo/dates-festival-duotone-vermilion.webp', 'assets/dune/photo/oasis-palms-duotone-date.webp', 'assets/dune/photo/road-to-moreeb-threshold-ultramarine.webp', 'assets/dune/photo/camel-race-liwa-halftone-ink.webp', 'assets/dune/photo/empty-quarter-duotone-vermilion.webp', 'assets/dune/photo/liwa-fort-duotone-ultramarine.webp', 'assets/dune/photo/liwa-modis-halftone-ink.webp', 'assets/dune/photo/liwa-fort-halftone-ink.webp', 'assets/photo-plain/dhafra/liwa-oasis-palms-view.jpg', 'assets/photo-plain/dhafra/delma-sunrise.jpg'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).then(() => Promise.all(MORE.map(u => c.add(u).catch(() => {}))))).then(() => self.skipWaiting()));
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
