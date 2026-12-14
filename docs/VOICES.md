# Athar: the sand keeps their voices

## What Athar is for

Al Dhafra's knowledge lives in people's voices:
- how to read a dune
- when to pollinate a palm
- what Liwa was like before the road
- the names of the Sadu patterns
- the songs of the date harvest

Most of it has never been recorded, and the people who carry it are getting older.

Meanwhile over 700,000 people pass through the Liwa festival in 23 days ([WAM, Feb 2026](https://www.wam.ae/en/article/bywhjcw-liwa-international-festival-2026-welcomes-over)), and almost none of them hear any of it. Outside festival weeks, the farms and small places have no story that pulls anyone in.

**Athar keeps the voices of Al Dhafra's people at the places they talk about.**
- **From far away,** you hear a voice muffled, as if through sand: its warmth, not its words. The transcript stays hidden.
- **Standing there,** it is clear. Presence is proved by the keeper's live Seal, or by your location.
- **You can answer the person who spoke,** in your own voice or in writing, and they can answer you back.

**Category:** a *place-bound oral archive*, a listening layer for a region.

## Why each group takes part

| Who | Why they take part | What they give |
|---|---|---|
| Visitor | To hear a place from its own people, which no guidebook, map or feed has. They come back for seasonal voices, new voices and the keeper's answers. | Visits, and answers (thanks, questions, their own memories) |
| Resident or family | To record a grandparent's memories before they are lost, kept where they belong and heard by people who travel to that spot | The voices |
| Business (farm, café, craftsperson) | People travel to hear the voices, and they are at the door when they do. Answers are direct, human feedback. It is not ads or vouchers. | A place to stand, the live Seal, often their own story |
| School | Students record elders as a heritage project (the recording kit below) | Voices, with consent |

**Year-round relevance:**
- A voice can be locked to a season, for example the date harvest in July, or Moreeb in winter. You can only hear it at that place, in that season.
- Keepers add new voices.
- Answers arrive when they arrive.

None of this is a streak, points or a leaderboard.

## Feature triage (from the feed version, kept at `feed.html`)

| Feature | Decision | Why |
|---|---|---|
| Live Seal (signed code that rotates every 30 s) | **Retain** | It is now the "I'm here" key |
| Buried notes opened only at the place | **Merge** | They become voices, with their real point: who is speaking |
| Season-locked notes | **Retain** | They are a seasonal voice |
| Posts and feed, likes | **Remove** | Not a feed. Instagram already does this. |
| Grains, rewards, Golden Drops, Place Cup, stamps | **Remove** | They were artificial engagement. Without rewards, faking presence gains nothing, so a location check is enough where there is no Seal. |
| AR dig camera | **Remove** | Novelty without purpose |
| Map and places tab | **Replace** | Places are listed as layers of sand, with no map |
| Bottom navigation | **Remove** | Two views: the layers, and a place |
| Business app (rewards, drops) | **Replace** | The keeper app: Seal, record voices, read and answer |
| Opening animation | **Improve** | Kept short. Tap to skip. |

## Requirements matrix

| # | Problem | Solution | Priority | Screens | Backend | Acceptance |
|---|---|---|---|---|---|---|
| 1 | No reason to be physically there | Voices are muffled from far away and clear at the place | P0 | Place | none (on device) | A far voice plays low-passed and stops after 12 s, with the transcript hidden. Here, it plays in full with the transcript. |
| 2 | Presence must be real | Keeper's live Seal (ECDSA, rotates every 30 s), or location within 250 m | P0 | Place, Keeper Seal | none | A valid code unlocks the place for 4 h. Expired, forged or mismatched codes are refused. |
| 3 | Residents can't contribute | Keeper app records voices, with required consent | P0 | Keeper Voices | IndexedDB | A recorded voice appears in the visitor app with its waveform and duration |
| 4 | No reason to return | Answers, keeper replies, seasonal voices, "new since your visit" | P0 | Place, Home, Keeper Answers | on device | A visitor's answer appears to the keeper; the keeper's answer appears on the visitor's home screen |
| 5 | Voices must reach every phone | The team publishes reviewed voices into `voices/voices.json` | P1 | Keeper export | static files | `scripts/publish-voice.mjs` adds an exported voice; every phone loads it |
| 6 | Bilingual | English and Arabic, right-to-left layout | P0 | All | none | Arabic layout is mirrored and the waveform runs right to left |
| 7 | Accessible | Transcripts, keyboard hold-to-speak, labels, reduced motion | P1 | All | none | Space bar records; every control has a label |

## Honest limits

- **Without the shared server,** answers and locally recorded voices stay on one phone. Voices published by the team reach every phone. The server (Supabase, see `docs/BACKEND.md`) is the next step.
- **Location can be faked.** That costs nothing here, because nothing is earned. Businesses that want certainty use the Seal.
- **No voice is ever generated.** Every voice in Athar is a real person who agreed to be recorded.

## Recording kit (for families and schools)

**Consent, read aloud at the start of each recording:**
> "My name is ___. I agree that Athar keeps this recording and plays it at ___. I can ask for it to be removed at any time."

**Prompts:**
- What did this place look like when you were young?
- What did you do here in summer?
- Who taught you ___?
- What should a visitor know before they come here?
- What is something only people from here know?
