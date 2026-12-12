# Deploying Athar

Athar is a static PWA; GitHub Pages serves it from the `main` branch root.

1. **(Optional) go live:** fill in `app/config.js` with the Supabase URL and anon key (docs/BACKEND.md).
2. **Bump the cache name** in `sw.js` (`CACHE = 'athar-lt-N'`) whenever app files change, so phones pick up the new version.
3. **Run the tests:** `npm install` once, then `npm test`. They use the installed Microsoft Edge; all must pass.
4. **Commit and push to `main`.** Pages rebuilds within about a minute: https://loliamro.github.io/athar/
5. **Check on a phone:** reload twice (the service worker serves the old copy once), then confirm the mode bar reads LIVE or DEMO as intended.

**Local preview:** `npm run serve`, then open http://127.0.0.1:8765/. The host portal is at `/app/host.html`.

**Where things are:**

| Path | What |
|---|---|
| `index.html`, `app/visitor.js`, `app/thread.css` | The visitor experience (the fabric and letters) |
| `app/host.html`, `app/host.js` | The host portal |
| `app/data.js` | The data layer (live Supabase, or demo) |
| `app/seed.js` | The reproducible demo dataset |
| `app/i18n.js` | English and Arabic strings |
| `app/core.js` | Seal crypto (ECDSA P-256), QR scanning and drawing |
| `app/vendor/` | jsQR (Apache-2.0) and qrcode-generator (MIT), hosted locally so the app works offline |
| `supabase/` | Schema, access rules, server transactions and the `validate-seal` edge function |
| `tests/` | Playwright journeys at 320, 390 and 430 px wide |
| `lab/` | The three interaction prototypes; `docs/EXPLORATION.md` explains the choice |
| `v1.html`, `publication.html`, `dune.html`, `classic.html` | Earlier versions, kept for history (also on branch `archive/v1-buried-in-the-sand`) |
