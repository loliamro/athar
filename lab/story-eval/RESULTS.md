# The piece matcher (النصف الآخر): results

**What it does.** It reads a person's own Athar on their phone (posts, sealed places, verified visits, the moments they shared, an adopted palm) and suggests which of the four pieces fits them, with the one entry that decided it. It uses Xenova/multilingual-e5-small (MIT), the same model as the Missing Minutes, and nothing leaves the phone.

**Test set.** There are 24 imagined people, 6 per piece: `cases.json`, in English, Arabic and mixed language. The team wrote them *after* the matcher's descriptions (`app/story-ai.js`, `PROTO`) were fixed, and never used them to tune anything. Run it with `node scripts/story-eval.mjs` (with the preview server on port 8765).

| | Result |
|---|---|
| Correct piece | **23 of 24 (0.96)**; chance is 0.25 |
| Close calls flagged to the person | 3; the one miss was one of them |
| The miss | Palm-frond baskets and سفافة (palm-leaf weaving) went to the Farmer instead of the Weaver. It is a craft made from palms; the matcher said it was a close call. |

**Limits. Read these before quoting the number.**
- The set is small, and the same team wrote both the cases and the descriptions, so it is easier than real people's posts would be.
- Real posts are shorter and messier, and many people's Athar will mix all four pieces. The result is always shown as a suggestion with its reason, and a person can pick a different piece.
- It has not been tested with real users.
