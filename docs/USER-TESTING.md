# Real-user testing: what two Al Dhafra residents told us, and what we changed

Team SDG · Tatweer Hackathon Edition 2, Community track · feedback collected 19 December 2026 · **n = 2**
[JUDGES.md](../JUDGES.md) · [README](../README.md) · [Original evidence](feedback/evidence/01-testing-confirmation-and-questions.png) · [Data](feedback/responses.csv)

## 1. Summary

Two brothers who live in Al Dhafra tested Athar together earlier, on a prototype from the Milestone 3 period. On 19 December 2026 each answered the same seven questions in writing, separately. Both rated the game highly, both said it made them want to explore more of Al Dhafra, and both said they would use it again. Each gave one suggestion: **more mysteries and locations** (Participant A) and **clearer hints during gameplay** (Participant B). We acted on both. The hints change is built and checked by our own tests; the added places are stamp-only; new mysteries are planned, not built. **Neither brother has retested the changes.**

<p align="center"><img src="feedback/results.svg" alt="Ratings from two testers: ease of use 5.00, enjoyment 4.75, multiplayer 5.00, overall mean 4.92 out of 5" width="100%"></p>

| Metric (n = 2) | Participant A | Participant B | Mean |
|---|---:|---:|---:|
| Ease of use | 5 | 5 | **5.00** |
| Enjoyment of the game | 5 | 4.5 | **4.75** |
| Multiplayer experience | 5 | 5 | **5.00** |

Overall descriptive mean: (5 + 5 + 5 + 5 + 4.5 + 5) ÷ 6 = 4.9167, shown as **4.92 / 5**. It is an equally weighted average of six ratings from two people, not a standardized usability score, and we make no statistical claim.

Counts: both live in Al Dhafra (2 of 2, written confirmation); both tested together (2 of 2); both reported more interest in exploring Al Dhafra (2 of 2); both would use Athar again (2 of 2); both gave a constructive suggestion (2 of 2).

## 2. Method

- **Testers:** two brothers who live in Al Dhafra. Public pages call them Participant A and Participant B; their names are held by the team (section 3).
- **Earlier testing:** they tried an early version together (section 12 explains what we can and cannot establish). Our records describe it as tried at the Liwa Festival on their own phones; the team also holds video of it.
- **Written confirmation, 19 December 2026:** in a WhatsApp group the team asked whether they live in Al Dhafra and tested the mystery game together. Participant A answered "I confirm" at 5:48 PM and Participant B "I confirm" at 5:49 PM.
- **Questionnaire, 19 December 2026:** each answered seven questions on their own, asked to be honest: three ratings out of 5 and four open questions. Participant A answered at 6:02 PM, Participant B at 7:13 PM.
- **19 December is not the testing date.** It is when we collected written feedback.
- **Not in the database.** The answers came by WhatsApp. We did not enter them into the in-app feedback form, which holds only submissions made through the app (none so far).

## 3. Participants and consent
Both are adult residents of Al Dhafra, confirmed in their own written messages. The team reports that both gave **verbal consent when the testing videos were recorded**. We hold no written consent statement and do not claim one. Because the scope of permission to publish their names is not documented, public pages use Participant A and B, and the screenshots hide names, avatars and phone numbers. The originals stay private with the team. As brothers they are not independent participants (section 11).

## 4. The questionnaire (asked in the group chat)
1. Ease of use: /5 · 2. Enjoyment of the game: /5 · 3. Multiplayer experience: /5 · 4. Did Athar encourage you to explore more places in Al Dhafra? · 5. What was your favourite feature? · 6. What would you suggest improving? · 7. Would you use Athar again?

## 5. Original answers (verbatim)
| | Participant A (6:02 PM) | Participant B (7:13 PM) |
|---|---|---|
| 1. Ease of use | 5/5 | 5/5 |
| 2. Enjoyment | 5/5 | 4.5/5 |
| 3. Multiplayer | 5/5 | 5/5 |
| 4. Encouraged to explore more? | Yes, since I like discovering new places | Most definitely, especially discovering new and unfamiliar sites |
| 5. Favourite feature | Discovering local places | Community and photography |
| 6. Suggested improvement | More mysteries and locations | Clearer hints during gameplay |
| 7. Use again? | Of course, since I like discovering new places | Of course, was a very pleasant experience the first time. |

We did not round 4.5 to 5, add questions they were not asked, or turn text answers into ratings. Machine-readable copy: [responses.csv](feedback/responses.csv).

## 6. Original screenshots
<img src="feedback/evidence/01-testing-confirmation-and-questions.png" alt="WhatsApp: the team's question, both confirmations, and the seven questions (names, avatars and phone numbers hidden)" width="760">

*The confirmations (5:48 and 5:49 PM) and the questions as sent.*

<img src="feedback/evidence/02-individual-feedback.png" alt="WhatsApp: the two individual written answers at 6:02 PM and 7:13 PM (names and phone number hidden)" width="760">

*The two answers. Only names, avatars and one phone number are covered; nothing else is changed.*

## 7. What we learned
- **Collaboration worked for both** (5 of 5, twice). That is early support for the two-player design, not proof that multiplayer is reliable for everyone.
- **They valued different things.** A liked discovering local places; B liked Community and photography. From a sample of two, that supports offering both an investigation and a Community side.
- **Both wanted to explore more and return.** That fits our aim, but stated intentions are not visits, retention or spending.
- **One clear friction:** hints. **One clear want:** more content and places.

## 8. What we changed because of their feedback
| Tester | Original suggestion | What we found | Action taken | Status | Evidence |
|---|---|---|---|---|---|
| B | "Clearer hints during gameplay" | The hint button sat inside a folded "Talk, hints and the companion" section, and next steps (joining the halves, waiting for a friend, the scene step) were explained only by headings | A visible **Stuck?** bar under the main action with a next-step tip for where the two players are, plus a hint button that shows the latest hint; a clearer waiting message; a two-step hint in *What changed?* (words, then a dashed area). English and Arabic | **Implemented, awaiting user retesting.** Checked by our automated tests | [before and after](#9-before-and-after) · `app/story-ui.js` (`help`, `tip`), `app/whatchanged.js` (`ring`) · `tests/story.spec.mjs`, `tests/modes.spec.mjs` |
| A | "More mysteries and locations" (locations) | Places showed five sites and one shop; other Al Dhafra towns had a stamp but no place in the app | **More of Al Dhafra to explore** in Places: Delma Island, Ghayathi, Ruwais and Sila, each stamp-only (tag a story with the place's stamp). No Seal, mystery or business is claimed | **Implemented (limited), awaiting user retesting** | `index.html` (`renderNextPlaces`) · `tests/modes.spec.mjs` |
| A | "More mysteries" | One investigation, plus a spring chapter | Nothing built | **Planned** | [Next steps](#13-next-steps) |

The hints never name the culprit. We do not claim either brother approved or retested any change.

## 9. Before and after
Captured from the live app in English (Arabic versions are in [`feedback/improvements/`](feedback/improvements/)). Before: build `athar-v58`. After: build `athar-v59`.

| Before | After |
|---|---|
| <img src="feedback/improvements/before-2-join-en.png" width="330" alt="Before: no visible hint; hints folded away"> | <img src="feedback/improvements/after-2-join-en.png" width="330" alt="After: a Stuck? bar with a next-step tip and a Get a hint button under the main action"> |
| <img src="feedback/improvements/before-4-scene-hints-en.png" width="330" alt="Before: the scene hint is one sentence"> | <img src="feedback/improvements/after-4-scene-hints-en.png" width="330" alt="After: a second hint shows a dashed area"> |

## 10. Checks on the changes
Automated, by us (not users). Final full Playwright run at three phone sizes on 19 December 2026, commit `e54cb39` (app code as at `d88fd9a`, build `athar-v59`): 119 passed, 28 skipped (tests that run at one width), 0 failed. An earlier run at `d88fd9a` had one failure: a test clicked the scene photograph at a position measured before our new help text moved it. We changed the test to measure again, keeping its assertions, and the final run confirms it passes. These tests check that the case, joining, the scene game, Community, Places, the partner profile and Arabic still work. They are not user testing.

## 11. Limits
- Two participants, and they are brothers, so their experiences are not independent.
- Self-reported answers, given to the team that built the app.
- Not representative of all residents or visitors; no comparison with other apps.
- Intent to explore is not travel, retention or local spending; no economic impact is shown.
- The early version they used is not the current build, and neither has retested the new hints or places.
- The videos are held by the team and are not published here; consent is team-reported and verbal only.

## 12. History and the earlier discrepancy
- [`milestone3.html`](../milestone3.html) and the film [`athar-milestone3.mp4`](../athar-milestone3.mp4) describe two brothers from outside the team trying the early version on their own phones at the Liwa Festival.
- Our 16 December description ([`ATHAR-DESCRIPTION.txt`](../ATHAR-DESCRIPTION.txt)) says two people from outside the team (two brothers at the Liwa Festival) tried an earlier version and that **nobody new had played the current whodunit**. Read together these are consistent: the brothers tried an earlier build; the later case had not been tried by new players. We left both documents unedited.
- **We cannot establish from the repository the exact date or exact build of their original test.** Our records place it before 15 December 2026. Their written confirmation (19 December) shows they say they tested earlier; it does not show they tested the latest deployed build.

## 13. Next steps
All planned, none done: test with more unrelated adult residents and visitors, including first-time players; different phones and browsers; measure onboarding and case completion and multiplayer connection success; retest the revised hints and the new places, with the original testers and new ones; measure repeat play; collect feedback from local businesses; check whether digital discovery leads to real visits. Roadmap for more mysteries: further investigations set in other parts of Al Dhafra, written with local contributors and reviewed for accuracy; a Seal at a new place only when that place agrees and sets up its own.
