# Athar (أثر): the Living Thread of Al Dhafra

[![Athar](screenshots/banner.png)](https://loliamro.github.io/athar/)

**[Open Athar →](https://loliamro.github.io/athar/)** · [Host portal](https://loliamro.github.io/athar/app/host.html) · [What makes it different](docs/DIFFERENT.md) · [3-minute demo](docs/DEMO-STORYBOARD.md)

Tatweer Hackathon Edition 2 · Community Track · Team SDG (Amr Jallad, Mohammad Abu Zahra, Mousa Herzallah).

**Athar is one woven fabric of real encounters that several people complete over time, at real places in Al Dhafra.** A farmer's palm across a year of seasons, a Sadu strip across six weavers, a grandfather's memory recorded, transcribed, translated and read aloud: each is a thread. Its woven bands are the stages people have finished, in their own colours; its loose ends are the stages waiting for someone.

- **Pull a loose end** (or press Enter) and the thread unrolls into its **letter**: the host's words, every contributor's part, and what is needed next.
- **At the place, scan its Athar Seal**: a code signed by the place's own device, new every 30 seconds. The place's threads come forward.
- **Hold to stitch** your part in, with a 5-second undo. Leave a message folded in for whoever completes the next stage; they **peel** it open.
- **Come back for real reasons:** someone continued what you started, the host shared what happened next, the artifact was finished, or you were invited back for the harvest.
- **Hosts** (farms, crafts, kitchens, small businesses) create encounters with real stage dependencies, show their live Seal, publish updates, invite contributors back, take reservations, redeem one-time benefits, and see impact counted from real events.
- **Safety** is always one tap away: 999 police, 998 ambulance, heat guidance, water and shade at each place, and a family journey check-in that is shared only when you choose.

English and Arabic (right to left) throughout. No feed, likes, leaderboards, streaks or points economy.

## Status (12 December 2026)
| | |
|---|---|
| Visitor app, host portal, bilingual UI, safety layer | Working; automated tests at 3 phone sizes (`npm test`) |
| Shared backend (Supabase) | Built: [schema and access rules](supabase/schema.sql), [Seal validator](supabase/functions/validate-seal/index.ts). **Needs a Supabase project** to go live ([docs/BACKEND.md](docs/BACKEND.md)). Until then the app runs in a clearly labelled **demo mode** (one browser only) |
| Real two-phone test | Not done yet: [checklist](docs/TWO-DEVICE-TEST.md) |
| Arabic copy | Drafted by the team; needs a native review |

## Documents
- [Audit of the previous version](docs/AUDIT.md) · [Three prototypes and the choice](docs/EXPLORATION.md) · [Design system](docs/DESIGN.md)
- [Backend setup](docs/BACKEND.md) · [Deploy](docs/DEPLOY.md) · [Two-phone test](docs/TWO-DEVICE-TEST.md) · [Demo storyboard](docs/DEMO-STORYBOARD.md) · [What makes Athar different](docs/DIFFERENT.md)
- Earlier versions: [v1 (buried in the sand)](v1.html), [publication](publication.html), [dune](dune.html), [classic](classic.html), and branch `archive/v1-buried-in-the-sand`. The previous README is in [docs/README-v1.md](docs/README-v1.md).

## Credits and licences
- **Fonts:** Reem Kufi, IBM Plex Sans Arabic, Bricolage Grotesque, IBM Plex Mono (SIL OFL).
- **Libraries:** jsQR (Apache-2.0), qrcode-generator (MIT), Supabase JS (MIT, loaded only in live mode).
- **Photos and ornaments** (earlier versions): Wikimedia Commons, NASA, Naqsh (CC0); see `assets/dune/manifest.json`.
- **Tests:** Playwright (Apache-2.0).
- **Sample data:** the encounters, people and places in demo mode are samples, labelled as such in the app.
