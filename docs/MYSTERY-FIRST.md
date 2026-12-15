# Mystery first (16 Dec 2026)

Athar is a mystery-driven social network: **the mystery is why people download it, the people are why they come back, and the physical chapters are why they visit Al Dhafra.** The backup of the version before this change is the branch `backup/before-mystery-first`.

## The split, in the interface
- **About 70% mystery.**
  - Three of the four sections are the mystery: Story, Evidence and Discoveries.
  - The home opens on the current episode.
- **About 30% social.**
  - Your Circle (friends, conversations and the لك نصيب moments).
  - The "What people saw today" posts, below the episode on the home.
  - **+ Share** in the middle of the bar.

These are proportions of attention, not counted pixels.

## One structure for every episode
**Receive → Connect → Investigate → Visit → Reveal → Share.** The home shows it as one quiet line, with the current step marked, not as a progress bar.

| Step | What the player does | Built on |
|---|---|---|
| Receive | gets their own clue | piece, prologue |
| Connect | invites or accepts a friend who holds the other half | invite link, `story_play_with` |
| Investigate | shows a clue, puts the halves together, talks it through, answers | clues, messages, the answer and the hint on the server |
| Visit | both scan the farm's Seal | `story_reunite` (spring: one person, at any pollinating farm) |
| Reveal | a different ending each; keep, give or bury | the choices stored for each player |
| Share | a moment from the chapter, to their circle (optional) | the existing post composer |

## The home, answering six questions
- **What mystery?** The episode name ("The box that slept among the palms").
- **What did I find, and what did my friends find?** Two short columns under the episode, linked to the Evidence board.
- **What next?** One headline and one button.
- **What will I unlock?** Up to three labelled lines that are never mixed:
  - **STORY:** the next development;
  - **GRAINS:** +30 for the Seal;
  - **FROM THE HOST:** what the farm actually offers, when it offers something.
- **Why Al Dhafra?** One line naming the place and what only people who go there receive.

## Four sections, one experience
1. **The Story** (home): the episode.
2. **Evidence:** your clues pinned like prints, the clues friends showed you, the **missing half** as a dashed "?", the current question, and theories (the same messages as in the chapter).
3. **Your Circle:** who holds which half and what they are doing, the latest message, an invite button, then the لك نصيب moments.
4. **Discoveries:** each participating place and what waits there:
   - your next chapter is marked;
   - farms pollinating now are marked;
   - each place shows its story, grains and host offer;
   - the map and the Place Cup follow below.

Me (posts, stamps, rewards, emergency) is one tap from the **Me** chip at the top of every section. 998 is at the top of every section.

## Athar Half: putting the halves together
Once a friend has shown their clue, **Put the halves together** brings the two torn papers together. Sand made from Athar's own colours blows out of the tear, and the two clues appear **side by side**: each number, with the other clue's rule beneath it.
- The two halves still have to be read together. The interface does not answer for them.
- With reduced motion turned on, the halves join without the sand.

## Trailer
`trailer.html` is a separate 90-second trailer in Athar's type, colours, photographs and stamps. It has nine timed scenes and drifting sand, and it is labelled as staged fiction.
- To record it, open `trailer.html` on a phone or in a 9:16 window, start a screen recording, and tap Play.
- Opening it with `?autoplay` plays it straight away.

## Real testers
**Not done yet, and it needs people.** `docs/TESTER-KIT.md` has the tasks, a consent line, a record sheet and the reporting rules. The brief asks for at least two real testers. Results go in `docs/feedback/`.
