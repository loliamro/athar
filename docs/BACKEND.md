# Backend: Supabase setup (about 20 minutes)

Without the steps below, Athar runs in **demo mode**:
- all data stays in one browser
- the app shows "DEMO MODE" on every screen
- nothing is shared between phones

With them, the fabric is shared across phones and the server is the authority on visits, contributions, benefits and redemptions.

**Why Supabase.**
- Postgres, so encounters, stages and contributions are relational and fit tables naturally.
- Row-level security, so access rules live in the database rather than in the app.
- Anonymous sign-in, so visitors need no account.
- Email one-time codes for hosts.
- Edge functions (Deno, with Web Crypto) for checking Seal signatures on the server.
- Storage for photos.
- Realtime, so the fabric moves while you watch.
- A free tier that covers the hackathon.

Firebase would need more custom code for relational rules and server-side ECDSA.

## 1. Create the project
1. Sign up at https://supabase.com and create a new project. Pick the closest region (Middle East or Europe) and a strong database password, kept in a password manager.
2. Go to **Project Settings → API** and copy two values:
   - the **Project URL**
   - the **anon public** key. It is designed to be public; access is enforced by the rules in `schema.sql`.
   
   **Never copy the service-role key into the app.**

## 2. Turn on sign-in
**Authentication → Providers:**
- **Anonymous sign-ins:** on (visitors)
- **Email:** on, with "Confirm email" on. Hosts receive a 6-digit code by email.

## 3. Create the tables, rules and transactions
**SQL Editor → New query:** paste the whole of [`supabase/schema.sql`](../supabase/schema.sql) and run it.

It creates:
- **The tables:** participants, hosts, places, encounters, stages, visits, contributions, host_updates, follows, invitations, reservations, redemptions and reports.
- **Row-level security** on every table.
- **Column grants** that keep the forward message and a place's verified flag safe.
- **The server-side functions:**
  - `contribute`, which checks a fresh visit at the right place, an open stage, its date dependency, capacity, single use and a daily limit
  - `read_forward`, which shows the forward message only to its author or whoever completes the next stage
  - `claim_benefit` and `redeem`, a single-use transaction id
  - `invite_contributors`
  - `host_impact`, which counts recorded events only
- **The `media` storage bucket:** 5 MB limit, images only, each user writes only into their own folder.

## 4. Deploy the Seal validator
Install the Supabase CLI (https://supabase.com/docs/guides/cli), then run:
```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase functions deploy validate-seal
```
Or create a function named `validate-seal` in the dashboard and paste [`supabase/functions/validate-seal/index.ts`](../supabase/functions/validate-seal/index.ts). The function reads `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from its own server environment; Supabase sets them.

## 5. Point the app at it
Edit [`app/config.js`](../app/config.js):
```js
window.ATHAR_CONFIG = { supabaseUrl: 'https://<ref>.supabase.co', supabaseAnonKey: '<anon public key>' };
```
Commit and push. The "DEMO MODE" bar turns green and reads "LIVE".

## 6. Verify places (the Athar team)
A host registers a place in the host portal; it starts **unverified**, and the visitor app shows it in saffron with a warning. After visiting the place in person, set it verified in **Table editor → places → verified = true**. Hosts cannot change this column.

## 7. Moderation
- Visitors report contributions from the letter.
- Reports land in the `reports` table.
- To hide a contribution, set `contributions.hidden = true`; it disappears for everyone except its author.
- Mark the report as handled with `resolved = true`.

## Security model, stated honestly
- **A visit** is created only by the edge function, and only after it has checked all of these:
  - the ECDSA P-256 signature against the place's registered key
  - that the 30-second window is current (±1 window)
  - the rate limit (12 per participant per 10 minutes)
  - replay: one visit per participant, place and window, enforced by a unique index
- **Rewards and single-use actions** are server-authoritative. Contributions, benefit ids and redemptions are written only by `SECURITY DEFINER` functions, and every redemption has a unique transaction id that can be redeemed once.
- **What a Seal cannot prove.** A live code can be relayed to someone far away (for example over a video call) within its window. So a visit means "saw this place's live code in time", not "was physically there". This is mitigated by:
  - in-person verification of places
  - short windows
  - rate limits
  - hosts seeing who actually took part in their encounters
- **Remote participation** is never counted as a visit: following, reading and reservations need no Seal.
- **Privacy.** Visitors are anonymous ids with an optional nickname. No phone numbers or emails are collected from visitors. Host emails are used only for sign-in.

## Offline behaviour (live mode)
- **Reading:** the last fabric is cached, and the app says when it is showing the cached copy.
- **Contributions:** they go into an on-phone queue, shown as **queued**. They are sent when the connection returns, then shown as **sent** and finally **woven in**. Any the server refuses are shown as **failed**, with the reason.
- **Visits:** a visit still needs the server at the moment of scanning, because the server is what validates the Seal.
