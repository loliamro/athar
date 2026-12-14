# Athar (أثر)

[![Athar: the sand keeps it](screenshots/banner.png)](https://loliamro.github.io/athar/)

**[Open the live app →](https://loliamro.github.io/athar/)** · [Keeper app](https://loliamro.github.io/athar/app/business.html) · [Screenshots](SCREENSHOTS.md) · [Design system](docs/DESIGN.md)

## الرمل يحفظ أصواتهم: the sand keeps their voices

**Athar keeps the voices of Al Dhafra's people at the places they talk about:**
- a grandmother on the dune where her family camped
- a farmer under the palm his father planted
- a café owner who remembers the road before it was paved

**From far away you hear them through the sand.** The voice is muffled: you hear its warmth, not its words, and the transcript stays hidden. **Stand there, and every word is clear.** You prove you are there by scanning the keeper's live Seal (a signed code that changes every 30 seconds) or by your location. Then you **answer the person who spoke**, in your voice or in writing, and they can answer you back.

**Why it matters:**
- Al Dhafra's knowledge lives in people's voices, and most of it has never been recorded.
- Over 700,000 people passed through the Liwa festival in 23 days ([WAM](https://www.wam.ae/en/article/bywhjcw-liwa-international-festival-2026-welcomes-over)) and heard almost none of it.

**Why people come back:**
- A voice can open only in a season, for example the date harvest in July.
- Keepers add new voices.
- The person you answered answers you.

There are no points, no feed and no likes.

| Who | Athar gives them | They give |
|---|---|---|
| **Visitors** | A place told by its own people, heard only by being there | Visits and answers |
| **Families and schools** | A way to keep an elder's memories where they belong | The voices, with consent |
| **Farms, cafés, craftspeople** | People travel to hear the voices and are at the door when they do. Their answers are direct, human feedback. | A place to stand, the Seal, their story |

**Links:**
- [Open Athar](https://loliamro.github.io/athar/)
- [Athar for keepers](https://loliamro.github.io/athar/app/business.html): set up a place, record voices, show the Seal, answer visitors
- [Why Athar exists, the feature triage and the requirements](docs/VOICES.md)

**Try it on one phone:**
1. Open the keeper app and record a voice.
2. Open Athar.
3. The place is there, muffled.
4. In the keeper app, open **Seal**, then **Copy code**.
5. In Athar, open **I am here**, then **Paste the code**. Every word is now clear.

**Publishing to every phone:** a keeper taps **Send to the Athar team**. The team checks consent, then runs `node scripts/publish-voice.mjs <file>`, and the voice reaches every phone through `voices/voices.json`. Answers between different phones need the shared server ([docs/BACKEND.md](docs/BACKEND.md)).

**Tests:** run `npx playwright test`. This covers the first-time visitor, the keeper recording with consent, a visitor far away and at the place, answering by voice and by writing, the keeper answering back, the Seal refusing expired, forged and mismatched codes, location unlock, Arabic, and publishing.

---

## The earlier version (kept at [feed.html](https://loliamro.github.io/athar/feed.html))

## الرمل يحفظ: the sand keeps it

**Athar lets you bury a note, a photo or a gift at a real place in Al Dhafra. It opens only for someone who stands there.**

Every place has an **Athar Seal**: a code on its screen, signed by the place, that changes every 30 seconds, so a screenshot or a forwarded code does not work. Scanning it proves you are there. Then you can:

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

**Prototype note:** sample notes come from the sample accounts. Your own notes are stored on your phone; opening them on other phones needs the shared Athar server, the next build step.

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

Many hackathon teams will build a social feed. Athar is now built around one mechanic no feed has: notes that can only be opened by standing at the place. The opening screen says **الرمل يحفظ. The sand keeps it.**, counts the notes buried across Al Dhafra, lists each place with its mounds and season locks, and shows what was dug up today. Every place page opens on its **Buried** tab. Navigation: Today, Places, **Dig here**, Oasis, My Athar. Details in [docs/DESIGN.md](docs/DESIGN.md).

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

## Working core (Milestone 3)

| App | Link |
|---|---|
| Visitor app: scan, points, rewards, moments, ride check-in | https://loliamro.github.io/athar/ |
| Business app: the Athar Seal and reward confirmation | https://loliamro.github.io/athar/app/business.html |

Check-ins are proven with **signed, rotating codes** (ECDSA P-256 via the browser's Web Crypto API): the business phone's private key never leaves the device, and each code expires within about a minute. How it works, what was tested, known limits and the tester plan: [docs/TESTING.md](docs/TESTING.md).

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
