# The demo (الوضع التجريبي)

One button, one demonstration, six stages. You control it: nothing moves until you press Next. It runs on Athar's own screens. The place is Al Khairat House, our real partner: its name, photos, address and the words in the ending are real. It has not switched on a live Seal, so the code shown is a sample and is labelled as one. The second player, the code, the scan and the later visitor are simulated, and the screen says so all the time: "Demo · simulated session" / "عرض · جلسة محاكاة".

## Start

Tap the round **Demo / العرض** button on the right edge of Athar. It opens the demonstration directly, in the app's current language.

- Drag it up or down. Push it to the right to hide it; a small handle stays on the edge. Tap or pull the handle to bring it back.
- It tucks itself into the edge when words or a control are under it, and it disappears in the camera and in full-screen stories.
- Keyboard: arrows up and down move it, right hides it, left brings it back.

`index.html?demomode=1` opens the demonstration directly (add `&lang=ar`). The older `guided` and `free` links open the same one.

## Present

| Control | What it does |
|---|---|
| Next | Plays one motion, then waits for you, for as long as you like. |
| Back | One step back, with the case exactly as it was then. |
| Key 7 | Optional: shares, likes and Grains, 3 steps, then Next opens stage 6. Next alone never enters it. See `COMMUNITY-REWARDS.md`. |
| Exit | Deletes the simulated session and opens your own Athar. |
| عربي / English | The same step again, in the other language. |

- Next is dimmed while something moves. Pressing it then finishes that motion at once. A double press never skips a step.
- On a laptop: arrow keys, presentation clickers (PageUp, PageDown), and the keys 1 to 6 to go straight to a stage when time is short.
- At the last step of a stage the app is live and you can touch it. Before that, touches on the app do nothing.

## The steps and what to say

21 steps and the closing line. All the motion together takes about 25 seconds; the rest of the time is yours.

| Stage | Press | What you see | Say |
|---|---|---|---|
| 1 Nobody has the full story | (start) | The case, Liwa 1970 | "Liwa, 1970. The star charts are gone. Two friends open the same case." |
| | Next | Player 1 clears Moza and Hamad | "Maryam can clear only these two." |
| | Next | Player 2's phone clears Rashid and Obaid | "Her friend can clear only the other two. They need each other." |
| 2 Put the halves together | Next | The torn page | "Each one holds half of a page." |
| | Next | The halves join, one suspect is left | "Together they can read it. One man has no alibi." |
| | Next | The two photos | "They check the scene." |
| | Next | The object is found | "One thing was left behind, and it is his." |
| | Next | The accusation | "They name the thief together." |
| 3 The case leads to a real place | Next | The shop | "But the ending is not at home. It opens at a real shop: Al Khairat House, in Madinat Zayed." |
| | Next | The scan button | "They both have to go there." |
| | Next | The places | "That is our idea: a game that makes people go out and explore Al Dhafra." |
| 4 Visit. Scan. Unlock. | Next | The sample Seal | "This is what the shop's screen would show. Today it is a sample code." |
| | Next | The scan frame | "You arrive and scan it. Today the scan is simulated." |
| | Next | The visit is confirmed | "The visit is confirmed." |
| | Next | The ending | "And the ending opens, with the shop's own words." |
| 5 Leave your أثر | Next | Bury your half | "Then you leave your أثر for the next visitor." |
| | Next | Your half was found | "Someone finds it later, and a new story starts." |
| | Next | The stamped photo | "You share your day, with the stamp of the place." |
| | Next | The community | "Today's memory is tomorrow's discovery." |
| 6 Every visit helps a local shop | Next | Al Khairat House | "Al Khairat House in Madinat Zayed is our first confirmed partner." |
| | Next | The owner's weekly view | "Joining is free, and the owner sees the visits we bring. These numbers are samples." |
| End | Finish | The two halves of أثر join | "Nobody has the full story. ما أحد عنده القصة كاملة." |

### بالعربية

1. ليوا، ١٩٧٠. اختفت خرائط النجوم، وصديقان يفتحان القضية نفسها. / مريم تبرّئ هذين فقط. / وصديقها يبرّئ الآخرَين فقط. كلٌّ منهما يحتاج الآخر.
2. مع كل واحد نصف ورقة. / معًا يقرآنها، وواحد بلا عذر. / يفتّشان المكان. / شيء واحد تُرك هناك، وهو له. / ويسمّيان السارق معًا.
3. لكن النهاية ليست في البيت. تُفتح في مزرعة في ليوا. / وعليهما أن يذهبا إليها. / هذه فكرتنا: لعبة تُخرج الناس ليستكشفوا الظفرة.
4. هذه شاشة المزرعة. الرمز يتغيّر باستمرار، فصورته لا تنفع. / تصل وتمسحه، والمسح اليوم محاكاة. / تأكّدت الزيارة. / وتُفتح النهاية، وفيها كلمات المزارع نفسه.
5. ثم تترك أثرك للزائر التالي. / يجده أحدهم لاحقًا، فتبدأ قصة جديدة. / تشارك يومك، وعليه ختم المكان. / ذكرى اليوم اكتشاف الغد.
6. بيت الخيرات في مدينة زايد أول شريك مؤكّد لنا. / الانضمام مجاني، ويرى المالك الزيارات التي نجلبها. وهذه الأرقام للمثال.

## How it is built

| File | Part |
|---|---|
| `app/demo-mode/isolate.js` | First script on the page. Private storage, separate database, server requests refused. |
| `app/demo-mode/engine.js` | The server's story rules for two players, the simulated people, the checkpoints, the Seal check. |
| `app/demo-mode/panel.js` | The floating button and the six stages. |
| `app/demo-mode/host.js` | Demonstration data for the real business portal. |
| `app/demo-mode/demo-mode.css` | Its look, from Athar's own tokens. |

Every stage presses the app's own buttons. Going to a stage replays the game's own actions up to that point (`build()` in `engine.js`), and going back a step replays the stage unseen up to that step. A step ends at `q.hold()` in `panel.js`.

**Isolation.** The demo belongs to one browser tab. In that tab `localStorage` is a private store and the app's database has another name; both are deleted on Exit. Your real data is never read or written. Requests to the Athar server are refused before they leave the device. If a browser does not allow this, the button does not appear.

**Seals.** The sample Seal's signing key is made on the device and cannot be exported. The app's own signature and time checks run on it, and expired, forged and reused codes are refused. Normal Athar refuses a demo Seal. No production check was changed.

## Limits

- The first load needs a connection. After that it works without one, refresh included.
- The AI suggestion and speech-to-text are not in the demonstration, because they need a model download that some networks block. They are still in the app.
- The counts beside the places, the community accounts and the weekly numbers are examples, and the sentence on screen says so.
- The earlier "interactive demo" (`?demo=1`) still works by link. Its button left the welcome screen so that there is one demo to choose.
- On very narrow phones (320 px) the welcome screen has no free space for the round button, so only its handle shows there.

## Tests

`npx playwright test tests/demo-mode.spec.mjs`
