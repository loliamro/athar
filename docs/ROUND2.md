# Round 2: what was built, what is a simulation, what still needs real people (16 Dec 2026)

The backup of the version before this round is the branch `backup/before-round2`.

## Built and tested (automated, two separate "phones" against the live database)

| Brief section | What exists now |
|---|---|
| 2. A real whodunit | Episode 1 asks "Who took the star charts?" (spring 1970). Five suspects have motives: Rashid, Moza, Obaid, Hamad and the collector. Each friend's evidence (a ship's register, a wedding invitation, a clinic note, a falconry log, a port record) gives alibis to two suspects. One tap shares your evidence. The line-up crosses names out, and you accuse the one left together. There is no Accuse button until both halves are in. A wrong accusation says whose evidence clears that person, never who did it. Each culprit has its own explanation, and the farm visit then says where it happened. The culprit is drawn for each pair and stays on the server (`supabase/story-case.sql`). |
| 3. Journeys change other journeys | When a stranger finds a half you buried, your home opens with "Something you left behind has changed someone's story". The profile shows your traces as a chain: visitors before you, you, visitors after you. Strangers never see each other's names. |
| 4. Rewind | **What the Sand Remembers (ما يتذكّره الرمل)** (`app/rewind.js`): a full-screen desert film of real activity only.<br>• Scenes: your name, your photos, your place, your partner, your traces, what stayed in Al Dhafra, a desert identity, and a poster. A scene with no real data is skipped.<br>• Desert identities: الرحّال, الحارس, الدليل, الصقر, الواحة, الصدى and السراب. The identity is chosen by clear rules from your activity and explained with your own facts.<br>• Music is synthesised in the browser and starts only after a tap. Pause, skip, replay, mute and reduced motion are supported. It is offered from the profile and at the end of an episode. |
| 5C. Companion | "Ask the companion" inside the case answers five questions from the case as it stands: what happened, what you know, what is missing, who can help, and what you will unlock. It never names the culprit. |
| 6. Farmers as hosts | Owners record a voice welcome of up to a minute. Only people who came in person can play it (checked on the server, `supabase/story-host-voice.sql`).<br>Each offer has a price and a time ("Fri–Sat, 7–10 am"). Discover lists them with "Ask to book", which reaches the owner's request list.<br>Sales the owner marks as paid are counted in "How it is going". |

## Not done, or partly done (honest)

- **AI (section 5):**
  - The companion and the desert identities are rules, not machine learning. They are exact and cannot invent anything, but we must not call them AI.
  - The real AI in Athar is unchanged: on-phone suggestion of your piece, connections between moments and clues, and The Missing Minutes.
  - Clues are not adapted by AI to each player.
- **Visual refinement (section 7):** only the new screens (the case line-up, the companion, the film) were designed in this round. A full pass of every screen was not done.
- **Business (section 6):** there is no availability calendar or capacity per experience (only a "when" line), no collectibles, and the revenue view is the existing counts.
- **Rewind** is not offered automatically at the end of a season or year.
- **Skills (section 9):** no new third-party skills were installed, on purpose, so close to the deadline. The existing Impeccable skill guided design choices.
- **Simulations:** the farm stage runs on the labelled "Demo farm · Liwa" until a real farm joins. The feed's community posts are examples. Grains are stored on the phone.

## Needs real people (we cannot do this ourselves)

Use `docs/TESTER-KIT.md`. For this round, add:
- Can a new player solve the case without help?
- Do they understand the line-up?
- Do they open the companion?
- How do they react to the film?
- Can a seller record a welcome and add an experience without help?

Record times, steps and where they hesitate, in `docs/feedback/`.

## Our own evaluation (estimates, not results)

| Criterion | Strength now | Biggest remaining weakness |
|---|---|---|
| Innovation | Split evidence between friends, unlocked only at a real farm; stories passed on by strangers | Not yet seen in real use |
| Usability | One action per step; a line-up instead of puzzles; the companion | No new real testers on this version |
| Technical execution | Server-held answers, row-level security, signed Seals, 70+ browser tests | Shared-database tests can be slow |
| Community impact | Farms host chapters in their own voice; requests and bookings reach them | No real farm has joined yet |
| Economic sustainability | Optional products and bookings, paid in person and counted by the owner | No payment or fee model has been tested |
| Cultural identity | Arabic-first design, sadu, palms, falconry, pollination | Arabic needs a native review |
| Year-round engagement | Winter case, then spring when farms pollinate | Summer and autumn chapters are not written |
| Demonstrability | Demo farm, trailer, the film, the milestone video | A judge alone needs a second phone |
| Memorability | "Nobody has the full story" and What the Sand Remembers | — |
