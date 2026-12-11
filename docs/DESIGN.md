# Athar design system: experimental Arabic editorial × modern Emirati identity

Athar looks like a contemporary Arabic studio's publication about Al Dhafra, not a desert-themed app. Identity lives in the structure (type, colour blocks, woven identities, print treatments), not in decoration around generic cards.

## How it was made
Three studies were built and rendered side by side ([screenshot](../screenshots/studies-abc.png), source: [`dev/studies.html`](../dev/studies.html)):
- **A · Typographic futurism:** oversized Arabic, solid colour blocks, editorial photography.
- **B · Digital weaving:** a modular, Sadu-informed band system used as structure.
- **C · Cultural collage:** photographic cut-outs, print textures, stamps.

The production identity keeps: **from A** the giant cropped Arabic statements, colour blocks and word-based navigation; **from B** woven identities for places, people and squads, season multipliers as colour blocks, weave rules; **from C** arch and ticket masks, duotone/halftone/riso photography, traces as taped prints, collectible stamps.

## Buried in the sand (12 Dec 2026)
Athar is reshaped around one mechanic: **notes, photos and gifts buried at real places, opened only by someone standing there** (proved by the live Seal).
- **Home:** الرمل يحفظ. "The sand keeps it." Two counts (notes buried, dug up today), each place as a row of halftone dunes, one per waiting note, with season locks in vermilion, and a short "dug up today" line.
- **Dig:** after sealing a visit, the place's mounds appear. Press and hold about one second: the dune sinks and the note is revealed. Letting go early lets the sand fall back. Keyboard: hold Space or Enter. Digging is allowed for one hour after sealing.
- **Bury:** next to "Leave a trace", choose "Bury a note": text and an optional photo; who can dig it up (anyone here, only the next person, my family, future me); and when it opens (right away, or a later season).
- **Rules:** you cannot dig your own notes (except future-me notes, on a later visit); "next person" notes disappear once dug; season-locked notes show their season; gifts add grains once.
- **Place page:** opens on a Buried tab; without a fresh Seal it shows the mounds locked and a "Seal a visit here to dig" button.
- **Navigation:** Today, Places, **Dig here** (centre), Oasis, My Athar. My Athar lists your buried notes and their status.
- **Honest limits:** sample notes are prototype data; your notes stay on your phone until the shared server exists.

## Features first (12 Dec 2026, now the "Also in Athar" rail)
Team feedback: calling Athar a social app makes it look like every other app. The idea is unchanged, but the app now leads with what only Athar does:
- Opening: **زُر. اختم. اكسب. Visit. Seal. Earn.** "Every real visit to Al Dhafra, proven and rewarded."
- A rail of five live posters, one per feature, each opening that feature: the Seal (a real 30-second countdown), Golden Drop (live timer), Place Cup (season multipliers and the current leader), palm adoption, safe rides.
- "Sealed visits today" and "Live from the places" replace social labels; posts keep the "Sealed at …" proof line.
- Navigation: Today, Places, **Seal a visit**, Oasis, My Athar. No "feed", "post" or "profile".

## Social layer (12 Dec 2026, superseded by Features first)
Testing showed two problems: the opening screen (a giant place name, season blocks, a map tab) read like a tourism app, and nothing said "social". The long-scroll publication is kept, with a social layer on top:
- The first intro slide and the opening of the feed say what Athar is: **"شو صاير؟ What's happening in Al Dhafra, posted only by people who are really there."**
- A post box ("Share what's around you… Post") and an **Out today** row of the people who posted, like any social app.
- Every post starts with who posted it, their role, and a proof line: **Sealed at Tal Moreeb · 2 h ago**. The Seal is the one thing ordinary social apps cannot show.
- More everyday posts between the editorial pieces; a "For you" label.
- Navigation in social terms: Feed, Places, Post, Oasis, Profile.

## Tried and set aside: a daily edition (12 Dec 2026)
The first production layout read like an ordinary media app: a long scroll of mixed posts, five tabs and a busy header. The structure now follows a printed edition:
- **Today is a finite edition of 8 full-screen pages**, one story each, turned sideways. The cover carries the season blocks, the giant الظفرة and a contents list; the last page says the edition is over and sends you outside ("The rest is outside"). There is no infinite scroll.
- **The thread** at the bottom is a woven line, one segment per page in that story's weave. It shows where you are, what you have read and where the edition ends, and tapping a segment turns to that page.
- **Four destinations instead of five:** Today, Atlas, Leave a trace, Me. The Oasis lives inside Me, because palm, family and stamps are personal.
- **Atlas:** the satellite map fills the screen; places are a row of woven spines ranked by the Place Cup.
- **Me:** eight stamps (what you have, then what comes next), then one list of tools.
That layout is kept as `edition.html`; the publication without the social layer is `publication.html`.

## Palette
Vermilion `#ED432B` · Ultramarine `#2538D9` · Saffron `#F3C43D` · Ivory `#F5EFE3` (ground) · Ink `#191919` · Date green `#425D43`. Light ground; never every colour on one screen.

## Type (self-hosted, OFL)
| Role | Face |
|---|---|
| Arabic display | Reem Kufi (geometric Kufi sits on the weave grid) |
| Arabic UI | IBM Plex Sans Arabic |
| Latin display + UI | Bricolage Grotesque |
| Data, numbers, coordinates | IBM Plex Mono |
Arabic is real text with meaning, never decoration; no letter-spacing or per-letter animation on Arabic.

## The Athar weave
Al Sadu is a warp-faced plain weave with narrow bands of geometric designs in rhythmic repetition and symmetry; its named designs include Asnan Al Khail (horse teeth), grain, the tree and a chain of rings for unity (sources: [UNESCO](https://ich.unesco.org/en/RL/00517), [Abu Dhabi Culture](https://abudhabiculture.ae/en/learn/cultural-resources/al-sadu), [Wikipedia](https://en.wikipedia.org/wiki/Al_Sadu)). The Athar weave rebuilds those structures as an original system: a half sequence of bands mirrored for symmetry, two or three inks on a ground. Every place, person and squad gets a deterministic weave from its id. It does not copy any specific textile.

## Rules
- No beige desert hero, no cartoon camels or palms as filler, no identical rounded cards, no gooey blobs, no emoji icons.
- Safety screens (ride check-in, overdue alert, 999) stay plain, large and high-contrast.
- Every screen works in Arabic (right to left) and English; mixed paragraphs take their direction from their first letter.
- Motion: five studies in `assets/dune/motion.css`, all off under reduced motion.

## Assets
153 files in `assets/dune/`, built by `scripts/build_assets.py`, listed with source, author, licence and use in `assets/dune/manifest.json`, viewable in [`dev/gallery.html`](../dev/gallery.html).
- Naqsh ornaments: CC0 1.0 (original assets only; the bundled Tabler/Material icon sets were not used). Sanitised: no scripts, handlers, external references or foreignObject.
- Photos: Wikimedia Commons (CC BY, CC BY-SA, CC0, public domain), treated; credits in the README and manifest.
- Generators considered: evoluteur/islamic-patterns (MIT), vladstudio/patterns (MIT), haruway/tonestamp (MIT), paper-design/shaders (Apache-2.0). Their code was not executed or bundled: equivalent original Python/SVG/CSS was written instead to keep the app dependency-free and fast on phones.
