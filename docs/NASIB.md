# لك نصيب (a piece of here)

**"I wish you were here" becomes "when are we going together?"**

1. Visitor A scans a place's live Athar Seal. The **Athar server checks the signature** (`supabase/functions/seal`) and records a verified visit.
2. A sends that moment to chosen people only. There are no followers, no public counts and no feed.
3. From anywhere, Visitor B takes a piece of it. B can:
   - **choose something** from the place's menu (for example 2 kg of Khalas dates)
   - **ask the place** a question or a favour
   - **adopt a palm**
   - **bury a surprise** for A, which opens only while A's visit there is verified
   - **promise to come back together** in a season
4. The farmer sees the request in the business app and can:
   - accept or decline it
   - mark it **ready** or **handed over**
   - record the amount **paid** (a confirmed sale)
5. Both A and B see the outcome. B confirms it reached them.
6. The farm posts season and harvest updates (Golden Drops are announced automatically). Everyone who visited, asked, or received a moment from that place sees them, next to their promise to come back.

**Also included:**
- **نسيج الظفرة (the living tapestry).** Every verified visit is one thread: the area sets the colour, the season sets the pattern, and each person leaves a small shift in the weave. Names are never shown.
- **ورّث أثرك (pass the Athar).** You start an Athar at a sealed place and name its next place. Only someone with a verified visit at that next place can add their mark and send it on, and the same person can't pass it twice in a row. Everyone on the journey can follow it.

## How it is built

| Part | Where |
|---|---|
| Database, access rules, server functions | `supabase/nasib.sql`, on the Supabase project `ylryisqrisnhrrqyznyw` (free plan, EU) |
| Seal check, which records visits with the service role | `supabase/functions/seal/index.ts` |
| Shared data client (guest sign-in on every phone) | `app/nasib.js`, `app/nasib-config.js` (public anon key only) |
| Visitor screens | `app/nasib-ui.js`, `app/nasib.css`, hooked into `index.html` |
| Business screens | `app/nasib-host.js`, hooked into `app/business.html` |
| End-to-end test (separate sessions, live database) | `tests/nasib.spec.mjs` |

## Security

Every table has row-level security, and the public key can only do what the policies allow.

- **Visits:** only the Seal function can write them.
- **Moments:** only someone with a verified visit in the last 2 hours can post one, and only that person and the people they chose can read it.
- **Requests:** the place sees requests for products, palms and favours, but never buried words or promises. Only the place can answer a request.
- **Buried words:** a separate table, readable by the receiver only while they are standing there.
- **Photos:** a private bucket, where each person can upload only to their own folder.

The service-role key never leaves Supabase.

## What it does not do

- **No payments.** A request is a request; the place records a sale when it is paid in person.
- **The Seal has one honest limit:** a live code can be relayed to someone elsewhere within its 30-second window.
- **The numbers the business sees** are only from real records. They are kept separate:
  - verified visits
  - interest (moments, people reached)
  - requests
  - things handed over
  - confirmed sales
  - new customers
  - remote askers who later visited

## Running the test

```
npx playwright test tests/nasib.spec.mjs --project=phone-390
```

It creates its own places and people with a test tag and deletes them at the end.
