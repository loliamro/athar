# Demo Mode (الوضع التجريبي)

One device plays the whole two-player mystery, on the app's real screens. The second player, the farm, the farm's Seal and the later visitor are simulated, and the screen says so all the time: "Demo Mode — Simulated Session" / "الوضع التجريبي — جلسة محاكاة".

It is separate from the earlier "Try the interactive demo" for judges (`app/demo.js`, `app/demo-guide.js`), which still works as before.

## Start

- **Demo Mode | الوضع التجريبي** on the opening screen, or **Demo Mode** in Profile, under More.
- Direct links: `index.html?demomode=guided` or `index.html?demomode=free`. Add `&lang=ar` for Arabic.

| Choice | What happens |
|---|---|
| Guided presentation | Plays all 11 stages by pressing the app's own buttons, in about 75 seconds. Touch the app or press pause to take over. |
| Free simulation | You play. The partner answers when it is their turn. |

## Controls

On a phone the controls sit under the app. On a laptop (900 px and wider) they stand beside it. They never cover it.

| Control | What it does |
|---|---|
| ‹ ▶ › | Previous checkpoint, play or pause, next stage. Playing again after a pause starts the current stage again. |
| Yellow button | The simulated partner's next action. It appears only when they have one. |
| Player 1 / Player 2 | Shows the other phone. Each sees only their own evidence and what was shown to them. The strip turns blue for Player 2. |
| Automatic / Manual partner | Automatic answers after 0.5 to 5 seconds. Manual waits for the yellow button. |
| Simulate Scan | Opens the farm's phone, reads the QR on its screen and gives it to the app's scanner. |
| Restart stage, Restart demo | Back to that stage's checkpoint, or to the beginning. |
| Stages | Jump to any stage. |
| Explore | Feed, 24-hour story, photo post, stamps, clues, AI suggestion and speech, Al Khairat House, business portal, weekly analytics, an expired Seal. |
| Exit Demo Mode | Deletes the simulated session and opens your own Athar. |

## Stages

1 A mystery for two · 2 A friend joins · 3 Different evidence · 4 Join the torn halves · 5 Search the scene · 6 Name the thief · 7 Go there, scan the Seal · 8 The ending · 9 Leave something behind · 10 The community · 11 What the farm gains

Jumping to a stage replays the game's own actions up to that point (`build()` in `engine.js`). If the case is already there, it is kept.

## How it is built

| File | Part |
|---|---|
| `app/demo-mode/isolate.js` | First script on the page. Private storage, separate database, server requests refused. |
| `app/demo-mode/engine.js` | The server's story rules for two players, the partner, the checkpoints, the Seal check. |
| `app/demo-mode/panel.js` | The way in, the controls, the guided presentation. |
| `app/demo-mode/host.js` | Demonstration data for the real business portal. |
| `app/demo-mode/demo-mode.css` | Its look, from Athar's own tokens. |

### Isolation

- Demo Mode belongs to one browser tab. The flag and all demo data live in that tab's `sessionStorage`.
- In that tab `localStorage` is replaced by a private store, with a separate part for each player. Your real storage is never read or written, so there is nothing to restore if the tab crashes.
- The app's database is opened under another name and deleted on exit.
- Requests to the Athar server are refused before they leave the device, along with any upload to another site.
- If a browser does not allow this, Demo Mode does not start.

### Seals

The demo farm's signing key is made on the device, cannot be exported, and exists only in the demo database. The app's own signature and time-window checks run on it. Expired, forged and reused codes are refused in the demo too.

Normal Athar refuses a demo Seal, because neither the app nor the server knows that farm. No production check was changed.

## Limits

- The first load needs a connection. After it, the mystery, the portal and the simulated scan work without one. On the https site, a refresh works offline too.
- The AI suggestion and speech-to-text download a model the first time (from Hugging Face). Some networks block that, and then the screen says so. Try them on the presentation device beforehand.
- The weekly numbers before this week are samples, and the portal says so.
- The Missing Minutes and 998 are real tools and stay outside Demo Mode. A rehearsal started there uses the server.
- A new checkpoint clears what was made in the demo after it, such as a story you posted.
- The guided presentation always has the same culprit. In a free game the culprit is random; checkpoints use the fixed one.

## Tests

`npx playwright test tests/demo-mode.spec.mjs`
