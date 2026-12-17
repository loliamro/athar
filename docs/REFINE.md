# Round 2 refinement (17 Dec 2026): what was built, what is not done

Backup of the version before this round: branch `backup/before-round2-refine`.

## Built, tested and live

| Brief section | What exists now | Commit |
|---|---|---|
| 1. Half-screen bug | On any window wider than 520 px (laptops, tablets, phones on their side), the app was drawn inside a 392 × 844 phone mock-up. It now fills the window at every size, with one readable column on wide windows. It keeps clear of the iPhone notch and home indicator (safe areas, installed app). Phones on their side get a slimmer tab bar and an opening that scrolls. `tests/layout.spec.mjs` checks six sizes in English and Arabic. | 11de681 |
| 7. Profile picture | A round avatar replaces "Me" in every masthead: your photo, or your initials. It has a round crop with drag and zoom, stays on the phone, and updates everywhere at once. | a0d37a7 |
| 9–10. Story camera and stamps | "+ Share" opens one camera screen: live camera or gallery, the place, five filters with strength, the place's stamp, then post, save, share, or save the stamp alone as a transparent PNG. Thirteen places have an original drawn emblem and two stamps each (a perforated postage stamp and a round seal). The stamp is drawn above the filter, so it is never filtered. It is placed on the quietest corner inside the sharing safe area, and you can drag, pinch, turn, ink and fade it. The photo is centred on its most detailed part. A place picked from the list is only a tag; only a Seal counts as a visit. `dev/stamps.html` shows every stamp. `tests/camera.spec.mjs` | ae3fb6e |
| 3. The case as one scene | A drawn night scene, one sentence, one objective, a line-up of five illustrated suspects with alibis stamped across them, one main action, evidence as slips you tap to read, and everything else in one fold. | e28f270 |
| 8, 11. Fading Traces | A picture for friends that expires after 24 hours. Visibility is enforced by row-level security on the server, and expired rows are deleted on the next read or post (`supabase/traces.sql`, applied). Expiry was verified by forcing a trace's time into the past. Sand gathers in from the edges as it ages, and a finger brushes it away. A friend can add their side, and if both choose Keep, the two pictures stay private to the two of them. `tests/traces.spec.mjs` (two friends and a stranger who sees nothing). | 1d74d20 |
| 13–16. Rewind | A once-a-year invitation, only with enough real activity and never over a case or sheet. Dismissing it does not force it again, and an entry stays on the home. The film moves through a dune landscape that changes with each scene, lays photographs out by their shape and subject, and presses in a stamp journal of really sealed places. The music is a licensed recording (Ibn Al-Noor, Kevin MacLeod, CC BY 4.0, credited), timed to the identity reveal, with a remembered mute that stops for 998. `tests/rewind.spec.mjs` | aeb3720 |
| 17. Businesses | "Your stamp" shows the place's own stamp in both designs, saved as PNG. A visitor who just scanned its Seal finds it first in the camera. | aeb3720 |

## Not done, or partly done (honest)

- **Video stories:** the camera takes photos only. Filtering and exporting video is not built.
- **Vendor-led evidence in the mystery** (a farmer's photograph, a physical envelope, a craftsman who reads a pattern): not built. The farm still ends the chapter by Seal, words and voice.
- **The rest of the interface:** the feed, map, place sheets, Oasis and Place Cup did not get the editorial pass. The camera, case, traces and film did.
- **Music:** one licensed track for the film. Separate moods for the opening, investigation and discovery are not made. Original or other licensed recordings would have to be supplied.
- **AI:** unchanged. The desert identity, the companion and the photo focus are rules or simple image measures, not machine learning, and are described that way.
- **Profile journal:** stamps appear in the film and the Stamps tab. A full travel-journal page in the profile is not built.
- **Location names:** taken from well-known official spellings. Coordinates are approximate town centres, used only to suggest a place on the phone and never stored or sent.
- **Stamps** are original drawings. They are not official logos, and the business screen says so.

## Needs real people

Testers on this version (`docs/TESTER-KIT.md`), and a real farm or shop to replace the labelled Demo farm.
