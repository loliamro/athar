# Audit before the Living Thread reinvention (12 Dec 2026)

The previous app is preserved on branch `archive/v1-buried-in-the-sand` and tag `v1-buried-in-the-sand`.

## What exists
| Part | Files | Notes |
|---|---|---|
| Visitor app | `index.html` (1,357 lines: CSS, markup, logic, translations in one file) | Today feed, Places (map + 5 tabs per place), Dig/Bury, Pouch, Place Cup, Oasis (palm, 20 stamps, family), Ride check-in, Shot of the week, likes, intro |
| Shared logic | `app/core.js` | ECDSA P-256 keys (Web Crypto, non-exportable, IndexedDB), Seal (`ATHAR1|place|window|lat|lon|sig`), receipts, local ledger, QR scan (jsQR) and drawing (qrcode-generator) |
| Business app | `app/business.html` | Setup, live Seal, place card, Golden Drop, reward scan, log. Older visual style |
| Registry | `app/places.json` | Empty static list; unverified places are added by scanning a place card |
| PWA | `sw.js`, `manifest.webmanifest` | Network-first for app files, cache-first for media |
| Archived designs | `classic.html`, `dune.html`, `publication.html`, `edition.html` | Kept for history |
| Assets | `assets/fonts` (OFL), `assets/dune` (153 generated assets + manifest) | Reusable as-is |

## Problems

### Product
- **Too many separate features, each with its own screen:** traces, buried notes, shot contests, likes, sand jars, the Place Cup, palms, stamps, family oasis, pouch, Golden Drop, rides. A visitor has to learn where each lives.
- **Duplicated ideas.** Traces and buried notes are both "a message at a place". The feed posters repeat what the place tabs already show.
- **Engagement mechanics that are not community value:** likes, popularity, photo contests, leaderboards (Place Cup ranking), stamps as an economy, arbitrary season multipliers (×3 in summer) and season locks on notes with no real seasonal reason.
- **Nothing connects people to each other over time.** A note is read once; nobody's action continues anyone else's.
- **Conventional structure:** bottom tab bar, feed, profile hub, settings in menus. It is a social/tourism app wearing an artistic costume.

### Security (honest assessment)
- **Rotating codes do not prove presence.** A live code can be relayed (photographed and streamed) to someone far away while it is still accepted (the current 30-second window and one either side, about a minute). The distance check uses the visitor's own GPS, which can be faked.
- **No server.** Validation, the 4-hour rule, replay protection and the grain ledger all live in the visitor's own `localStorage`, which the visitor can edit. Grains can be forged.
- **Anyone can create a place.** A self-generated key pair plus a place card makes an "unverified place" that issues valid Seals. It is shown as unverified, but its grains count the same.
- **Receipts** are signed by the business key (good), but the nonce store is local only, so a receipt cannot be checked for reuse across devices.
- **Good parts to keep:** non-exportable business keys, signed payloads, short validity windows and the visible verified/unverified distinction.

### Engineering
- **One 1,357-line file** with string-built HTML, a dictionary-and-regex translator patched over the DOM by a MutationObserver (brittle), and global state.
- **Navigation traps:** sheets inside sheets, and no undo.
- **Testing:** only manual and ad-hoc browser checks; no automated tests.

## Reusable
- `core.js` crypto: key generation, signing and verification, the Seal format and window logic, the QR scanner and drawing.
- Fonts, palette, weaves, stamps, treated photos and the motion curves.
- Business key handling.
- Service-worker approach.

## Decisions for the reinvention
1. **One central object (the Living Thread).** Every feature becomes part of an encounter on it, or is removed.
2. **Removed:** likes, photo contests, the Place Cup ranking and multipliers, generic posts, streaks, profile statistics and feature posters.
3. **A shared backend (Supabase)** with server-side Seal validation, replay protection, one-time transaction ids and rate limits, plus an explicitly labelled demo mode until credentials exist.
4. **The visitor app and the host portal are rewritten as modules** (`app/`), with real i18n (keys, not DOM patching).
5. **Automated tests with Playwright** (Microsoft Edge channel, mobile viewports).
