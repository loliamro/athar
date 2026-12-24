# Athar (أثر)

[![Athar: the sand keeps it](screenshots/banner.png)](https://loliamro.github.io/athar/)

## Watch Athar — Official Product Film

[![Watch Athar: the official product film (3 min 30 s)](assets/film/athar-film-thumb.jpg)](https://loliamro.github.io/athar/film.html)

**[Watch the Film →](https://loliamro.github.io/athar/film.html)** · 3 min 30 s

### Nobody has the full story. · ما أحد عنده القصة كاملة.

A mystery for two, set in the real places of Al Dhafra. Team SDG, Tatweer Hackathon Edition 2, Track 2: Community.

**[Try the working app →](https://loliamro.github.io/athar/)** · **[JUDGES.md: all evidence by scoring criterion](JUDGES.md)** · [Business app](https://loliamro.github.io/athar/app/business.html) · [Official product film](https://loliamro.github.io/athar/film.html) · earlier demo video: [recorded 16 Dec on an earlier build](athar-demo.mp4)

## The problem and the idea

Liwa's festival brought "more than 700,000 visitors" in 23 days last winter ([Abu Dhabi Media Office](https://www.mediaoffice.abudhabi/en/arts-culture/liwa-international-festival-2026-liwa-2026-highlights-al-dhafra-region-as-leading-winter-tourism-destination-in-abu-dhabi/)). Then the season ends, and little gives people a reason to explore Al Dhafra's farms, shops, crafts and quiet places the rest of the year.

Athar gives you a reason. You and a friend each get a different half of a case, *Who took the star charts?* (fiction, set in 1970 Liwa). Neither of you can solve it alone. The ending and the things people leave behind open at real places, when you scan the place's own signed Seal. Local businesses join for free and choose what they offer.

## What is different
Asymmetric co-op, location games, QR hunts and logs left for others all exist elsewhere; our [competitor analysis](docs/COMPETITOR-ANALYSIS.md) names them. Athar's difference is the combination for one region: a two-player mystery where each person holds different evidence, signed place Seals, contributions for the next visitor, a Community side, and free participation for local businesses.

## Two modes

| | |
|---|---|
| **Investigation (التحقيق)**: the mystery. *Play*: one case, one objective, one action; the torn Half, the Journal and a quick game. *Places*: what is waiting at each place. *Profile*. | **Community (المجتمع)**: *For You*, Friends, Create and Messages. 24-hour stories with location stamps, a photo-led feed and conversations. The feed is example content from made-up accounts, clearly separated from real activity. |

| Play | The Missing Half |
|:--:|:--:|
| <img src="screenshots/current/play.png" width="360" alt="Play: the case card with the torn Half"> | <img src="screenshots/current/missing-half.png" width="360" alt="The two halves joined, revealing who has no alibi (interactive demo)"> |
| **Community** | **Places** |
| <img src="screenshots/current/community.png" width="360" alt="Community: stories row and feed"> | <img src="screenshots/current/places.png" width="360" alt="Places, including the partner shop"> |

Screenshots were captured on 19 December 2026 from the deployed app at phone width (the Missing Half screen is from the labelled interactive demo, with a demo friend). Earlier screens: [SCREENSHOTS.md](SCREENSHOTS.md) (historical).

## Local Business Partnership

<table><tr>
<td width="200" align="center"><img src="docs/partnerships/khairat-house/photos/business-logo.png" width="180" alt="Al Khairat House logo"></td>
<td><b>Al Khairat House for Foodstuffs Trading</b> · <b>بيت الخيرات لتجارة المواد الغذائية</b><br>Madinat Zayed, Al Dhafra<br><b>Confirmed local business collaboration, 19 December 2026</b><br>The shop's representative, Ahmed Salem, confirmed in writing that the shop collaborates with Team Athar, agreed to be included in the app and to try suitable services, gave feedback, sent his own photographs and agreed that the conversation be used as competition evidence.<br><br>
<a href="docs/partnerships/khairat-house/EVIDENCE.md"><b>Original WhatsApp evidence with English translations →</b></a> · <a href="docs/partnerships/khairat-house/README.md">Overview</a> · <a href="https://maps.app.goo.gl/USkzBWRjH71iQsBNA?g_st=awb">Google Maps</a></td>
</tr></table>

<p align="center"><img src="docs/partnerships/khairat-house/photos/storefront.jpg" width="360" alt="The storefront of Al Khairat House, photograph supplied by the shop"> <img src="docs/partnerships/khairat-house/evidence/02-feedback-and-consent.jpg" width="200" alt="The original WhatsApp feedback and consent messages"></p>

**Find it in Athar:** open the [app](https://loliamro.github.io/athar/), go to *Investigation → Places* and choose "A real shop in Madinat Zayed" (also a card in *Community → For You*). Business app form: [business.html?shop=khairat](https://loliamro.github.io/athar/app/business.html?shop=khairat).
**Not claimed:** financial sponsorship, a signed contract, sales or visits, discounts, a live Seal. Those need the shop's own agreement and testing.

## Real-User Testing

Two residents of Al Dhafra tested Athar together, then each answered the same questions on their own. **n = 2, so this is early feedback, not validation.**

| Ease of use | Game enjoyment | Multiplayer experience |
|:--:|:--:|:--:|
| **5.00** / 5 | **4.75** / 5 | **5.00** / 5 |

Both said it made them want to explore more of Al Dhafra and that they would use it again. They each made one suggestion, and we acted on both: a visible **Stuck?** hint bar and a two-step scene hint (clearer hints), and **more of Al Dhafra to explore** in Places (stamp-only places; new mysteries are planned, not built). Neither has retested the changes. They are brothers, answers are self-reported, and the original test was on an earlier build.
[Full report](docs/USER-TESTING.md) · [Original WhatsApp evidence](docs/feedback/evidence/02-individual-feedback.png) · [Before and after](docs/USER-TESTING.md#9-before-and-after) · [Data](docs/feedback/responses.csv)

## Quick start

- **Play now:** open https://loliamro.github.io/athar/ on a phone. For two players, tap *Invite a friend* on *Play* and send the link. The exact steps are in [JUDGES.md §1.1](JUDGES.md#11-how-to-test-the-multiplayer-mystery-two-phones). *Try the interactive demo* simulates a friend and a farm on one phone (labelled DEMO).
- **Run locally:** `npm install`, then `npm run serve` (http://127.0.0.1:8765/) and `npm test` (Playwright with Microsoft Edge, three phone sizes).

## Where to find things

| You want | Go to |
|---|---|
| Evidence by scoring criterion | [JUDGES.md](JUDGES.md) |
| Architecture, data flow, real vs simulated | [JUDGES.md §1](JUDGES.md#1-working-mvp) |
| Real-user testing (n = 2) and the changes it caused | [docs/USER-TESTING.md](docs/USER-TESTING.md) |
| Competitors and what is different | [docs/COMPETITOR-ANALYSIS.md](docs/COMPETITOR-ANALYSIS.md) |
| Business model, finances, impact | [docs/BUSINESS-MODEL.md](docs/BUSINESS-MODEL.md) |
| Confirmed local partner: original WhatsApp evidence | [docs/partnerships/khairat-house](docs/partnerships/khairat-house/README.md) · [EVIDENCE.md](docs/partnerships/khairat-house/EVIDENCE.md) |
| Security notes and known limits | [docs/AUDIT.md](docs/AUDIT.md) |
| Design system | [docs/ATHAR-DESIGN-SYSTEM.md](docs/ATHAR-DESIGN-SYSTEM.md), [docs/DESIGN.md](docs/DESIGN.md) |
| Backend setup | [docs/BACKEND.md](docs/BACKEND.md) |

## Changes since Milestone 3 (15 December)

- Two clearly separate modes with a switch, an Arabic and English language button in every header, and one language at a time in the navigation.
- The case simplified to one objective and one action; the torn Half, an automatic Journal, and a scene step (*What changed?*) leading to the accusation.
- Places led by photographs; a "next visitor" tab at every place; a notice when someone finds what you left.
- A continuous Community feed, 24-hour stories, replies, profile pages and Messages (example content is labelled).
- A confirmed local business partner, Al Khairat House (19 December 2026): its profile, logo and photographs, directions and stamp are in the app. On 24 December the shop agreed, as reported by our team, to set up its own Seal; it is not switched on yet, and there are no rewards or offers.
- An anonymous six-question feedback form with an evidence export; a business model; this evidence page.
- **Latest full run, 24 December 2026 (app build `athar-v66`): 148 passed, 56 skipped (tests that run at one phone width), 0 failed.**
- **Permanent address: `https://loliamro.github.io/athar/` is printed on the team's badges as a QR code. Do not rename this repository or the GitHub account, make the repository private, or switch off GitHub Pages. Every push to `main` reaches the same address, so the badges never need a new code.**
- Automated suite, full run on 19 December 2026 at commit `e54cb39` (app build `athar-v59`): 119 passed, 28 skipped (tests that run at one phone width), 0 failed. Details: [JUDGES.md §1.4](JUDGES.md#14-verified-automated-tests).

## Honest limits of the current MVP

- One shop, Al Khairat House, has confirmed its collaboration in writing, but it has not switched on a live Seal; the interactive demo shows a labelled sample code for it. Real Seals need a place's own device.
- A valid Seal scan authenticates a signed code; it is not independent proof that someone is physically there.
- The feed, accounts, chat threads and some rounds are simulated example content.
- Real-user testing is two people, and the changes made from their feedback are not yet retested. A recording of the current build is pending.
- Camera scanning and offline use are not yet tested on real phones. The Arabic needs a native read.

## Team

Amro Kamal Jallad (leader), Mohammad Abu Zahra, Mousa Herzallah. Tools and AI used: on-device open-source models in the app (multilingual-e5-small, whisper-base) and Claude Code for development.

---

## Earlier README (kept as written, not the current MVP description)

*The sections below are the project's earlier README, preserved for history. Where they differ from the sections above (features, testing status, business model, partnership status), the sections above are current.*

## Why Athar exists

**Over 700,000 people came to Liwa's festival last winter, in 23 days** ([WAM](https://www.wam.ae/en/article/bywhjcw-liwa-international-festival-2026-welcomes-over)). Then the season ends. **Athar brings visitors back all year, to the farms, cafés and crafts that are in Al Dhafra every day.** Every visit is proven by the place's live, signed Seal; rewards are spent only at local businesses; and notes buried at real places, dug up in **AR**, give people a reason to return in another season. The pitch and its sources are in [docs/PITCH.md](docs/PITCH.md).

## الرمل يحفظ: the sand keeps it

**Athar lets you bury a note, a photo or a gift at a real place in Al Dhafra. It opens only for someone who scans that place's Seal.**

Every place has an **Athar Seal**: a code on its screen, signed by the place, that changes every 30 seconds. An old screenshot stops working after about a minute, but a code relayed within that minute would still work, so a valid scan is a verified scan, not independent proof that you are there. Then you can:

1. **Dig.** The place shows mounds of sand, one per buried note, in a list or in **AR** (point your camera at the ground; the notes sit around you). Press and hold to dig one up: a tip from the farmer, a photo from a visitor 11 days ago, a gift of grains from a business.
2. **Bury.** Leave your own note, and choose who can dig it up: **anyone who stands here**, **only the next person** (then it is gone), **your family**, or **future you** on your next visit. You can also lock it until a season ("opens in summer").

Why people come back: something is always waiting under the sand somewhere, a note can be meant for exactly the next person, and season-locked notes bring visitors back when places are quiet. Location apps use GPS, which can be faked; Athar notes open only with a signed, live Seal at the place itself.

| Also in Athar | |
|---|---|
| **Grains** | Every sealed visit earns grains, spent only at Al Dhafra businesses. Businesses can bury gifts of grains for the next visitor. |
| **Golden Drop** | A business switches on bonus hours (for example +200 from 4 to 5 PM) to bring visitors when it is quiet. |
| **Place Cup** | Places compete all year; summer visits count ×3. |
| **Traces and Shot of the week** | A public 24-hour trace, and a weekly photo contest per place, voted by people who really visited. |
| **Oasis** | Adopt a real palm in Liwa, collect 20 stamps, build a family oasis. |
| **Ride check-in** | Before the dunes, tell your group when you will be back. |

**Prototype note (15 December):** sample notes come from the sample accounts. Your own notes are stored on your phone; opening them on other phones needs the shared Athar server, the next build step.

Tatweer Hackathon Edition 2, Track 2: Community. Team SDG.

| What you do | How it works |
|---|---|
| **Seal a visit** | Scan the place's live Seal. Add a photo and a few words as a trace; traces fade after 24 hours. |
| **Earn grains** | Every sealed visit earns grains, spent only at Al Dhafra businesses. |
| **Golden Drop** | A business switches on bonus hours (for example +200 from 4 to 5 PM) to bring visitors when it is quiet. |
| **Shot of the week** | Each place runs a photo contest, voted by people who really visited. |
| **Place Cup** | Places compete all year; summer visits count ×3, so quiet seasons get visitors. |
| **Oasis** | Adopt a real palm in Liwa, collect 20 stamps, build a family oasis. |
| **Ride check-in** | Before the dunes, tell your group where you are going and when you will be back. |

Status: Check-in 2 submitted 10 December 2026. Working core due 15 December 2026 (Milestone 3).

---

## Reshaped around buried notes (12 December 2026)

Many hackathon teams will build a social feed. Athar is now built around one mechanic no feed has: notes that can only be opened by scanning the place's live Seal. The opening screen says **الرمل يحفظ. The sand keeps it.**, counts the notes buried across Al Dhafra, lists each place with its mounds and season locks, and shows what was dug up today. Every place page opens on its **Buried** tab. Navigation: Today, Places, **Dig here**, Oasis, My Athar. Details in [docs/DESIGN.md](docs/DESIGN.md).

## Design (11 December 2026): experimental Arabic editorial

The current app is a bilingual publication about Al Dhafra: giant Arabic typography, colour blocks, woven identities built on an original Sadu-informed system, and treated photography. See [docs/DESIGN.md](docs/DESIGN.md), the [asset gallery](dev/gallery.html) and [screenshots](SCREENSHOTS.md). Experiments: [thread.html](thread.html) (the Living Thread, 12 Dec; host portal at app/host.html, Supabase backend in supabase/). Earlier designs: [publication.html](publication.html) (before the social layer), [edition.html](edition.html) (daily edition experiment), [dune.html](dune.html), [classic.html](classic.html).

## The Dune (earlier design, 11 December 2026)

No tab bar and no post-by-post feed. Athar is a walk across a living dune landscape of Al Dhafra:
- **Places on the dunes:** Liwa Fort, Tal Moreeb, the date farms, Madinat Zayed and the Mirfa coast, each with its sand jar and Place Cup rank. The sky follows the real time of day.
- **One gooey sand button** opens Trace, Shot, Oasis, Ride and Pouch.
- **Traces:** instant moments left at a place by scanning its Athar Seal. The wind takes them after 24 hours.
- **Shot of the week:** a photo competition at every place, judged by people who really visited, with a prize from the local keeper.
- **Place Cup:** places compete all year; visits count ×1 in winter, ×2 in spring and autumn, ×3 in summer, so keepers create something for every season.
- **Sand jar and Four Seasons Seal:** each place fills a jar with a layer per season; visitors who leave a trace in all four seasons become a Dhafrawi of that place.
- **Oasis:** adopt a real date palm on a Liwa farm and follow it through the real date calendar with farmer updates; unlock plants, animals and objects (ghaf, oryx, falcon, dallah, Sadu, camel, gazelle, dhow) by playing; build a family oasis.

The previous design stays available at [classic.html](classic.html).

## Two modes (19 December 2026)
Athar now has two clearly separate experiences behind one switch under the header: **Investigation** (التحقيق), the mystery, one case and one action at a time; and **Community** (المجتمع), the 24-hour stories row, a continuously scrolling feed of example posts, friends and messages. "Story" now means only a 24-hour social story; the mystery is a case. The feed's posts are from made-up example accounts and say so. Design rules: `docs/ATHAR-DESIGN-SYSTEM.md`.

## Local partnerships
See **Local Business Partnership** at the top of this page and [docs/partnerships/khairat-house](docs/partnerships/khairat-house/README.md). Before 19 December the shop appeared in the app only from its public listing; that earlier state is superseded.

## Working core (Milestone 3)

| App | Link |
|---|---|
| Visitor app: scan, points, rewards, moments, ride check-in | https://loliamro.github.io/athar/ |
| Business app: the Athar Seal and reward confirmation | https://loliamro.github.io/athar/app/business.html |

Check-ins use **signed, rotating codes** (ECDSA P-256 via the browser's Web Crypto API): the business phone's private key never leaves the device, and each code expires within about a minute. How it works, what was tested, known limits and the tester plan: [docs/TESTING.md](docs/TESTING.md).

Libraries (loaded from jsDelivr at runtime): [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0) for scanning, [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) for drawing QR codes.

## The problem

| Gap | Evidence |
|---|---|
| Huge winter crowds, value stays at the festival grounds | Liwa International Festival drew 700,000+ visitors last edition. [1] |
| Summer is low season | One Liwa-area resort charges from AED 600 a night in summer and up to AED 3,000 at peak. [2] |
| Small local businesses have no loyalty programme | Points programmes work in Abu Dhabi (Baadr, Darna, Etihad Guest) but cover large brands or other goals, not small Al Dhafra businesses. [3][4] |
| Dune driving is the main draw and a real risk | This year the festival organisers, Abu Dhabi Police, Civil Defence and the Red Crescent launched a safety initiative; helmets are required on Tal Moreeb. [5][6] |
| The official festival app covers schedule, announcements and camping bookings | Athar adds what it does not: social, local rewards and group safety. [7] |

## The idea

1. **Snap and earn:** photos and short videos at verified places (location or QR) appear on a live map of Al Dhafra, with heritage camera filters (falcon, Liwa fort, sunset dunes). Squads compete; streaks reward return visits.
2. **Golden Drops:** a surprise spot goes live for one hour; the first visitors to snap it win big points, sending crowds to local businesses at quiet times and in summer.
3. **Local rewards:** points are spent only at Al Dhafra businesses: farms, cafes, crafts, hotels, young local guides.
4. **Dune Guardian:** riders check in their group, route and return time; opt-in live location, SOS, overdue alerts to the group, heat and sandstorm warnings.
5. **Safe Rider league:** points for helmet check-in, approved zones and on-time return, never for speed.
6. **Seasons:** all year, with the Grand Final at Liwa International Festival and a shareable "My Year in Al Dhafra" recap.

## Who in Al Dhafra gains

| Who | What they gain |
|---|---|
| Local businesses | Customers sent to them, a loyalty programme they could not run alone |
| Young people of Al Dhafra | Paid to host Golden Drops and quests |
| The region | Visitors beyond the festival grounds and in summer; anonymous heatmaps for planning |
| Visitors | Rewards, fun, and safer dune trips |

## Business model
Businesses pay a small fee per redeemed reward and per Golden Drop (paid marketing), plus sponsors for seasons and the Grand Final. Prices are assumptions until confirmed with local businesses.

The current community-first model, with sources, financial scenarios and impact measures, is in [docs/BUSINESS-MODEL.md](docs/BUSINESS-MODEL.md); it replaces the per-reward fee idea above.

## Plan
- **By 15 December:** web app with photo check-in, points, live map, a Golden Drop, rewards with real local partners, Dune Guardian and leaderboard. Tested by at least 2 real people at Liwa International Festival, with recording and written feedback.
- **By 19 December:** demo video, pitch deck, comparison with the official app, Baadr and loyalty apps, list of AI tools used.

## Assumptions and limits
- Dune Guardian alerts go to the rider's own group. Links to marshals or emergency services would need an official partnership.
- Location is opt-in. No personal data without consent; names removed before submission.
- Everything shown in the prototype (names, businesses, points) is sample data.

## Sources
1. WAM, Liwa International Festival visitors: https://www.wam.ae/en/article/bywhjcw-liwa-international-festival-2026-welcomes-over
2. The National, Liwa-area resort review: https://www.thenationalnews.com/travel/2026/05/17/aldhafra-resort-review-hotel-in-abu-dhabis-empty-quarter-is-full-of-life/
3. Gulf News, Baadr app: https://gulfnews.com/uae/environment/protect-the-environment-to-avail-discounts-in-abu-dhabi-through-new-baadr-app-1.85177437
4. Zawya, Aldar Darna loyalty: https://www.zawya.com/en/press-release/aldar-unveils-darna-digital-loyalty-programme-ee99k6x2
5. Abu Dhabi Media Office, festival safety initiative: https://www.mediaoffice.abudhabi/en/security/organising-committee-of-liwa-international-festival-2026-launches-safety-initiative-to-prioritise-visitor-and-participant-wellbeing/
6. Arabwheels, helmets on Tal Moreeb: https://www.arabwheels.ae/blog/?p=164615
7. Khaleej Times, official festival app: https://www.khaleejtimes.com/travel/uae-attractions/abu-dhabi-liwa-international-festival-2026-start-official-app

## Asset pack
- `assets/brand/`: mark, app icon, mono marks, English and Arabic wordmarks, lockup (all made for this project)
- `assets/icons/`: 19 line icons, 24 px grid, 1.6 stroke
- `assets/tokens.css`, `assets/tokens.json`: colour, type, radius and motion tokens
- Font: Readex Pro, SIL Open Font License, loaded from Google Fonts

## Photo credits (Wikimedia Commons)
| Photo | Author | Licence |
|---|---|---|
| [Moreeb dunes](https://commons.wikimedia.org/wiki/File:Moreeb_dunes.jpg) | Zamir | Public domain |
| [Moreeb](https://commons.wikimedia.org/wiki/File:Moreeb.jpg) | Slywire | CC BY-SA 4.0 |
| [Liwa Fort](https://commons.wikimedia.org/wiki/File:Liwa_Fort.jpg) | Riaksharma | CC BY-SA 4.0 |
| [Liwa oasis camels](https://commons.wikimedia.org/wiki/File:Liwa_oasis_camels.jpg) | Hendrik Scholz | CC BY-SA 1.0 |
| [Car Sand Race, Liwa International Festival 2022](https://commons.wikimedia.org/wiki/File:Liwa_Sports_Club_Car_Sand_Race_in_Liwa_International_Festival_2022.jpg) | DMPenAd | CC BY-SA 4.0 |
| [Liwa International Festival](https://commons.wikimedia.org/wiki/File:Liwa_International_Festival.jpg) | DMPenAd | CC BY-SA 4.0 |
| [Liwa Sunsets](https://commons.wikimedia.org/wiki/File:Liwa_Sunsets.jpg) | Almzo7e | CC BY-SA 4.0 |
| [Falcon uae](https://commons.wikimedia.org/wiki/File:Falcon_uae.jpg) | TaniaRudenskykh | CC BY-SA 4.0 |
| [Liwa Oasis](https://commons.wikimedia.org/wiki/File:Liwa_Oasis_-_panoramio.jpg) | Xiaotong Gao | CC BY-SA 3.0 |
| [Palm Grove in Abu Dhabi](https://commons.wikimedia.org/wiki/File:Palm_Grove_in_Abu_Dhabi.jpg) | Slywire | CC BY-SA 4.0 |
| [Desert near Qasr Al-Sarab](https://commons.wikimedia.org/wiki/File:Desert_near_Qasr_Al-Sarab.jpg) | Steven Sun | CC BY-SA 4.0 |
| [Liwa Oasis (1)](https://commons.wikimedia.org/wiki/File:Liwa_Oasis_-_panoramio_(1).jpg) | Xiaotong Gao | CC BY-SA 3.0 |
| [The desert in Qasr Al Sarab](https://commons.wikimedia.org/wiki/File:The_desert_in_qasr_al_sarab.jpg) | Kunfang98927 | CC BY-SA 4.0 |
| [Empty Quarter](https://commons.wikimedia.org/wiki/File:Empty_Quarter.jpg) | Almzo7e | CC BY-SA 4.0 |
| [Rub al Khali 002](https://commons.wikimedia.org/wiki/File:Rub_al_Khali_002.JPG) | Nepenthes | CC BY-SA 3.0 |
| [Moreeb001](https://commons.wikimedia.org/wiki/File:Moreeb001.jpg) | Nepenthes | CC BY-SA 3.0 |
| [Qasr al Sarab](https://commons.wikimedia.org/wiki/File:Qasr_al_sarab.jpg) | Darthjipsu | CC BY-SA 4.0 |

Photos are shown unmodified and linked from Wikimedia Commons. Usernames, posts and captions in the prototype are sample data.

## Team
SDG: three registered team members.
