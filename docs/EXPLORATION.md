# Three prototypes, one direction (12 Dec 2026)

Prototypes: [`lab/a-fabric.html`](../lab/a-fabric.html), [`lab/b-letter.html`](../lab/b-letter.html), [`lab/c-imprint.html`](../lab/c-imprint.html). Each is a different interaction system, not a recolouring.

| | A · Living Fabric | B · Living Letter | C · Living Imprint |
|---|---|---|---|
| Idea | Each encounter is a warp thread: woven bands are finished stages; loose fringe is the stage waiting for someone. Pull a loose thread to open it. | One long letter "from Al Dhafra" whose sentences are rewritten (struck through and re-inked) by real visits; folded sections unfold into encounters. | A block print whose tiles are inked by contributions; press and hold a tile to see what it needs or who printed it. |
| Originality | 5. Pulling a loose thread to open what is unfinished is unlike any feed or map. | 4. Rewriting a document by visiting is new; reading a letter is familiar. | 3 |
| Ease of navigation | 3. Spatial, but threads need labels and state text. | 5. Plain reading order. | 2. A grid of 36 tiles to probe one by one. |
| Immediate comprehension | 4. "Loose = unfinished" reads at a glance. *What* each thread is needs words. | 5 | 2 |
| Emotional engagement | 4 | 5. Being written to, and seeing your visit change the text. | 3 |
| Cultural authenticity | 5. Al Sadu weaving is a living Emirati craft (UNESCO); the warp/weft structure is the real one. | 4. Letters and oral messages. | 2. Isolated letters carry no meaning (borders on fake Arabic). |
| Community benefit | 5. Every thread needs several people over time. | 4 | 3 |
| Accessibility | 3. Pull needs a non-gesture alternative (Enter, "Open" action). | 5. Text first. | 2. Grid plus hold gestures. |
| Mobile performance | 4. DOM or SVG bands, light. | 5 | 4 |
| Technical feasibility | 4 | 5 | 4 |
| **Total (of 45)** | **37** | **42** | **25** |

## Decision: Fabric as the object, Letter as what it unfolds into
- **The fabric is the only thing on screen when Athar opens.** Each warp thread is one encounter at one place:
  - woven bands are finished stages, in the contributors' colours
  - the loose fringe is the stage waiting for someone
  - a fresh edge marks what moved since your last visit
  
  This carries the three opening messages (what is waiting, what you can join, what changed) without a dashboard or tutorial.
- **Pulling a thread (or pressing Enter on it, or its "Open" action) unfolds it into its letter:** the encounter's living correspondence. The host's words, each stage, each contributor's part and the message they passed forward are all written into one text that is literally rewritten as stages complete. Folding it back returns you to the fabric.
- **C is rejected:** it is a grid (which the brief bans), it is the least understandable, and its single letters are decoration rather than language.
- **The prototypes stay in `lab/`** as evidence; they are not app modes.
