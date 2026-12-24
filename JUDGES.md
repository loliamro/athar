# Athar (أثر): evidence for the judges

*Nobody has the full story.* · ما أحد عنده القصة كاملة

Team SDG (Amro Kamal Jallad, Mohammad Abu Zahra, Mousa Herzallah) · Tatweer Hackathon Edition 2 · Track 2: Community
**Official product film:** https://loliamro.github.io/athar/film.html (3 min 30 s)  
**Live MVP:** https://loliamro.github.io/athar/ · **Repository:** https://github.com/loliamro/athar · **Prepared:** 19 December 2026

This page follows the official scoring criteria. Every claim links to evidence in this repository. Anything not yet received is marked **PENDING**; we have not filled any gap with invented evidence.

| Criterion | Points | Where |
|---|---:|---|
| [1. Working MVP](#1-working-mvp) | 30 | live app, tests, architecture, real vs simulated |
| [2. Problem and fit](#2-problem-and-fit) | 20 | problem, users, sources |
| [3. Evidence from real users](#3-evidence-from-real-users) | 20 | [USER-TESTING.md](docs/USER-TESTING.md): n = 2, original WhatsApp evidence, changes made |
| [4. Novelty](#4-novelty) | 15 | [COMPETITOR-ANALYSIS.md](docs/COMPETITOR-ANALYSIS.md), code references |
| [5. Feasibility and impact](#5-feasibility-and-impact) | 15 | [BUSINESS-MODEL.md](docs/BUSINESS-MODEL.md) |
| [6. Local partnership](#6-local-partnership-bonus) | up to 10 | [Al Khairat House](docs/partnerships/khairat-house/README.md): **confirmed collaboration, 19 Dec 2026** (original WhatsApp evidence) |

## 1. Working MVP

**Try it:** https://loliamro.github.io/athar/ (phone or desktop, English or Arabic, no login). It is a static web app (installable PWA) with a real Supabase backend.

**Demo video:** [`athar-demo.mp4`](athar-demo.mp4) (2 min 42 s) and its page [`final.html`](https://loliamro.github.io/athar/final.html) were recorded on 16 December on an **earlier build**. The official product film (3 min 30 s) is at https://loliamro.github.io/athar/film.html. Any staged recording is labelled staged.

### 1.1 How to test the multiplayer mystery (two phones)
1. Phone A: open the live link, tap **Start**, choose a name. You receive your half of the case *Who took the star charts?*
2. On **Play**, tap **Invite a friend** and send the link to phone B (a second browser also works). Opening it gives B the *other* half.
3. Both open the case and tap **Show my evidence**. Each phone then sees the other's alibis stay hidden on a torn half until you **slide the halves together**.
4. Tap **Look closer at the scene** (find the one object that was added), then **Accuse**. The culprit is drawn per pair and kept on the server; neither phone can read it.
5. The ending opens only after a place's Seal is scanned. Real Seals need a place's own device, so judges can use **Try the interactive demo** (first screen), which is set at Al Khairat House (a real shop) and simulates the friend, the code, the scan and a previous visitor on one phone, labelled throughout.

The automated tests play the full game as separate browser contexts ("phones") against the live database: see 1.4. A manual two-phone run on real phones is **PENDING** ([checklist](docs/TWO-DEVICE-TEST.md)).

### 1.2 Architecture and data flow
<p align="center"><img src="docs/diagrams/architecture.svg" alt="Architecture: the visitor phone (static web app, on-device AI, local storage) talks to Supabase (database with row-level security and the seal edge function); the place device holds a private key and shows a live signed Seal that the visitor scans." width="100%"></p>
<p align="center"><img src="docs/diagrams/sealed-visit.svg" alt="Data flow of a sealed visit in six steps: the place signs, shows a QR, the visitor scans, the app checks the signature, the server checks it again for recorded actions, and the result is a verified scan that does not prove presence." width="100%"></p>

**A sealed visit:** the place's device signs `(place, 30-second window)` with an ECDSA P-256 key and shows it as a QR. The visitor app checks the signature against the place's public key (`app/core.js`, registry in `app/places.json` and the `places` table). For actions the server records, the `seal` edge function checks it again ([`supabase/functions/seal`](supabase/functions/seal/index.ts)). The case answers live only in the database; the phones never hold them ([`supabase/story-case.sql`](supabase/story-case.sql)).

**What a Seal does and does not prove.** A valid signature shows that the code was made by that place's key within the last minute or so. It does **not** independently prove that the visitor is physically there: a live code could be photographed and relayed while it is still accepted (the current 30-second window and one either side, about a minute) ([docs/AUDIT.md](docs/AUDIT.md) says so). We call it a verified Seal scan, not proof of presence.

Further technical notes: [docs/BACKEND.md](docs/BACKEND.md) (setup, security rules), [docs/STORY.md](docs/STORY.md) (case design), [docs/EMERGENCY.md](docs/EMERGENCY.md) (The Missing Minutes), [docs/ATHAR-DESIGN-SYSTEM.md](docs/ATHAR-DESIGN-SYSTEM.md).

### 1.3 Implemented versus simulated
| Area | Status |
|---|---|
| Signed Seals (sign, rotate, verify, replay and forgery rejected) | **Real**, tested |
| Two-player mystery, server-held answer, evidence sharing, Missing Half join, accusation | **Real** (Supabase) |
| Buried halves and the notification that someone found yours | **Real** records; in-app only, no push notifications |
| Story camera, filters, location stamps, 24-hour stories | **Real**, on the phone |
| Business app: Seal, requests, weekly numbers from real records | **Real** |
| Interactive demo: the second player (Salem), the Seal code, the scan, the "previous visitor", the weekly numbers | **Simulated**, labelled on screen. The place shown, Al Khairat House, is real: its name, photographs, address and the words in the ending |
| Community feed (80 items), 14+ accounts, likes, example replies, 21 story circles | **Simulated** example content from made-up accounts; photographs are real and licensed ([credits](assets/photo-plain/dhafra/CREDITS.md)). Your own posts, likes and replies are real on your phone. |
| Messages | Small chat; the six threads are **simulated** with scripted, labelled replies. Real friend-to-friend chat is not built. |
| *What changed?* quick rounds | Example rounds; the added object is disclosed on screen |
| Companion and desert identities | Rule-based, **not** AI |
| On-device AI (suggesting a half, speech to text) | **Real**, runs in the browser; no content leaves the phone |
| Al Khairat House | **Real business, confirmed collaboration** (19 Dec 2026); profile, map pin, directions, stamp, photographs and logo are in the app. On 24 Dec the team reported its agreement to set up its own Seal and be in the demonstration; **not** switched on yet: the Seal, rewards, offers, visits. Not sponsorship. |
| Emergency (998 first; The Missing Minutes) | Real tool; it never diagnoses; simulations labelled |
| Anonymous feedback form | **Real**, working; **0 real submissions so far** |

### 1.4 Verified automated tests
Playwright with Microsoft Edge at three phone widths (320, 390, 430). **Latest full run: 24 December 2026, live build `athar-v66`: 148 passed, 56 skipped, 0 failed in the final pass; two tests that timed out while many ran at once passed on repeat.** **Submission run: 19 December 2026, 20:06 to 20:13 UAE, repository commit `e54cb39` (application code unchanged since `d88fd9a`, live build `athar-v59`): 119 passed, 28 skipped, 0 failed (147 test runs).** The 28 skips are tests that run at one width only. Earlier on 19 December a full run at `d88fd9a` gave 118 passed, 28 skipped, 1 failed: one *Investigation* test clicked the scene photograph using a position measured before our new help text moved it. We corrected the test to measure the position again (same assertions, nothing disabled) and it passes; the final run above confirms it. Run them yourself: `npm install` then `npm test` ([playwright.config.mjs](playwright.config.mjs), [tests/](tests/)). Limits: the tests run in one browser engine against the live database; they check technical behaviour and are not user testing; camera scanning and offline use are not covered on real phones.

### 1.5 Where the code is
Seals and crypto: [`app/core.js`](app/core.js) · multiplayer client and UI: [`app/nasib.js`](app/nasib.js), [`app/story-ui.js`](app/story-ui.js) · case rules (server): [`supabase/story*.sql`](supabase/) · modes and navigation: [`app/modes.js`](app/modes.js) · Missing Half and scene game: `app/story-ui.js`, [`app/whatchanged.js`](app/whatchanged.js) · feed and sample world: [`app/feed-data.js`](app/feed-data.js) · business app: [`app/business.html`](app/business.html) · on-device AI: [`app/story-ai.js`](app/story-ai.js) · emergency tool: [`emergency.html`](emergency.html).

## 2. Problem and fit

**The problem.** Liwa's winter festival drew "more than 700,000 visitors" in 23 days in 2025/26 ([Abu Dhabi Media Office](https://www.mediaoffice.abudhabi/en/arts-culture/liwa-international-festival-2026-liwa-2026-highlights-al-dhafra-region-as-leading-winter-tourism-destination-in-abu-dhabi/)). The season ends and little gives visitors or residents a reason to explore Al Dhafra's farms, shops, crafts and quiet places the rest of the year. Festival attendance is not unique users; we make no claim about seasonal business losses.

**Users.** Al Dhafra residents, UAE domestic visitors, international visitors, and adult friend groups. Participants: independent shops, cafés, date farms, artisans and storytellers.

**Why Community track.** Athar connects people to each other and to local places through shared play, a Community feed, and a free way for local businesses to take part. Verified market context and sources: [docs/BUSINESS-MODEL.md §3](docs/BUSINESS-MODEL.md#3-verified-market-context). Earlier internal research notes (15 December): [docs/COMPETITION.md](docs/COMPETITION.md).

## 3. Evidence from real users

**n = 2.** Two residents of Al Dhafra (brothers) tested Athar together earlier and each gave individual written feedback on 19 December 2026. This is early feedback, not validation. Full report: **[docs/USER-TESTING.md](docs/USER-TESTING.md)**.

**1. Who tested it and how?** Two adult residents of Al Dhafra, confirmed in writing; they tried an early version together (our records: at the Liwa Festival, on their own phones; the exact date and build are not established). Each then answered seven questions separately. [Method and consent](docs/USER-TESTING.md#2-method) · [original confirmation and questions](docs/feedback/evidence/01-testing-confirmation-and-questions.png) · the earlier film [athar-milestone3.mp4](athar-milestone3.mp4). Names are withheld (Participant A and B); verbal consent for the videos is team-reported, not written.

**2. What did we learn?** Ease of use 5.00/5, enjoyment 4.75/5, multiplayer 5.00/5 (overall mean 4.92, equally weighted, n = 2). Both said it made them want to explore Al Dhafra and would use it again. Different favourites: discovering local places, and Community and photography. [Original answers](docs/feedback/evidence/02-individual-feedback.png) · [results chart](docs/feedback/results.svg) · [data](docs/feedback/responses.csv) · [findings](docs/USER-TESTING.md#7-what-we-learned).

**3. What did we change because of it?** Clearer hints (visible Stuck? bar, two-step scene hint) and more of Al Dhafra to explore (stamp-only places): **implemented, awaiting retesting by users**. More mysteries: **planned, not built**. [Traceability table](docs/USER-TESTING.md#8-what-we-changed-because-of-their-feedback) · [before and after](docs/USER-TESTING.md#9-before-and-after) · code: [`app/story-ui.js`](app/story-ui.js), [`app/whatchanged.js`](app/whatchanged.js), `index.html` · tests: [`tests/modes.spec.mjs`](tests/modes.spec.mjs), [`tests/story.spec.mjs`](tests/story.spec.mjs).

**Not claimed:** significance, retention, spending, that the brothers retested the changes, or written consent. **Pending:** published testing footage (held by the team), a wider test with unrelated adults. The feedback form inside the app has 0 real submissions; the WhatsApp answers are not entered into it.

## 4. Novelty

What we built that we believe is distinctive, with where to see it. We make no claim of worldwide uniqueness.
- **Asymmetric two-player investigations.** Each player holds different evidence; the answer sits on the server; the case needs both halves ([docs/STORY.md](docs/STORY.md)).
- **Physical exploration.** The ending and buried discoveries open only after scanning a place's own signed, rotating Seal ([§1.2](#12-architecture-and-data-flow)). The Seal is a verified scan, not proof of presence.
- **Community contribution.** Notes and halves left at places for the next visitor; a notice when someone finds yours.
- **On-device AI.** Suggestions and speech run in the browser, no content sent to an AI provider.
- **Local identity.** Arabic-first editorial design built on Sadu weaving, not a generic game skin ([docs/DESIGN.md](docs/DESIGN.md), [docs/ATHAR-DESIGN-SYSTEM.md](docs/ATHAR-DESIGN-SYSTEM.md)).

**Competitor comparison:** **[docs/COMPETITOR-ANALYSIS.md](docs/COMPETITOR-ANALYSIS.md)**, from official pages (Liwa festival app, Experience Abu Dhabi, Questo, Pokémon GO, Geocaching, The Past Within, Actionbound, Explore Abu Dhabi, naha, Kunooz, VoiceMap). It shows who already does asymmetric co-op, QR or GPS check-ins, persistent logs and partner rewards, and why our claim is the combination for Al Dhafra, not any single feature.

## 5. Feasibility and impact

Full document: **[docs/BUSINESS-MODEL.md](docs/BUSINESS-MODEL.md)**. Its first local business collaboration, Al Khairat House, is documented in [section 6](#6-local-partnership-bonus) below. In short: core play and Community stay free; basic business listings and participation are free; purchases go directly to the business with no Athar commission in the pilot; revenue is planned from commissioned cultural campaigns and optional advanced business services; cultural contributors are paid when work is funded. Costs, three scenarios and break-even are worked out there. **Every financial figure is a labelled assumption, not an achieved result.** Athar has no revenue today.

## 6. Local partnership (bonus)

**Confirmed local business collaboration with Al Khairat House for Foodstuffs Trading (بيت الخيرات لتجارة المواد الغذائية), documented on 19 December 2026.** We are not claiming the bonus has been awarded; the evidence is here for the judges to assess.

<p align="center"><a href="docs/partnerships/khairat-house/EVIDENCE.md"><img src="docs/partnerships/khairat-house/evidence/02-feedback-and-consent.jpg" alt="The shop's signed consent message in the original WhatsApp conversation" width="300"></a></p>

| | |
|---|---|
| 1. Partnership overview | [docs/partnerships/khairat-house](docs/partnerships/khairat-house/README.md) |
| 2. Original WhatsApp screenshots (large) | [EVIDENCE.md](docs/partnerships/khairat-house/EVIDENCE.md) · [confirmation](docs/partnerships/khairat-house/evidence/01-collaboration-confirmation.jpg) · [feedback and consent](docs/partnerships/khairat-house/evidence/02-feedback-and-consent.jpg) · [photographs](docs/partnerships/khairat-house/evidence/03-photograph-contribution.jpg) · [supportive message](docs/partnerships/khairat-house/evidence/04-additional-confirmation-contact-withheld.jpg) |
| 3. English translations (Arabic beside each) | [EVIDENCE.md](docs/partnerships/khairat-house/EVIDENCE.md) |
| 4. Logo and photographs supplied by the shop | [logo](docs/partnerships/khairat-house/photos/business-logo.png) · [storefront](docs/partnerships/khairat-house/photos/storefront.jpg) · [fruit and vegetables](docs/partnerships/khairat-house/photos/fresh-produce.jpg) |
| 5. Location | [Google Maps](https://maps.app.goo.gl/USkzBWRjH71iQsBNA?g_st=awb) |
| 6. In the live app | [open Athar](https://loliamro.github.io/athar/) → Investigation → Places → "A real shop in Madinat Zayed" (also a card in Community → For You); screenshots in [integration/](docs/partnerships/khairat-house/integration/) |
| 7. Business portal | [business.html?shop=khairat](https://loliamro.github.io/athar/app/business.html?shop=khairat) (form prepared; nothing is created until the owner presses Create) |

**What the evidence shows:** the representative confirmed the collaboration with Team Athar, agreed to the shop's inclusion in the app and to trying suitable services, gave feedback, sent photographs, and consented to the conversation being used as competition evidence (including on GitHub).
**What it does not show:** financial sponsorship, a signed contract, sales, customer visits, approved discounts or rewards, a live Seal, or completed business-portal testing. Contact: the representative's number is withheld from the public copy and available to the organizers on request.

## Known limits
Arabic text needs a native-speaker read. Camera scanning and offline use are not tested on real phones. Mirfa and Delma have few photographs and none for coffee or crafts. The demo video predates the current build. Some older documents describe earlier builds; see the note at the top of the README history section.
