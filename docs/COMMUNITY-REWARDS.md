# Community rewards (مكافآت المجتمع)

Play, share, receive likes, earn Grains, spend them at a local shop, come back.

**The rule.** Every 25 eligible likes on a post earn its author 10 Grains: `floor(likes / 25) x 10`. Both numbers are in `CFG` at the top of `app/community-rewards.js`, with a daily limit (100 Grains per author). There is one currency, the Grains that already exist.

## What is real, simulated and planned

| Part | State |
|---|---|
| The rule, one like per account, no likes from the author or from example accounts, each milestone paid once, daily limit | Written and tested, as a separate part with no storage of its own |
| The card in Community, the line in Rewards, the invitation to share after an ending or a visit | In the app. It says "Starts with the pilot" |
| Likes that give Grains in normal Athar | **Not active.** No code pays them. Posts and likes are kept on one phone, and the example accounts' likes are made up, so there is nothing to check |
| 24 to 25 likes, +10 Grains, the balance, the sample café and its three rewards | **Simulated**, in Demo Mode only, and labelled on the screen |
| Choosing a reward, the shop's signed receipt, the balance going down | The app's real mechanism, run in the demo with the sample shop's key |

A tag on a photo is not a visit. Only a scanned Seal counts as a visit, as before.

## In the demo

Key **7** opens it (or "Watch the 25th like" on the card, at the end of stage 5). Three steps: 24 likes, the 25th like and +10 Grains, an example reward. Next then goes to stage 6. The keys 1 to 6 and the Next sequence do not include it, so the earlier demonstration is unchanged.

A refresh inside the scene returns to stage 5. Press 7 again.

## What real payment needs

1. Posts and likes on the server, with sign-in for every account. A phone's own numbers are never trusted.
2. A `post_likes` table with the primary key `(post_id, user_id)`: one active like per account. Row-level security: a person writes only their own like, never on their own post. Blocked, deleted and example posts do not count.
3. A `grains_ledger` table that no client can write. A database function, run by the server in one transaction, counts the likes, compares with the last paid milestone and adds one row with the unique key `(post_id, milestone)`. A repeated request then adds nothing.
4. The balance moved to that ledger. Today the Grains balance is on the phone, so this includes the Grains from Seals. A check in the redemption function refuses a balance below zero and a receipt used twice.
5. Limits per day, new-account waiting time, reports and a person who reviews suspicious groups of accounts.
6. Owners decide and confirm their own rewards. No offer is shown for a shop that did not agree to it.
7. A security review and a small pilot before any Grains have value at a shop.

Tests: `npx playwright test tests/community-rewards.spec.mjs`
