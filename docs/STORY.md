# النصف الآخر · The Other Half: the story world of Athar

**Nobody has the full story.** (ما أحد عنده القصة كاملة.)

Mirfa, winter 1969 (fiction). A brass box with a chart of stars is sold to a foreign boat. The night before it sails, four friends take it back: Rashid the Navigator, Moza the Weaver, Obaid the Farmer and Hamad the Falconer. They split the plan so that none of them could ever sell the box: each knew one part, and nobody kept the whole. Every Athar player carries one of those four pieces. Someone they know may carry the other half.

The people, the box and the night are invented and labelled as fiction on every screen. The places are real, and appear only as places people can visit. Nothing in the story encourages theft, trespass or unsafe travel: the "heist" happened in 1969 and was taking something back, and the app says "never drive in the midday heat for this" at the step that asks people to travel.

## How a person plays (what is built and tested)

| Step | What happens | Where |
|---|---|---|
| **Find your piece** | The matcher on the phone reads what the person has actually done in Athar (posts, sealed places, verified visits, moments they shared, an adopted palm) and suggests a piece, with the one entry that decided it ("Because of a place you sealed: ..."). Nothing is sent anywhere. The person can pick a different piece. | `app/story-ai.js`, `app/story-ui.js` |
| **Different from the start** | Each piece opens with a different letter about the same night. | `app/story-text.js` |
| **Connect** | The story shows which of your people carry a *different* piece. You open a chapter with one of them; they accept or say "not now". | `story_partners`, `story_invite`, `story_accept` |
| **Two halves (chapter 1)** | Each receives evidence the other does not have, in a different form: Rashid's **log** with a struck-through number, Moza's **sadu strip** (count the eyes), Obaid's **harvest tally**, Hamad's **cassette** (read aloud by the phone). Each piece holds one number *and the rule for reading the other person's piece*, so neither works alone. The answer is random for every pair and never leaves the server. | `story_secrets`, `story_answer` |
| **Talk it through** | They can show a piece to the other (their choice), or describe it in their own words in the chapter's thread. | `story_show`, `story_msgs` |
| **Never stuck** | After three wrong answers, each is told how to read their own piece. If the other person goes quiet for two days, the archive gives a plainer copy of their half. | `story_answer`, `story_archive` |
| **A private choice** | Each finds a second line only they can see, and decides to show it or keep it. The other is not told what they chose, but feels it later. | `story_choose('second')` |
| **The place (chapter 2)** | The chapter goes on at a farm whose owner said yes. Both must have a verified Athar Seal visit there within two hours of each other. Each receives something different, plus the owner's own words, which only people who come in person get. | `story_reunite`, `story_hosts` |
| **Can't travel** | "Go on apart" continues the story without what the place gives. The place stays open for later. | `story_reunite(apart)` |
| **Consequences** | What each one kept or showed changes what they read at the place ("You kept your second line"; "Their piece had a second line too. They did not show it to you"). | `story_reunite` |
| **What you leave (chapter 3)** | Bury your half at the place (only while standing there), keep it for spring, or give it to the other person (who then carries two pieces). | `story_choose('leave')` |
| **Influence** | A stranger who later seals the same farm digs up the buried half, and their story begins with it. The person who buried it learns that it was found, never by whom. | `story_dig` |
| **The farm earns** | The owner can offer something (optional, never needed to go on). A request reaches the farm's existing request list; sales the owner marks as paid are counted. | `storyOrder`, `story_host_metrics` |

## The opening: the game comes first

After the splash screen, a new player sees five screens:
1. **The mystery:** 1969, the box, "Nobody has the full story".
2. **How it is played:** four lines. The second says that sharing with your people is how the pieces travel. The screen also says real emergencies are never part of the game.
3. **Your name in the story:** saved on the server, with no phone number or email.
4. **Your character:** one of the four, shown with Athar's own stamps, or "let Athar choose from what I do".
5. **Your first move:** read your first paper, bring in your people, or look around.

The rest of the app reads the same way:
- The home tab is called **Story**, and the evidence tab is called **Papers**.
- The profile shows your character under your name, and opens on the Story tab.
- The feed is headed "What people saw today · any of it could matter".
- لك نصيب is headed "Send it to your people · it may be the piece they need".

Photos are never turned into clues automatically; the matcher only *offers* a connection.

## Chapter 4: spring, التنبيت (hand pollination)

| Step | What happens |
|---|---|
| **Opens** | When it is spring, or when a farm switches on "hand pollination has started here" in its business app. The chapter follows what the farm is doing, not a date. |
| **Who with** | Any of your people who finished a chapter. Or, without names on either side, the stranger who dug up the half you buried, or the person who buried the half you found. Both must agree. |
| **Comes with you from winter** | Each person receives different papers depending on what they did in chapter 3: the half they kept (a hidden line has appeared), the memory left after giving it away, two pieces whose torn edges match, news that their buried half was found or is still waiting, the farm they missed by going on apart, and the second line they kept back. |
| **New kind of clue** | One person has Obaid's son's **drawing**: a well and four palms in a row, one circled, with no names. The other has his **list of names**, written as where each palm stands. "Which palm did Obaid tie the key to?" needs both. The order and the circled palm are random for every pair, kept on the server, with the same help after three wrong answers and the same archive. |
| **The ending** | Each person finishes on their own, at any farm whose owner says pollination has started (Athar Seal), and receives that owner's own spring words. Whoever kept their second line back in winter finds that it pays off here. Or they finish from where they are. |
| **For the farm** | The switch, its own words for people who come to watch, and a count of how many came in spring. |

## How the rest of Athar feeds it

| Feature | Connection | Status |
|---|---|---|
| Athar Seal | The reunion needs both people's verified visits; a Seal at a farm can dig up a buried half. | Built |
| Bury and dig | A half can be buried at the place for the next person. | Built (server side; the older local-only notes are unchanged) |
| لك نصيب moments | Moments your people send you are compared with the pieces you hold; a close one is offered as "this might connect". | Built (offered, never applied) |
| Palm adoption | An adopted palm counts toward finding your piece. | Built (matching only) |
| Business portal | Say yes, write your own words for visitors, set an optional offer and a daily limit, see what the story brought. | Built |
| Seasons | Spring opens when the season is spring **or** when a participating farm says hand pollination has started there. | Built (spring); summer and autumn not written |
| Golden Drops, Place Cup, Family Oasis, Shot of the week | Not connected to the story yet. | **Future work** |
| Ride check-in, Missing Minutes | Deliberately kept apart: real emergencies are never part of the game. | By design |

## Safety and privacy

- **Emergencies are never part of the game.** 998 stays on every screen, and the emergency page needs no story, no Seal and no account.
- **What stays on the server.** Answers, other people's pieces, and private choices are protected by row-level security and security-definer functions. The test checks that a player cannot read the answer table, anyone else's player record, or anyone's choices.
- **What never leaves the phone.** Photos and notes are read by the matcher on the phone. Only the piece and a one-line reason (which the person can see) are saved.
- **Control.** A person can pause their story, stop friends from inviting them, decline a chapter, or take a different piece.
- **Purchases.** None is ever needed for the story, and the app says so next to every offer.

## Where the AI is, and where it is not (be precise with judges)

- **AI:** the matcher on the phone (multilingual-e5-small, MIT) does two jobs. It chooses a piece from a person's real experiences, explaining why, and it finds which of your people's moments are close in meaning to the pieces you hold.
  - On 24 unseen cases it picked the right piece 23 times, against 1 in 4 by chance. The same team wrote the cases, so the real-world figure will be lower (see `lab/story-eval/RESULTS.md`).
- **Not AI:** the story text was written by the team. The rules of consistency (who gets what, in what order, what counts as solved, what each choice changes) are enforced by the server.
- **We do not generate new story text with a language model.** That is deliberate for this version: it keeps every line consistent and reviewable, and it keeps fabricated content out of a story set in real places. A model that writes new chapters within these rules is the next step, and it must pass the same server checks.

## Tested

`tests/story.spec.mjs` runs against the live database (winter to spring, the stranger link without names, and the opening screens), with separate browser contexts acting as separate phones: a farm, two friends and a stranger. It covers:
- the matcher choosing the Farmer from a farm visit;
- the invitation;
- each person seeing only their own evidence;
- the answer table being unreadable;
- a wrong answer, then the right one;
- the private keep-or-show choice;
- one Seal not being enough;
- the reunion with different text for each person;
- the farm's request and metrics;
- bury, give, and a stranger digging up the half, without learning who left it;
- 998 still being on the home screen.

The test cleans up after itself even when it fails.
