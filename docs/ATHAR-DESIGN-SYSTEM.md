# Athar design system (permanent)

Direction: **experimental Arabic editorial x modern Emirati identity.** Athar looks like a contemporary Arabic studio's publication about Al Dhafra. Future work extends this file; it does not replace it.

## Origin
- Original design commit: `26015e564508b646ca40913e0910d95abcad0f4e`
- Original documentation: `docs/DESIGN.md` (at that commit)
- Original studies: `screenshots/studies-abc.png`, `dev/studies.html`
- Three directions, all kept: A typographic futurism, B digital weaving (Al Sadu), C cultural collage.

## Fonts (self-hosted in `assets/fonts/`, OFL)
| Use | Face | CSS variable |
|---|---|---|
| Arabic display, location names, mode words | Reem Kufi | `--ar` |
| Arabic interface, body, buttons | IBM Plex Sans Arabic | `--arui` |
| English display and interface | Bricolage Grotesque (variable) | `--en` |
| Numbers, dates, coordinates, episode numbers | IBM Plex Mono | `--mono` |
Arabic: no letter-spacing, no per-letter animation, connections preserved.

## Palette (tokens in `index.html :root`)
Vermilion `#ED432B` (`--v`) · Ultramarine `#2538D9` (`--u`) · Saffron `#F3C43D` · Ivory `#F5EFE3` (ground) · Ink `#191919` (`--k`) · Date green `#425D43`.
Never every colour on one screen. No extra greys, no gradients.

## Two modes, one identity
| | Investigation, التحقيق | Community, المجتمع |
|---|---|---|
| Accent | Vermilion | Ultramarine |
| Content | One case, one objective, one action; evidence; places; partner | شو صاير؟ headline, 24-hour stories row, continuous feed, friends, messages |
| Never shows | The social feed, stories, promotions | Mystery interruptions |
| Bottom bar | Play, Places, Profile (3 only) | For You, Friends, Create, Messages |
The switch (`app/modes.js`, `app/modes.css`) is two words under every masthead: big Reem Kufi Arabic over small mono English, active word coloured with a woven (`rule-teeth.svg`) underline. No pills. The mode and each mode's scroll position persist; new users start in Investigation.

## Terminology (never mix)
Game: Investigation التحقيق, Case القضية, Episode الحلقة, Half نصف, Clue دليل, Evidence الأدلة, Suspect المشتبه به, Hint تلميح.
Social: Story قصة (24 hours only), Post منشور, Community المجتمع, Friends الأصدقاء, Messages الرسائل.
"Story" never names the mystery.

## Photography, collage, weaving
- Treatments in `assets/dune/photo/`: vermilion and ultramarine duotone, halftone, riso, threshold. Plain photographs (`assets/photo-plain/`) where a post needs to look like a photograph.
- Cultural collage: arch masks, taped prints, tickets, destination stamps (`assets/dune/stamps/`).
- Weaving: Sadu-informed bands from `assets/dune/weave/` identify places and people; `rule-teeth.svg` is the separator.

## Spacing and layout
Full-width imagery, ink rules instead of shadows, square edges, 18 px page gutter, no rounded card around every post. Mobile uses the whole viewport.

## RTL
Every screen works right to left. Mixed text takes direction from its first letter (`dir="auto"`). Numbers stay Western digits in mono.

## Prohibited
Generic rounded cards, drop shadows, gradients, pill segmented controls, emoji or new icon sets, new fonts, animation libraries, stock "desert" heroes, cartoon camels or palms, photographs of real strangers for sample accounts, invented engagement presented as real.
Safety screens (998, ride check-in) stay plain, large and high contrast, and separate from gameplay.

## Investigation structure (19 December 2026)
- **Play**: one cinematic case card, one objective, one primary action; the torn Half pair; two quiet doors under it: the **Journal** (an automatic woven timeline: discovered, connected, investigating, final deduction, then the clue board) and a **Quick game** (What changed?).
- **Places**: photographic place rows first, the schematic map after; a real shop (Khairat House) in its own block; each place's first tab is **Next visitor** (leave a clue, unlock it by scanning the signed Seal).
- **Profile**: posts, investigations, stamps, grains, rewards, Athar Rewind, settings.
- Game formats inside one system: **The Missing Half** (the Half pair and comparison), **What changed?** (`app/whatchanged.js`, example rounds, the added object is disclosed), **The Next Visitor** (buried notes at a place, verified by the Seal). No format is a navigation destination.
- **The Missing Half, played**: once a friend's evidence is shown, their alibis stay hidden on their torn half. Sliding (or tapping) joins the halves, the redacted bars give way to names, and a reveal states who is on neither page. **Look closer at the scene** (`openScene` in `app/whatchanged.js`) is the What-changed step inside the case: one object, tied to the remaining suspect's trade, was added to a licensed photograph (disclosed on screen). Then the accusation. A dot on Profile marks a real discovery of something you left.
