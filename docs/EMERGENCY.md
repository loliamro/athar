# الدقائق المفقودة · The Missing Minutes

In the minutes before help arrives, the people around an incident each know a different piece:
- where it happened
- what came first
- what was already done
- which gate a car can use

**Athar puts those pieces in order.** It produces one timeline with each witness's own words behind every line. It shows where witnesses disagree and what nobody knows yet, and adds the place's verified way in (its Emergency Twin).

**Pages:**
- `emergency.html`: the coordinator's board, in real mode or rehearsal mode
- `emergency.html?add=CODE`: a witness adding a statement from their own phone

The home screen has a 998 button and a "قبل الطوارئ" rehearsal entry.

## Safety rules, built in

- **998 comes first.** It is on every screen as a plain phone link, works without AI and without a connection, and Athar never calls for anyone.
- **It organises; it does not judge.** No diagnosis, no severity, no treatment advice, no "safe" verdicts. Observations are recorded "as reported".
- **Nothing is invented.**
  - Every timeline and handover line lists the witness sentences it came from.
  - Times stay stated, approximate (≈) or unknown.
  - Disagreements are shown, never resolved.
- **Statements are private.**
  - Only the coordinator reads all of them; a witness reads only their own (row-level security, `supabase/emergency.sql`).
  - Nothing is public or used as social content.
- **Rehearsals are labelled SIMULATION** everywhere, including in the copied handover.
- **Access information shows who verified it and when.** Unverified entries say "do not rely on it". Athar never declares a route safe.

## توأم المكان and ذاكرة المكان

- **Emergency access (توأم المكان).** In the business app, a farm owner names:
  - the landmarks people will mention
  - the ways in, each with a tick for "I checked this myself"; the owner's name and the date are recorded
  - where to meet the ambulance
  - where there is no phone signal

  The coordinator's board uses all of this. Only the ways in the owner ticked are shown as verified.
- **Place memory (ذاكرة المكان).** A place keeps short, non-identifying lessons: hazards, access, what went wrong in a rehearsal.
  - Anyone can propose one after a rehearsal, but it becomes visible only once the owner approves it.
  - After the statements are ordered, the board shows the three lessons closest in meaning to what was reported, using the same on-phone model.
  - Safety-critical information never depends on digging up a note: it is shown directly.

## The AI

- **Statement analysis:** open-source models run on the phone (transformers.js); statements are not sent to an AI service. The models:
  - `multilingual-e5-small` (MIT): what each sentence reports, and duplicates across witnesses
  - an optional `mDeBERTa` NLI deep check (MIT)
  - `Whisper base` (Apache-2.0) for voice
- **Times, hedging, negation and landmarks** are explicit rules in `app/emergency/mm.js`.
- **Measured on synthetic, fictional scenarios against a keyword baseline:** event F1 **0.61 against 0.45** on unseen wording. It still misses about half of unfamiliar phrasings, and the contradiction model added nothing measurable. Full results and limits: `lab/mm-eval/RESULTS.md`.

## Not done, and needed before any real use

- **Review by an emergency medicine professional** of the wording, the event types and the "missing information" checklist.
- **Agreement with the UAE emergency services** before any handover format is used with them. Athar is not integrated with 998 and does not dispatch.
- **Emergency Twins for real places,** verified in person by the Athar team as well as the owner. The demo farm's Twin and its lessons are fictional.
- **Real-world evaluation.** The current numbers are synthetic only.
