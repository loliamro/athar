# Two-phone test (for Milestone 3, 15 December 2026)

> This checklist has not been run on real phones yet. The automated tests (`npm test`) cover the same steps in one browser. Record each step below as it actually happens.

**You need:**
- **Phone H:** the host, Saeed's role. Ideally a tablet left at the place.
- **Phones A and B:** two visitors.
- **The backend in live mode** (docs/BACKEND.md). In demo mode each phone has its own separate world, so steps 4 to 7 only work in live mode.
- **A screen recorder** on A and B.

| # | Who | Do | Expect | ✓ / ✗, notes |
|---|---|---|---|---|
| 1 | H | Open `/app/host.html`, sign in with email, start as a new host, register a place (tick "Save this phone's location", tick water and shade) | Place appears; a live QR changes every 30 s | |
| 2 | H | Create an encounter with 3 stages; give stage 2 a real dependency (e.g. "after the dough rests an hour") and no date | "Created. It is on the fabric now." | |
| 3 | A | Open the app far from the place | The new thread appears, marked unverified; the letter says you need to be at the place; **no location prompt** on launch | |
| 4 | A | At the place, tap "At a place? Scan its Seal", allow the camera, scan H's screen | "You are at …"; the place's threads come forward, the others dim | |
| 5 | A | Open the thread, write a note and a message for the next person, hold the stitch button for 1 s, let the 5 s pass | Toast "Woven in"; the stage is done; your band is marked YOU | |
| 6 | B | Scan the same Seal **from a screenshot** taken 2 minutes earlier | "This code has expired" | |
| 7 | B | Scan the live Seal; open the thread; peel A's message | Before B stitches: locked. After B stitches stage 2: A's message is readable | |
| 8 | A | Reopen the app (anywhere) | "Someone continued what you started"; the thread is marked MOVED | |
| 9 | H | Publish an update; invite contributors back for a date | A sees the update in the letter and the invitation in blue | |
| 10 | A | Tap "Show the code to …" and show it to H; H types it into Redeem | "Redeemed"; a second try says "already redeemed" | |
| 11 | H | Check "What Athar has done for you" | Visits, contributions and redemptions match what happened | |
| 12 | A | Turn on airplane mode, open the app | Shows the last fabric and says it is offline; a stitch is queued and sends when back online | |
| 13 | A, B | Switch to Arabic | Whole interface right to left; no clipped text | |
| 14 | A | Open Safety | 999 police and 998 ambulance call directly; journey check-in shares only when you press Share | |

**After the test:**
- Ask each tester the three feedback questions in `docs/feedback/README.md`.
- Save the recordings with the date and tester initials only.
