# After the review: what changed, measured (18 Dec 2026)

Follows `docs/REVIEW-18DEC.md`. All figures come from scripts and screenshots at 390 × 844 (English unless noted). **No person has tested this version yet**; the last section gives a short procedure for doing that.

Backups made before this work: `backup/before-final-refine`.

## Measured comparison

| Measure | Before | After | Change |
|---|---|---|---|
| Home: visible controls | 109 | 37 | −66% |
| Home: words | 534 | 147 | −72% |
| Home: scrolling height | 6,353 px (about 7.5 screens) | 2,038 px (about 2.4) | −68% |
| Home: main action visible without scrolling | yes, but under 8 blocks | yes, with 16 controls in the first screen | |
| Home in Arabic: words / height | 483 / 6,208 px | 118 / 1,900 px | −76% / −69% |
| Camera after choosing a photo: controls | 17 | 10 | −41% |
| Steps in the game | 9 steps, 3 choices | 5 steps, 1 optional choice | |
| Demo steps | 16 | 10 | −38% |
| Demo guide height | about a third of the screen | 136 px; a pill at the top over sheets | |
| Demo, automated run of the whole journey | 41.6 s | 39.4 s | a machine's time, not a person's |

## The eight bugs

| # | Status |
|---|---|
| B1 Profile Rewind entry | Fixed: full-width sunset entry, wraps correctly in both languages. |
| B2 Arabic headings twice | Fixed: section titles show their Arabic only. |
| B3 Arabic captions twice | Fixed: a post shows its Arabic line once in Arabic. In English, a post keeps its Arabic headline and English caption, because the bilingual headline is part of the editorial artwork. |
| B4 Stamp under the camera controls | Fixed: the stamp is placed, and kept while dragging, inside the part of the photo you can see. |
| B5 Identical story avatars | Fixed: each example account has its own licensed photograph of what it shares. These are not photos of people: the team's rule is illustrated avatars and no strangers' faces. |
| B6 Mixed-direction product text | Fixed: owner-written text keeps its own direction; prices read "٤٥ درهم" in Arabic. |
| B7 Two prices for one product | Fixed: one list for the Demo farm's products, 45 AED for 1 kg Khalas everywhere. |
| B8 Flaky emergency farm test | Cause found and fixed in the app: after a fast reload, the business page could start its Seal before `nasib-host.js` arrived, so the farm tools never appeared. Real owners could have hit this too. The farm test then passed in both full runs. |

## The ten confusions

| # | Change |
|---|---|
| C1 Seven words for one idea | One vocabulary: half (نصف), clue (دليل), evidence (الأدلة), story (قصة, 24 hours), post (منشور), stamp (ختم), grains. "Piece", "letter" and "paper" are gone from the interface. |
| C2 "Trace" meant four things | "Leave a trace" after a Seal is now "Story here" (it opens the camera). The 24-hour item is a "story". "Athar" (أثر) stays the name. |
| C3 Two episode titles | One title everywhere: "Who took the star charts?" / "من أخذ خرائط النجوم؟". |
| C4 A sheet repeating the home card | The card's button does its action directly; the case opens on its scene. |
| C5 Five ways to share | Create asks one thing: Story or Post (with "write without a photo"). Burying a note and لك نصيب appear at places, after a Seal. |
| C6 Holding a suspect's piece | "Your half: Hamad's testimony"; "Your friend holds the other half." |
| C7 Two ways to add friends | One "Add a friend": send your link (which also starts the investigation together) or type their code. |
| C8 Empty rewards, ride check-in among rewards | Ride check-in left the rewards sheet. The demo farm lists three labelled demo rewards (demo mode only), and the owner's view confirms one. Production keeps its honest empty state. |
| C9 Duplicated profile controls | One Edit profile button; Posts, Mysteries (clues inside) and Stamps; no grains count beside the grains button. |
| C10 Different headers | Every main screen: name, 998, your picture. Language and grains are in the profile. |

## The four clutter points

| # | Change |
|---|---|
| M1 Home | The episode, stories and a short feed. The emergency promo, tapestry, "More from the places" and "Around Al Dhafra" moved to Discover, folded. The rest of the feed opens on demand, with lazy images. |
| M2 Episode card | A strip of the case's night scene, the title, one sentence and one button. |
| M3 Demo | 10 steps; a compact guide; one duplicated step removed. |
| M4 Camera | Three stages: capture; customise (filter, stamp, words, one at a time); publish (one button, the rest under More). |

## The game, simpler

The game is now five steps: get your half, invite a friend, swap evidence and accuse, go to the farm and scan, read your ending. Removed as steps: the keep-or-show secret line (it is shared automatically), keep/give/bury (keeping is the default; burying for a stranger is one optional button), "share a moment", and choosing a different half in the opening.

## Identity

- **Business app:** now uses Athar's palette, type, square edges and ink rules (`app/business-athar.css`). Its screens and functions are unchanged. Sample rewards in the setup are greyed-out hints, so no place can publish rewards it did not choose.
- **The rest of the app:** stays on the editorial feed's identity, with the شو صاير؟ headline and story circles.

## Tests

| Run | Result |
|---|---|
| Full suite, run 1 | 70 passed, 26 skipped, 0 failed |
| Full suite, run 2 | 69 passed, 26 skipped, 1 failed: the emergency rehearsal, where the on-phone model took over 120 s to order the statements while two test workers ran in parallel. Alone: 3 of 3 passed in 40 s. Recorded as a limitation, not hidden with a longer timeout. |
| After the last wording fixes | story and visitor tests: 15 passed |

**Why 26 are skipped:** the 32 tests run at three phone sizes (96 runs). 13 of them write to the shared database or set their own sizes, so they run once (at 390 px) and are skipped at the other two: 13 × 2 = 26.

**Also checked:**
- The whole guided demo, with zero requests to the real database.
- Leaving the demo restores the person's own data.
- The layout test at six window sizes in English and Arabic.
- 998 on every main screen, the camera and stories.
- No page errors during the English and Arabic audits.

## Remaining limitations

- No person new to Athar has played this version.
- The farm ending still needs both players at the farm within two hours, or "go on apart". Changing that rule needs a server change.
- The on-device AI used by The Missing Minutes is slow on a busy or weak device.
- Videos are not supported in stories; example stories are photos.
- Example accounts, feed posts and the Demo farm are simulations and are labelled.
- The Arabic still needs a native speaker's read.

## A short test with real people (about 15 minutes each)

1. **Who:** two people who have never seen Athar, on their own phones. Read them the consent line from `docs/TESTER-KIT.md`. Record no names.
2. **Five seconds:** show the home for five seconds, take the phone away, and ask: "What is this app for?" Write down their exact words.
3. **The demo:** ask them to open https://loliamro.github.io/athar/?demo=1 and follow the guide without help. Time each of the 10 steps and note every hesitation over 5 seconds and every wrong tap.
4. **Three questions:**
   - "Who took the star charts, and how did you know?"
   - "Why would you go to Al Dhafra for this?"
   - "Where is emergency help in this app?"
5. **Rate it:** they rate "easy to understand" from 1 to 5, then name the one thing they would remove.
6. **Write it up:** record times, quotes and ratings in `docs/feedback/`. Do not summarise them as more than they are.
