# Athar: Milestone 3 test kit

Milestone 3 (15 December 2026) needs a **working core tested by at least 2 real people**, a short recording, and written feedback from each tester saying who they are and how they relate to the problem.

## The two apps

| Who | Link | What it does |
|---|---|---|
| Business (stall, cafe, farm, guide) | https://loliamro.github.io/athar/app/business.html | Creates the place's Athar Seal and confirms rewards |
| Visitor | https://loliamro.github.io/athar/app/ | Scans the Seal to check in, earns points, gets rewards, posts moments, ride check-in |

Both work in the phone's browser (Chrome on Android, Safari on iPhone). No install, no account, no personal data.

## How the core works (for the judges)

- **Athar Seal:** the business phone creates an ECDSA P-256 key pair with the browser's Web Crypto API. The private key cannot be exported and never leaves that phone. Every 30 seconds the phone shows a new QR code that is **signed** with that key: place ID, time window and location.
- **Check-in:** the visitor's phone checks the signature against the place's public key, checks the code is no more than about 60 seconds old, allows one check-in per place every 4 hours, and if both phones know their location, rejects visitors more than 600 m away.
- **Verified vs unverified places:** places approved by the team are listed in [`app/places.json`](../app/places.json). A place added only by scanning its place card shows as "Unverified".
- **Rewards (two-sided handshake):** the visitor shows a reward code, the business confirms it and shows a **signed receipt**, and the visitor scans the receipt. Only then are points deducted. Each receipt works once.
- **Ride check-in:** group, route, return time and a helmet check. The group is told through the phone's share sheet (for example WhatsApp). If the rider is late, the app alerts them and offers "Message my group" with their last location, and "Call 999".

### Tested before submission (10 to 11 December 2026)
| Case | Result |
|---|---|
| Seal from a place not yet added | Rejected: "not on Athar yet" |
| Place card scanned | Place added as unverified |
| Code signed by a different key (forged) | Rejected: signature not valid |
| Code from 5 windows ago (about 2.5 minutes) | Rejected: expired |
| Live Seal | Accepted, +30 points |
| Same place again within 4 hours | Rejected: already checked in |
| Generated QR decoded by the scanner library | Matches the signed code exactly |
| Receipt altered to a different reward | Rejected |
| Valid receipt | Accepted, exact points deducted |
| Same receipt used twice | Rejected |
| Ride past return time | Overdue screen with "Message my group" and "Call 999" |

### Known limits (honest)
- Points, moments and rides are stored on the visitor's phone only in this version. There is no shared server yet, so there is no shared feed or leaderboard.
- Someone standing next to a visitor could forward a live code within the 60-second window. A location check and the 4-hour limit reduce this; the business confirm step protects rewards.
- Ride alerts work only while the app is open; the group already has the return time from the start message.
- Athar does not replace emergency services.

## Test session plan (about 15 minutes)

**Tester A: a local business owner or stall holder** (ideally at Liwa International Festival)
1. Open the business link and set up the place: name, type, two rewards, location.
2. Keep the Seal screen open.
3. Later: scan the visitor's reward code, confirm, and show the receipt.

**Tester B: a visitor**
1. Open the visitor link and scan the business's **place card** (Business → Place card).
2. Scan the live **Seal** and get points. Add a moment with a photo.
3. Optional: start a ride check-in with the helmet box ticked, then tap "I'm back safe".
4. Get a reward from that business and scan their receipt.

For the test, the team can approve the business by adding its details (Business → Place card → Copy) to `app/places.json`, so it shows as verified.

**Record:** a short screen or phone video of steps 2 to 4 (faces only with consent).

## Feedback form (one per tester)

Copy this, fill it in, and save it in `docs/feedback/` with the tester's role instead of their name.

```
Tester role: (e.g. date farm owner in Liwa / visitor from Abu Dhabi)
How they relate to the problem:
Date and place of test:
What they did in the app:
What worked well:
What was confusing or broken:
Would they use it? Why or why not?
For businesses: would they offer rewards for verified visitors? What would be fair?
Consent to be named in the submission: yes / no
```

Names are removed before submission unless the tester agrees, as the hackathon rules require.
