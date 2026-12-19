> **Note (19 December 2026):** these are our earlier internal research notes (15 December), kept as written. The current, sourced analysis is [COMPETITOR-ANALYSIS.md](COMPETITOR-ANALYSIS.md); where they differ, that page is current.

# Athar: competition readiness (15 Dec 2026)

## 1. Research: what others did, and what is verified

| Project | What it is | Status | Source |
|---|---|---|---|
| **Sharjah Quest** (team Hayyakum, AUS) | First place, Sharjah Tourism Innovation Hackathon 2025. An AR tourism app with digital passports, heritage challenges, stamps and mascots. AED 20,000. | Verified | [WAM](https://www.wam.ae/en/article/bmkxm3s-innovation-hackathon-reimagines-tourism-experience), [AUS](https://www.aus.edu/node/121001) |
| **trail/s** (Ajman University) | Third place, same hackathon. Tourism plus assistive technology. | Verified | [Ajman University](https://www.ajman.ac.ae/en/news/2025/ajman-university-students-win-third-place-at-sharjah-tourism-innovation-hackathon-2025) |
| **SooqRoot** (Al Ain University) | Second place, "Farm to Market" universities hackathon (UAE Agriculture Conference 2026). AI matchmaking between local farmers and hotels or supermarkets. | Single source | [AAU](https://communication.aau.ac.ae/en/news/2026/engineering-students-achieve-second-place-in-%E2%80%98farm-to-market%E2%80%99-hackathon) |
| **HURUF** | Not found in any indexed UAE source. The closest is Qatar's *Madar Al-Huruf* (World Summit Award 2016). | **Not verified: make no claims** | [The Peninsula](https://thepeninsulaqatar.com/article/22/03/2017/Qatari-designed-app-wins-World-Summit-Award) |
| **Tatweer Hackathon, past winners** | No indexed results. The closest is TDRA's UAE Hackathon (2022 to 2024). | **Not verified** | [WAM, UAE Hackathon 2023](https://www.wam.ae/en/article/hszrgme7-tdra-announces-winners-uae-hackathon-2023) |
| **AD999** (Abu Dhabi) | An official app for requesting emergency help; it shares the caller's location. | Verified | [u.ae](https://u.ae/en/information-and-services/justice-safety-and-the-law/handling-emergencies/important-phone-numbers-) |
| **Incident reconstruction research** | SentinelAI (structures emergency communications and links records about the same incident), and multi-agent crash reconstruction from witness accounts. | Research, not consumer tools | [arXiv 2603.24856](https://arxiv.org/abs/2603.24856), [arXiv 2511.10853](https://arxiv.org/pdf/2511.10853v1) |

**What the winners have in common:**
- They are tied to a physical place (Sharjah Quest).
- They have one clear user and one clear benefit (SooqRoot: farmers and buyers).
- They show a working prototype.

None of the projects found combines social life, local commerce and emergency coordination. That is Athar's difference, and also its risk: judges may see two products. The demo has to show one thread running through both (section 5).

**Where Athar must not over-claim:**
- AD999 already shares a caller's location with responders. Athar does not replace it, does not call 998, and does not dispatch. It organises what the people *around* the incident know.
- Research systems already reconstruct incidents from many sources. Athar's version is narrower: Arabic and English witness statements, on the phone, with every line traced to a source. We found no consumer tool doing this, but "not found" is not "first in the world".

## 2. Feature audit

| Feature | Problem it solves | Different from existing apps? | Demonstrable | Keep or change |
|---|---|---|---|---|
| **Athar Seal** (signed code that rotates every 30 s, checked on the server) | Proves a real visit without GPS spoofing | Yes, for small places without a till | Yes | **Keep.** It is the trust layer under everything. |
| **لك نصيب** (moments that friends act on) | "Wish you were here" becomes a request to the farm and a promise to come back | Yes: it turns a social reaction into a real-world action | Yes, tested across sessions | **Lead with it** (scene 1) |
| **Farm requests, sales and metrics** | Farmers gain customers through visitors' friends | Partly (it resembles SooqRoot), but driven by social moments | Yes | **Keep.** Interest, requests, confirmed sales and visits are counted separately. |
| **Season updates and promises** | Reasons to come back off-season | Yes | Yes | **Keep** (scene 2) |
| **AR Bury and Dig** | A surprise left at a place | Similar to geocaching | Yes | **Keep,** linked to لك نصيب ("bury a surprise for them") |
| **ورّث أثرك** (pass the Athar) | An object that travels only through real visits | Original | Yes | **Keep as secondary** |
| **نسيج الظفرة** (living tapestry) | Makes collective visits visible | Original visual | Yes, though empty until visits exist | **Keep** |
| **Grains, Place Cup, Golden Drops, Traces, Shot of the week, Oasis, Ride check-in** | Engagement and safety basics | Mostly conventional | Yes | **Keep but de-emphasise.** They crowd the home screen (top UX weakness). |
| **The Missing Minutes** | Fragmented witness information in remote incidents | Not found as a consumer tool | Yes, tested across sessions | **The emergency centrepiece** (scenes 3 and 4) |
| **توأم المكان** (owner-entered access, with who checked it) | The farmer's knowledge of the way in, available to everyone | Yes | Yes | **Keep.** Real Twins need in-person checks. |
| **ذاكرة المكان** (approved lessons, retrieved by meaning) | Places learn from rehearsals | Yes | Yes | **Keep** (scene 5) |
| **Terrain AI from satellite images** | Not built | n/a | No | **Not built,** on purpose: unverified route suggestions would be unsafe to show. |
| **Predictive risk** | Not built | n/a | No | **Not built:** no real incident data, and synthetic predictions would be invented numbers. |

## 3. The judging panel (simulated, critical)

Each evaluator names their strongest objection. The fixes made today are marked "Fixed".

| Evaluator | Strongest objection | Response or status |
|---|---|---|
| Emergency medicine specialist | "No clinician reviewed the event types or the missing-information checklist." | Open. **Required before any real use.** Stated in docs/EMERGENCY.md. |
| Paramedic | "Would this delay the call?" | 998 is on every screen; real mode starts with "Call 998 first". The ordering happens *after* the call, and works without AI. |
| Al Dhafra resident | "Will my family's private incident be visible?" | No. Statements are readable only by the coordinator, tested against the live database; lessons are public only after owner approval. |
| Farmer | "I can't spend time on an app." | The business app asks for a few lines once (a way in, landmarks) and offers simple accept or decline on requests. |
| Small business owner | "Show me money, not likes." | Metrics separate interest, requests, handovers, recorded sales and visits. No figures are invented. |
| Tourism authority | "Why would people come in summer?" | Season promises, harvest updates and Golden Drops. **Still to be proven in a pilot.** |
| AI engineer | "Is this just keywords?" | Measured against a keyword baseline: F1 0.61 against 0.45 on unseen wording. **Recall is low (0.52), and the contradiction model added nothing.** Reported honestly. |
| Software engineer | "Is the sync real?" | Yes: Supabase with row-level security, a server-side signature check, and tests across separate sessions. |
| Investor | "Who pays?" | Farms and cafés pay for confirmed visitors and requests; preparedness sessions are hosted by businesses. Not validated. |
| UX designer | "The home screen does too much." | **Open. This is the top fix:** لك نصيب and the Missing Minutes should lead, and the older features should step back. |
| Community specialist | "Does it build preparedness or just look good?" | Rehearsals with friends, and lessons a place keeps. Needs a supervised pilot. |
| Critical judge | "Two apps glued together?" | The demo has to show one thread: the same people, places and trust (Seal, Twin, friends) serve both. |

## 4. Scores (internal rubric, not official criteria)

| Criterion | Weight | Before today (posts and لك نصيب) | Now |
|---|---|---|---|
| Originality and innovation | 25% | 6.0 | 7.0 |
| Community and economic impact | 20% | 6.0 | 6.0 |
| AI and technical innovation | 15% | 2.0 | 6.5 |
| Emergency medical value | 15% | 1.0 | 5.5 |
| Problem relevance | 10% | 6.5 | 7.0 |
| User experience | 10% | 6.5 | 6.0 (more crowded) |
| Scalability and sustainability | 5% | 6.0 | 6.0 |
| **Weighted total** | | **4.8 / 10** | **6.4 / 10** |

These are our own estimates, not a prediction of the result.

**What would move the score most before the 19 December final:**
1. A cleaner home screen (UX).
2. One real farm with a real Twin and real requests (impact).
3. A clinician's review note (medical value).

## 5. The demo (about 3 minutes)

1. **Social connection (40 s).** Mariam scans the Seal at the date farm and sends the moment to Lena. Lena, in Abu Dhabi, picks 2 kg of Khalas and buries a surprise. The farmer accepts the request in the business app.
2. **Return visit (20 s).** Lena promises to come back in summer. The farm posts "harvest next week". Both see it next to their promise.
3. **Simulated emergency (40 s).** The screen reads SIMULATION. Three witnesses add statements on their own phones, using a code:
   - one says where it happened
   - one says what happened (in Arabic)
   - one says what was done

   The farmer's verified east gate is already in the farm's Twin.
4. **The AI (50 s).** Tap "Put it in order". Show:
   - the timeline, each line with its source
   - "assumed" on a guess
   - the place disagreement, left unresolved
   - what is still unknown
   - the verified way in, and the unverified one marked "do not rely on it"
   - the Arabic handover

   Then say the honest numbers: 0.61 against 0.45 on unseen wording, all of it running on the phone.
5. **Collective memory (30 s).** A lesson from the rehearsal ("say the gate first") goes to the farmer for approval. The next rehearsal at that farm shows it.

**Closing line:** *The same community that creates memories and supports farmers also holds the knowledge that helps when something goes wrong. Athar connects both.*

## 6. Before the final

| Item | Who | Status |
|---|---|---|
| Open the rehearsal once on a phone on a normal network. The models load from Hugging Face; this development machine's proxy blocks that. | Team | **Open** |
| A clinician's review note on the wording and the event types | Team | **Open** |
| A native Arabic review | Team | Open |
| One real farm: a Twin checked in person, and a menu | Team | Open |
| A cleaner home screen | Build | Open |
| Revoke the Supabase setup token when done | Amr | Open (it expires on its own in 7 days) |

## 7. The story world, النصف الآخر (added 15 Dec, evening)

The brief: Athar should become a social game played across Al Dhafra. Its signature is that **nobody has the full story**. Details are in `docs/STORY.md`.

**What exists elsewhere.** These are well-known products, from general knowledge. We did not check them again today, so do not quote them as research.
- **Location games:** Ingress and Pokémon GO.
- **Alternative reality games:** *I Love Bees*.
- **Immersive theatre:** Punchdrunk's *Sleep No More*.
- **Games built on split information:** *Keep Talking and Nobody Explodes*, *We Were Here*.

Split information between players is an established game design, not our invention. What we did not find is the combination below, but "not found" is not "first":
- split evidence between people who already know each other;
- unlocked only by both being verified at a real local business;
- the business taking part in its own words;
- a stranger's story starting from what someone left in the sand.

**The panel again, briefly and critically.**
- **Judge:** the five-second message is now clear on the home screen. The risk is that judges see three products: social, game and emergency. Answer: the same principle ("nobody has the full story") runs through the game *and* the Missing Minutes, and the demo must say that in one sentence.
- **Adult player:** the evidence is varied (a log, a weave, a tally, a cassette), and the private keep-or-show choice is a real social choice. **Weakness:** there is only one full chapter. After it, "spring" is a promise, not content. A returning player has nothing new yet.
- **Farmer:** it is simple (one switch, their own words, an optional offer) and the numbers come from real records. **Weakness:** one pair per chapter is small; the value only shows at scale.
- **Game and narrative designer:** consequences are real but shallow (two choices). The pairing only works if your friends play, although the archive and "not now" keep it from blocking.
- **AI engineer:** the AI is real and measured, but it chooses and connects; it does not write. If we claim "AI-generated story", we lose credibility. Say exactly what it does.
- **Emergency specialist and paramedic:** unchanged and kept separate, which is correct. The fictional emergency rehearsal is not yet connected to the story's split-information format.
- **Investor:** the story gives a reason to visit and to bring someone, which is the business model. It needs a writer who can keep adding chapters.

| Criterion (internal) | Weight | Before the story | Now |
|---|---|---|---|
| Originality and innovation | 25% | 7.0 | 8.0 |
| Community and economic impact | 20% | 6.0 | 6.5 |
| AI and technical innovation | 15% | 6.5 | 7.0 |
| Emergency medical value | 15% | 5.5 | 5.5 |
| Engagement and user experience | 10% | 6.0 | 7.0 |
| Technical feasibility | 10% | 7.0 | 7.0 |
| Scalability and sustainability | 5% | 6.0 | 6.0 |
| **Weighted total** | | **6.4** | **7.0 / 10** |

These are still our own estimates. **Why we might still lose:**
1. Only one chapter is written.
2. No real farm has said yes yet.
3. No clinician has reviewed the emergency part.
4. Arabic needs a native review.
5. The live demo depends on the network and on two phones.

**The demo, with the story (about 3 minutes).**
1. Open Athar: "Nobody has the full story."
2. Phone A finds its piece from a farm visit, with its reason shown.
3. Phone B takes another piece. A invites B, and each shows that its evidence is different.
4. They talk it through and answer. Each finds a private second line; one keeps it, one shows it.
5. Both scan the farm's Seal. Each phone shows a different text, the owner's own words, and the optional offer, which reaches the farm's app.
6. A buries her half. A third phone seals the farm and digs it up.
7. Switch to the Missing Minutes, clearly marked as a rehearsal: the same principle, real AI, 998 first.
8. End: "Nobody has the full story. Everyone leaves an athar."
