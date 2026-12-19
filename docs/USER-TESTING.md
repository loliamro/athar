# User testing report (template: to be completed with real results only)

Status: **template. Every field marked PENDING stays empty until the team supplies it. Nothing here is a result.**
Rules we follow: no invented participants, ratings, quotations, dates or changes; no feedback submitted on anyone's behalf; no backdated submissions; automated browser tests are technical checks, not user testing.

## 1. What is confirmed (from our Milestone 3 submission)
- Milestone 3 (15 December 2026, pass or fail) reported that the working core was tested in Al Dhafra by **two brothers who live there**. The team has confirmed this by message.
- The version tested then was the Milestone 3 core (`milestone3.html`), before the later redesign into Investigation and Community.

## 2. What is not yet reconciled (team to confirm before we claim anything)
- Our 16 December project description said no new external testers had played the app. The statements must be reconciled: which sessions were Milestone 3, which (if any) were later, and what exactly was tested.
- Whether the recording and written feedback from Milestone 3 exist and may be published. PENDING

## 3. Participants (names are kept by the team and published only with the participant's permission)
| ID | Who | Age group | Device | Where | Date | Consent to publish feedback |
|---|---|---|---|---|---|---|
| T1 | A brother living in Al Dhafra | PENDING | PENDING | PENDING | PENDING | PENDING |
| T2 | A brother living in Al Dhafra | PENDING | PENDING | PENDING | PENDING | PENDING |
No minors in the anonymous in-app survey. If a participant is under 18, consent is the organizer's requirement and the guardian's: PENDING.

## 4. Session notes (one block per participant; real observations only)
- What they were asked to do: PENDING
- What they did without help: PENDING
- Where they hesitated or got stuck: PENDING
- What they said, in their words, with permission: PENDING
- Photo or recording reference, if any: PENDING

## 5. Ratings (1 to 5)
Taken from the in-app anonymous form (Profile, then "What did you think?") or from the participant directly, never filled in by the team.
| Question | T1 | T2 | Anonymous in-app average (n=) |
|---|---|---|---|
| Enjoyment of the game | PENDING | PENDING | PENDING |
| Ease of understanding | PENDING | PENDING | PENDING |
| Playing with a friend | PENDING | PENDING | PENDING |
| Finding your way around | PENDING | PENDING | PENDING |
| Likelihood of visiting Al Dhafra | PENDING | PENDING | PENDING |
| Interest in returning to Athar | PENDING | PENDING | PENDING |

## 6. What we learned and what we changed
| Feedback (real, attributed to T1/T2 or anonymous) | Change we made | Where (commit or file) |
|---|---|---|
| PENDING | PENDING | PENDING |
Only changes that came from real feedback belong here. Changes we made for other reasons are not listed as caused by testing.

## 7. Anonymous in-app survey
- The form (Profile, then "What did you think?") asks six 1 to 5 questions (enjoyment, ease of understanding, playing with a friend, finding your way, wish to visit Al Dhafra, wish to return) and three optional text fields (difficulties, suggestions, anything else). No name, phone, email or ID is collected or stored.
- Storage: one row in the existing Supabase table `public.feedback`, insert-only for the public key and not readable through the app (`supabase/feedback.sql`, `supabase/feedback-v2.sql`). Rows from automated tests and local servers are flagged and left out of exports.
- Export for evidence (team member with the private token): `sh scripts/export-feedback.sh` writes `docs/feedback/feedback-export.csv` (real rows only) and prints the averages. As of this template there are **0 real submissions**.
- Commit the export only after checking that no free text contains personal details.

## 8. Limits we will state honestly
- Sample size, who the testers were, and the fact that some testing was of the Milestone 3 version.
- The mystery, feed posts and business interactions in the app include clearly labelled demonstration content.
- Automated tests (Playwright, three phone sizes) support technical verification only.
