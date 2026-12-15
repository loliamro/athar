# Making Athar simple to play (16 Dec 2026)

**One sentence:** Athar is a social mystery game. Your experiences reveal clues, your friends hold missing pieces, and real places in Al Dhafra unlock the next part of your story. *Nobody has the full story.*

**The loop everywhere:** Discover → Connect → Solve → Unlock.

The systems underneath are unchanged: pieces, matching, private clues, shared chapters, the Seal, spring, rewards and emergency. What changed is how a person meets them. The backup is the branch `backup/before-simplify`.

## What was wrong (audit of the version before)

| Where | Problem |
|---|---|
| Opening | Five screens: the mystery, four rules, a name, four character biographies, then a choice of moves. About a minute of reading before any play. |
| Home | Thirteen blocks competing: the story, لك نصيب, the Missing Minutes, the stories, the Golden Drop, the oasis, a fold, people seen today, buried notes, the tapestry, "Also in Athar" and the season bar. |
| Story sheet | Every chapter, partner, paper, spring invitation, setting and archive appeared at once. Nothing said what to do *now*. |
| Characters | Players had to read four role descriptions and choose a "piece" before seeing anything. |
| Friends | A friend had to install the app, add a code, take a piece, wait for an invitation, then accept. That is five steps across two screens. |
| Solving | The answer form sat among every paper in the chapter. Help came only after three wrong answers. |
| Navigation | "Story" (home) and "Papers" (the story sheet) led to the same place. لك نصيب had no place of its own. Rewards were only behind the grains chip. |
| Rewards | The screen did not say how grains are earned, or that solving the story does not give grains. |
| Hidden bugs found while testing | A refresh requested during another was dropped, so a changed piece did not show. The character on the profile went stale. Spring could be replayed with the same friend forever. The archive repeated buttons. |

## What it is now

**Opening (three screens, about 3 seconds automated).**
1. "Nobody has the full story," with one sentence.
2. "What should your friends call you?"
3. Your first clue, with "Someone else holds the missing piece" and **one** button: *Send the other half to a friend*.

A piece is given automatically. Choosing another is optional, on the same screen.

**One objective at a time.** Athar works out where the player is and shows one headline, one line and one main button on the home screen and at the top of the story. Settings and old papers are folded away.

| Player's state | Headline | Main action |
|---|---|---|
| New | Your first piece is waiting | Start |
| Dug up a stranger's half | Someone left half of a story here, and you found it | Start |
| A friend invited them | {name} has the other half | Play with {name} (or Not now) |
| Clue received, friend's not seen | Where did the box sleep the first night? · *someone else holds the missing piece* | Compare clues |
| Friend showed their clue | same question · *{name} showed you their clue* | Answer together |
| Wrong answer | *Something does not fit yet* | Get a hint, answer again |
| Solved | You unlocked something only you can see | Reveal it, then keep or show |
| Visit needed | Meet {name} at {farm} | See the visit: why here, what you find, who comes, what you earn, when |
| Met, or went on apart | Choose what happens to your half | Bury, keep or give |
| Spring at a farm | Spring has started at a farm | Open spring with {name}, or with the stranger (no names) |
| Spring solved | Watch a farm pollinate its palms | See the visit, or finish from home |
| Waiting for someone | Waiting for {name} · *nothing is broken* | Send a reminder, or play with someone else |
| No friend yet | Your friends hold the other half | Invite a friend |
| Nothing new | The next part comes with the season | Invite a friend, or explore places |
| Offline | Your story is waiting for a connection | Try again |

**Playing with a friend in one step.** "Invite a friend" sends a link. The friend opens it, types a name, and gets a *different* piece. The chapter has already started for both. In-app friends still get a one-tap "Play with {name}".
- **Server:** `supabase/story-play.sql`, with the functions `story_looking`, `story_play_with` and `story_hint`.

**Solving.** The question sits at the top, followed by:
1. Your clue.
2. Your friend's clue, or how to get it.
3. Messages.
4. **One** answer form.

"Get a hint" explains how to read your own clue without giving the answer. The archive copy is there if the friend goes quiet.

**After an action.** The paper just unlocked is shown first.

**Story so far.** Every past paper, collapsed. It is kept apart from the current objective.

**Navigation by intention.**
- **Tabs:** **Story** (home) · **People** (لك نصيب: your people and their moments) · **+ Post** · **Places** · **Me** (your story, posts and stamps; rewards; emergency; the rest).
- **998:** at the top of Story, People, Places and Me.
- **Emergency page:** one tap from Me.

**Home.** The objective comes first, then "What people saw today · any of it could matter" with a few posts and the Missing Minutes card. Everything else folds under "More from the places" and "Around Al Dhafra" (nothing deleted).

**Rewards in one screen.** The balance, then:
- **What grains are:** the only points; kept on the phone; spent only in Al Dhafra.
- **How to earn them** (the real rules in `app/core.js`):
  - +30 for a Seal, at most once every 4 hours per place;
  - a Golden Drop bonus;
  - +40 for a ride check-in with a helmet;
  - +20 for coming back on time.
- **Where to spend them:** the real rewards places have listed. With none listed, it says so.
- **How to redeem:** choose, show the code at the place, scan their receipt (the signed receipt flow is unchanged).
- **Story and grains are separate.** Solving the story unlocks chapters, not grains.

**Emergency.** Unchanged and separate. The emergency page already opens with "Call 998 first", then two clear choices: a real incident or a rehearsal.

## Walkthrough of the ten tasks (automated and heuristic, not user testing)

Counted in the app by the tests and by hand. **No person who has never seen Athar has tried this version yet.** These are design checks, not results.

| Task | Steps now |
|---|---|
| 1. Say what Athar is | 0 taps: the first screen and the home objective say it |
| 2. Begin the first mystery | 2 taps and a name. The test reached the first clue in 3.0 s, a machine's time and not a person's |
| 3. Invite a friend | 1 tap (send the link). For the friend: open the link, 2 taps and a name, and the chapter has started |
| 4. Find and compare clues | 1 tap from the home objective. Showing your clue is 1 more |
| 5. Submit a solution | 2 choices and 1 tap |
| 6. Know the next objective | 0 taps: it is always the home's main block |
| 7. Find rewards | 1 tap (grains chip) or 2 (Me → Rewards) |
| 8. Know why to visit Al Dhafra | 1 tap: "See the visit" answers why, what, who, earn and when |
| 9. Return to the story | 1 tap (Story tab). Progress lives on the server, so nothing is lost |
| 10. Find emergency help | 1 tap (998, on every main screen) or 2 (Me → Emergency) |

## Not done, and what we need from people

- **A real test with 5 people** who have never seen Athar, using the ten tasks above:
  - no explanation beforehand;
  - note where they hesitate, open the wrong screen, or give up;
  - time each task.
  Until then, the acceptance criteria are goals, not results.
- **A native Arabic review** of all new text.
- **The business app** was not simplified in this pass.
