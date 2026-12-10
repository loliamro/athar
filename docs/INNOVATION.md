# Athar (أثر): innovation roadmap

What makes Athar more than "a social app with points", based on research into what exists, what failed elsewhere, and what Al Dhafra is missing. Each feature lists the evidence behind it. Where evidence is weak or missing, we say so.

Last updated: 10 December 2026.

---

## What the research found

| Finding | Why it matters for Athar | Source |
|---|---|---|
| Off-roaders in the UAE rely on scattered tools, from GPS apps to informal WhatsApp groups. A 2025 Zayed University review recommends one platform that combines live tracking, safety alerts and social features. | That combination is exactly Athar's safety and social side. No single app does this today. | [ZU Scholars, 2025](https://zuscholars.zu.ac.ae/works/7709) |
| Desert rescue requests rise roughly tenfold in winter. One volunteer rescue group reports more than 85,000 requests in four years. | The festival season is also the riskiest season. Safety features matter most exactly when Athar is busiest. | [Khaleej Times](https://khaleejtimes.com/uae/requests-for-desert-rescue-rise-10-fold-in-winter-rescue-group?amp=1), [Virgin Radio](https://www.virginradiodubai.com/trending/uae/uae-launches-regions-first-search-and-rescue-app/) |
| Official SOS tools exist (National Search and Rescue Centre app, police apps), but they are for emergencies. Trip sharing among riders is informal. | Athar must not compete with 999 or official SOS. It fills the gap before an emergency: who went where, and who is late. | [Khaleej Times](https://khaleejtimes.com/uae/stranded-in-uae-desert-rescue-chopper-is-a-button-away?amp=1), [The National](https://www.thenationalnews.com/uae/2022/05/30/abu-dhabi-introduces-sos-system-on-police-app-to-report-emergencies-faster) |
| GPS check-ins are easy to fake, NFC tags can be cloned, and photographed QR codes can be reused. Research proposes cryptographic, signed check-ins. | If points are worth something at real shops, check-ins must be hard to fake, or businesses lose trust. | [Polakis et al., ACSAC 2013](https://www.cs.ucy.ac.cy/~elathan/papers/acsac2013.pdf), [US patent 8583933](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8583933) |
| Pokémon GO drove real foot traffic to nearby businesses in 2016, but most evidence is surveys or single stores, and one source says the effect faded as the novelty wore off. | Golden Drops can work, but only if they keep renewing. Design for repeat value, not a one-time craze. | [TechCrunch](https://techcrunch.com/2016/07/11/pokemon-go-is-doing-what-few-apps-can-driving-real-world-traffic), [City, University of London study](https://openaccess.city.ac.uk/32647/1/3641509.pdf) |
| Tourism apps elsewhere already let visitors check in and redeem points at local businesses, but we found no independent results for them. | The basic idea is not new. Athar's novelty has to come from verified presence, safety, and Al Dhafra's seasons, and we should measure results ourselves. | [Bandwango](https://www.Bandwango.com/product/gamification), [Visit Widget](https://visitwidget.com/?p=18191) |
| Digital stamp rallies in rural Japan raised participants' interest in and attachment to the region (self-reported). | Collecting places works as a reason to explore beyond the main site. | [IJACSA paper](https://thesai.org/Downloads/Volume17No10/Paper_4-The_Role_of_ICT_Based_Spatial_Design_Interfaces.pdf) |
| Al Sadu weaving is on UNESCO's list, its weavers are a shrinking group, and Talli artisans from Liwa promote their craft at festivals. Abu Dhabi's Sougha initiative pays some artisans a monthly income. | Crafts are a real, local, year-round reason to visit, and a place where points can turn into income. | [UNESCO](https://ich.unesco.org/en/RL/al-sadu-traditional-weaving-skills-in-the-united-arab-emirates-02223?RL=02223), [Gulf News](https://gulfnews.com/amp/story/uae%2Fuae-heres-how-emirati-artisan-preserves-talli-art-1.500010387), [Khaleej Times](https://www.khaleejtimes.com/uae/weaving-up-life-in-desert) |
| Al Dhafra has events across the year, not only in winter: watersports and maritime festivals at Al Mirfa and Al Mugheirah in February, summer beach activities in July and August, the Liwa Date Festival in July. | Athar's season can follow the real calendar, giving visitors a reason to return in every season. | [Visit Abu Dhabi, Al Mirfa](https://visitabudhabi.ae/en/where-to-go/marinas-waterfronts/al-mirfa), [Visit Abu Dhabi, Maritime Festival](https://visitabudhabi.ae/events/al-dhafra-maritime-festival-16th-edition), [Khaleej Times](https://www.khaleejtimes.com/uae/abu-dhabi-summer-camps-2026-free-paid-options?amp=1) |
| Abu Dhabi targets 39.3 million visitors by 2030. Al Dhafra's average length of stay rose 28 percent in the first half of 2025. | Longer stays mean more time to spend locally. Athar can help turn day trips into longer stays. | [Economy Middle East](https://economymiddleeast.com/news/abu-dhabi-tourism-strategy-to-attract-39-3-million-visitors-by-2030), [Arabian Business](https://www.arabianbusiness.com/industries/travel-hospitality/abu-dhabi-tourism-surges-47-as-4m-visit-cultural-sites-24-5bn-gdp-goal-in-sight) |

---

## The deeper features

### 1. Athar Seal: proof that you were really there
The heart of the business model. A check-in only earns points if it is **proven**, not just claimed.

- Each business shows a **rotating code** on any phone or tablet. It changes every 30 seconds, so a screenshot shared on WhatsApp is useless a minute later.
- The visitor's app sends the code, the time and its location to the server. The server checks all three before awarding points: the code is current, it belongs to this place, and the location is plausible.
- For high-value rewards, the business taps **Confirm** on its own screen. That's a two-sided handshake.
- **Why it is new here:** research shows GPS-only and static-QR check-ins are easy to fake. Points that local businesses pay for need trust.
- **Honest limit:** no check is perfect. The goal is to make cheating harder than visiting.

### 2. Convoy Mode: never ride alone, digitally
This goes deeper than a check-in form. It is a **group trip** that the whole squad can see.

- **Buddy pairs:** each rider is paired with another. If one stops moving or goes off-route, their buddy is alerted first.
- **An escalation ladder for late riders:** first the group is alerted. Then a marshal at a partner camp, if there's a partnership. Then the app shows one-tap **999** and the rider's last known coordinates, ready to read out to the operator.
- **Weak signal:** the app keeps the last known position and sends updates when signal returns. A later version could relay SOS between nearby phones over Bluetooth, as some offline SOS apps do. That only works within Bluetooth range, and we have not tested it.
- **Honest limit:** Athar never replaces 999 or official SOS apps. It closes the gap before an emergency.

### 3. Safety that pays the squad
- Safe-riding points (helmet check-in, approved zones, back on time) go to the **whole squad**, as a multiplier on everything else they earn.
- One reckless rider costs friends their bonus. That uses social pressure in the safe direction.
- Points never reward speed.

### 4. Golden Drops that don't fade
Novelty wears off, so Drops are designed to renew:
- **Hosted by local young people**, who choose spots and earn a fee. New hosts mean new Drops.
- **Quiet-time and summer Drops** pay more, which pulls visitors to quiet hours and the low season.
- **Businesses pay only for verified visitors** a Drop brings (via Athar Seal), not for advertising.

### 5. Hands of Al Dhafra: a crafts trail
- Profiles of local artisans (Sadu, Talli and others, with their consent), short "watch me make it" videos, and workshops booked with points.
- A Crafts stamp book: collect every craft across the region.
- **Why:** a year-round, local reason to visit that turns points into artisan income and supports crafts that are shrinking.

### 6. The Al Dhafra Year
The season follows the real calendar, so there is a reason to come back every few months:
- Winter: Liwa International Festival, then the Al Dhafra Festival.
- February: the watersports and maritime festivals on the Mirfa coast.
- Summer: beach activities, and the Liwa Date Festival in July.
- Each event is a chapter. Low-season chapters carry double points.
- **Return Pass:** at the end of a visit, Athar gives a voucher that only works in the **next** chapter, so leaving is the start of the next trip.

### 7. Stay one more night
Points multiply for overnight stays (verified at a partner hotel or camp), and a "two-day trail" unlocks only on the second day. This supports the trend toward longer stays in Al Dhafra.

### 8. Insights for the region (anonymous)
Businesses and partners see **anonymous, combined** numbers: which places are busy, when, and where visitors go next. No personal data, nothing about individuals, and below a minimum crowd size nothing is shown at all.

---

## What we build for Milestone 3 (15 December)

The goal: a **working core** two real people can use, not every feature.

| Part | Real for Milestone 3 | Mock-up for now |
|---|---|---|
| Visitor check-in with Athar Seal (rotating code on the business phone) | Yes | |
| Points balance and one real reward redemption | Yes | |
| Feed of verified posts | Yes, simple | Filters and video |
| Ride check-in with group link, overdue timer and alert | Yes | Bluetooth relay |
| Golden Drop (one live Drop) | Yes | Host marketplace |
| Crafts trail, Year chapters, insights | | Shown in the prototype |

**Test with 2 or more real people:** one business owner (who runs the Seal screen and redeems a reward) and one visitor (who checks in, earns points, posts and starts a ride check-in). Record a short video and collect written feedback from each.

---

## Open questions to verify
- Is iPhone Emergency SOS via satellite available in the UAE? Apple's country lists we checked do not include the UAE.
- What the festival organisers and Liwa Sports Club would allow for marshals or camp partnerships.
- Fair point values and fees, to be agreed with the first local businesses.
- Bluetooth SOS relay: works only in range; needs testing before any claim.
