# Test and usability review, 18 Dec 2026

Method: the full automated suite (69 passed, 1 failed, 26 skipped), plus a scripted walk through every screen as a new visitor and as a judge in the demo, in English and Arabic at 390 × 844. Each screen was screenshotted and its visible controls, words and main actions counted. This is a review by the team's tools, not a test with real people.

## Bugs (wrong, not just hard)

| # | Where | What is wrong |
|---|---|---|
| B1 | Profile | The "What the sand remembers" entry is a narrow black box with the Arabic title wrapped over three lines (English and Arabic). |
| B2 | Arabic headers | Section titles appear twice: "الأدلة الأدلة", "اكتشافات اكتشافات". The English word is translated and sits next to the Arabic one. |
| B3 | Arabic feed | Each post shows its Arabic headline, then the same sentence again as the translated caption. |
| B4 | Camera | The suggested stamp position sits under the stamp and filter controls on a phone, so you can hardly see or grab it. |
| B5 | Stories row | Most example circles have the same red-and-white weave, so people look identical. |
| B6 | Discover (Arabic) | The farm's English product text mixes with Arabic in the wrong order ("A box of Khalas packed the old (Demo) way · 45 AED"). |
| B7 | Prices | The Demo farm's box of dates is 45 AED in Discover but 60 AED in the demo and the farmer's words. |
| B8 | Tests | The emergency farm test fails when the whole suite runs together (passes alone, 3/3). A timing problem under load. |

## Things that do not make sense to a newcomer

| # | Where | Problem |
|---|---|---|
| C1 | Everywhere | **One idea, seven words:** piece, half, clue, letter, evidence, paper, alibi. On one screen you "carry Hamad's piece", then "send the other half", then see "LETTER", then "Your piece · The Falconer". |
| C2 | Everywhere | **"Trace" means four things:** the app's name (أثر), "Leave a trace" after a Seal (an old 24-hour post at a place), "Fading Trace" (a story), and "your traces" (halves you buried). |
| C3 | Episode | **Two titles for one episode:** the home says "The box that slept among the palms"; the case says "Who took the star charts?". |
| C4 | Story sheet | Tapping the episode opens a sheet that repeats the home card word for word (same headline, sentence and button). |
| C5 | Sharing | **Five ways to share:** Post, Fading Trace (story), لك نصيب moment, Leave a trace, Bury a note. Nothing says which to use when. |
| C6 | Opening | You "carry Hamad's piece" while Hamad is one of the five suspects. Holding a suspect's piece is not explained. |
| C7 | Friends | Two different ways to get a friend: the invite link (story) and a friend code (Circle, "Your people (0)"). |
| C8 | Rewards | "Where you spend them" is empty: no place lists a reward. Ride check-in (+40, +20) sits in rewards with no link to the mystery. |
| C9 | Profile | Duplicated controls: "+ Share" and "+ New post"; a count row (Posts, Places, Grains, Stamps) and tabs (Posts, Mysteries, Clues, Stamps). |
| C10 | Headers | Story's header has 998, language, grains and your picture. Evidence, Circle and Discover have only 998 and your picture. |

## Too much

| # | Where | Measure |
|---|---|---|
| M1 | Home | 109 controls, about 500 words, 6,350 px tall (about 7.5 phone screens): episode, stories, feed, an emergency promo, then "More from the places", the tapestry and "Around Al Dhafra" folds. |
| M2 | Episode card | Eight blocks before the feed: kicker, episode title, step line, headline, sentence, button, UNLOCKS, WHY AL DHAFRA, then YOU FOUND / FRIENDS FOUND. |
| M3 | Demo | 16 steps is long for a 3–5 minute judge demo. Steps 5 and 6 do the same thing ("Open the case"), and the expanded guide covers the bottom third of the screen. |
| M4 | Camera | 17 controls in one screen. It works, but "Save / Share / Post / Fading Trace / Save the stamp alone" are five ways out. |

## Identity

| # | Where | Note |
|---|---|---|
| I1 | Business app | Still in the first rounded orange style (Readex Pro), unlike the editorial look everywhere else. |
| I2 | Feed | Fine, and close to the original editorial versions. The square framed avatars from those versions are now circles in the stories row. |

## Working well

- The case scene: one objective and one main action at a time.
- The stories viewer: tap, hold, swipe and dismiss all work, and the example label is clear.
- The demo: the whole journey works with no real-database requests, and leaving restores your data.
- 998 is visible on every screen, including the camera and stories.
- Arabic right-to-left layout holds everywhere checked.
