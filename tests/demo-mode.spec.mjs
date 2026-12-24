// Demo Mode (app/demo-mode): one floating button, one six-stage demonstration on the app's real screens, in a session
// that cannot touch the person's own Athar or the real database. docs/DEMO-MODE.md describes it.
// The tests of the first version (free play, a script panel, eleven stages) were replaced on 24 December 2026 because that
// interface was replaced; what they protected (isolation, Seals, offline use, layout, both languages) is tested here.
// Since 24 December 2026 the place is Al Khairat House, the real partner, with a sample Seal that says so; the wording checks follow.
// Nothing plays by itself: each press of Next is one motion, and Back is one step back.
import {test, expect} from '@playwright/test';

const only390 = info => test.skip(info.project.name !== 'phone-390', 'behaviour, not layout: one size is enough');
test.setTimeout(150_000);
test.use({actionTimeout: 15000});

async function normal(page, lang = 'en') {
  await page.goto('/index.html?nosplash');
  await page.evaluate(l => { localStorage.setItem('athar.lang', l); localStorage.setItem('athar.bio', 'my real bio'); localStorage.setItem('athar.name.test', 'keep me'); }, lang);
  await page.reload(); await page.waitForSelector('.dm-fab:not([hidden])', {state: 'attached'}); await page.waitForTimeout(500);
}
async function press(page) { if (await page.evaluate(() => document.querySelector('.dm-fab').classList.contains('tuck'))) await page.click('.dm-fab'); await page.click('.dm-fab'); }
const ready = page => page.waitForFunction(() => window.ATHAR_DM_PANEL && ATHAR_DM_PANEL.ready);
async function start(page, lang = 'en') {
  await normal(page, lang); await press(page); page.sent = [];
  await ready(page); page.on('request', r => { if (/supabase\.co/.test(r.url())) page.sent.push(r.url()); });
}
const go = (page, n) => page.evaluate(n => ATHAR_DM_PANEL.go(n, {fresh: true}), n);
const st = page => page.evaluate(() => ({k: ATHAR_DM_PANEL.stage, done: ATHAR_DM_PANEL.done, moving: ATHAR_DM_PANEL.moving}));
const level = page => page.evaluate(() => ATHAR_DM_PANEL.level());
const still = page => page.waitForFunction(() => !ATHAR_DM_PANEL.playing && !ATHAR_DM_PANEL.moving, null, {timeout: 25000});
const where = page => page.evaluate(() => [ATHAR_DM_PANEL.stage, ATHAR_DM_PANEL.step, ATHAR_DM_PANEL.beat, ATHAR_DM_PANEL.level()].join('/'));
const press1 = async page => { await page.click('#dm-next'); await still(page); };
const rest = async (page, k) => { for (let i = 0; i < 8; i++) { await still(page); const s = await st(page); expect(s.k).toBe(k); if (s.done) return; await page.evaluate(() => ATHAR_DM_PANEL.next()); } throw new Error('the stage has no end'); };   // to the last step of a stage
const session = page => page.evaluate(() => { const s = ATHAR_DM_ENGINE.cur(); return s && {status: s.status, reunion: s.reunion}; });
const real = page => page.evaluate(() => { const f = document.createElement('iframe'); f.src = 'about:blank'; document.body.append(f); const s = f.contentWindow.localStorage, o = {}; for (let i = 0; i < s.length; i++) o[s.key(i)] = s.getItem(s.key(i)); f.remove(); return o; });

test('normal Athar: untouched browser functions, one demo button and no other way in', async ({page}) => {
  await normal(page);
  expect(await page.evaluate(() => [ATHAR_DM.on, ATHAR_DEMO.on, !!window.ATHAR_DM_ENGINE, !!window.ATHAR_DM_PANEL, document.querySelectorAll('.dm,.dm-shield').length, document.documentElement.className.includes('is-dm'),
    /native code/.test(Function.prototype.toString.call(window.fetch)), /native code/.test(Function.prototype.toString.call(IDBFactory.prototype.open))])).toEqual([false, false, false, false, 0, false, true, true]);
  expect(await page.locator('.dm-fab').count()).toBe(1);
  await expect(page.locator('#si-demo, .dm-open, [data-dm-open], .dm-l')).toHaveCount(0);
  await page.click('#si-next'); await expect(page.locator('#si-name')).toBeVisible();              // the game itself starts as before
});

test('the floating button: right edge, never over words, controls or the bottom bar; it can be moved, hidden and brought back', async ({page}, info) => {
  await normal(page); await page.click('#si-skip'); await page.waitForTimeout(900);
  const look = () => page.evaluate(() => {
    const b = document.querySelector('.dm-fab'), tuck = b.classList.contains('tuck'), r = (tuck ? b.querySelector('.dm-fab-h') : b).getBoundingClientRect(), hits = [];
    if (!tuck) for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = r.left + 1 + (r.width - 2) * i / 8, y = r.top + 1 + (r.height - 2) * j / 8, e = document.elementsFromPoint(x, y).find(n => !b.contains(n));
      if (e && e.closest('button,a,input,textarea,[role=button]')) hits.push(e.tagName); }
    const n = document.querySelector('.nav').getBoundingClientRect(); return {tuck, hits, right: innerWidth - r.right <= 9, nav: r.bottom <= n.top, w: r.width, over: document.documentElement.scrollWidth - innerWidth}; });
  for (const v of ['walk', 'atlas', 'feed', 'me', 'msgs']) { await page.evaluate(v => show(v), v); await page.waitForTimeout(900); const r = await look(); expect([v, r.hits, r.right, r.nav, r.over <= 0]).toEqual([v, [], true, true, true]); expect(r.w).toBeGreaterThanOrEqual(r.tuck ? 14 : 56); }
  only390(info);
  await page.evaluate(() => show('walk')); await page.waitForTimeout(900);
  const box = () => page.locator('.dm-fab').boundingBox(), tuck = () => page.evaluate(() => document.querySelector('.dm-fab').classList.contains('tuck'));
  const drag = async (dx, dy) => { const b = await box(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, {steps: 6}); await page.mouse.up(); await page.waitForTimeout(700); };
  await page.click('.dm-fab', {trial: true}); const y0 = (await box()).y; await drag(0, 120); expect((await box()).y).toBeGreaterThan(y0 + 60); expect(await page.evaluate(() => ATHAR_DM.on)).toBe(false);   // a drag is not a tap
  if (await tuck()) await page.click('.dm-fab');
  await drag(60, 0); expect(await tuck()).toBe(true);                                               // pushed into the edge
  await page.reload(); await page.waitForTimeout(900); expect(await tuck()).toBe(true);               // and it stays there
  await drag(-40, 0); expect(await tuck()).toBe(false); await drag(60, 0); await page.click('.dm-fab'); expect(await tuck()).toBe(false);   // pulled, or tapped
  await page.focus('.dm-fab'); await page.keyboard.press('ArrowRight'); expect(await tuck()).toBe(true); await page.keyboard.press('ArrowLeft'); expect(await tuck()).toBe(false);
  await page.evaluate(() => { show('feed'); openCamera({mode: 'story'}); }); await expect(page.locator('.dm-fab')).toBeHidden();   // the camera has the whole screen
});

test('the presenter has the control: nothing moves without Next, each press is one motion, and the real screens are used', async ({page}, info) => {
  only390(info); await start(page); await still(page);
  const warn = []; page.on('console', m => { if (/Demo Mode/.test(m.text())) warn.push(m.text()); });
  expect(await page.evaluate(() => [...document.querySelectorAll('.dm button')].filter(b => b.getClientRects().length).map(b => b.id))).toEqual(['dm-exit', 'dm-lang', 'dm-back', 'dm-next']);
  await expect(page.locator('#dm-back')).toBeDisabled();
  const seen = [await where(page)], see = {
    '0/2': async () => { await expect(page.locator('.dm-who .t2')).toHaveClass(/on/); await expect(page.locator('.dm-c .on')).toContainText('Rashid and Obaid'); await expect(page.locator('.cs-p.cleared')).toHaveCount(2);
      expect(await page.evaluate(async () => (await NASIB.storyMe()).items.filter(i => i.key.startsWith('ev.')).map(i => i.data.suspect).sort().join())).toBe('1,3'); },   // what the sentence says is what player 2 holds
    '1/4': async () => expect((await session(page)).status).toBe('solved'),
    '2/2': async () => expect(page.locator('#v-atlas')).toHaveClass(/on/),
    '3/0': async () => { await expect(page.locator('.dm-who')).toContainText('The shop’s phone'); await expect(page.frameLocator('.dm-ph iframe').locator('.dm-host')).toContainText('can only come from the shop’s own phone'); },
    '3/1': async () => { await expect(page.locator('.dm-scan')).toContainText('Simulated scan'); expect((await session(page)).status).toBe('solved'); },
    '3/3': async () => { expect(await session(page)).toEqual({status: 'reunited', reunion: 'together'}); await expect(page.locator('#sheet-in .st-top')).toContainText('Your ending is here'); await expect(page.locator('#sheet-in')).toContainText('its benefit to local businesses'); await expect(page.locator('#sheet-in')).not.toContainText(/AED|\(Demo\)|Hear the owner/); },
    '4/1': async () => expect(page.locator('#sheet-in .st-latest')).toContainText('Your half was found'),
    '4/3': async () => { expect(await page.evaluate(() => ATHAR_DM_ENGINE.state.traces.length)).toBe(1); await expect(page.locator('#v-feed')).toHaveClass(/on/); },   // the story was really posted, inside the demo
    '5/0': async () => expect(page.locator('#sheet-in')).toContainText('CONFIRMED LOCAL BUSINESS PARTNER'),
    '5/1': async () => { await expect(page.frameLocator('.dm-ph iframe').locator('.bz-wk')).toBeVisible(); await expect(page.locator('.dm-c .on')).toContainText('Sample numbers'); }};
  let longest = 0;
  for (let n = 0; n < 40; n++) {
    const t = Date.now(); await press1(page); longest = Math.max(longest, Date.now() - t); const w = await where(page); seen.push(w); const [k, s] = w.split('/'); if (see[k + '/' + s]) await see[k + '/' + s]();
    if (['0', '2'].includes(s)) { await page.waitForTimeout(700); expect(await where(page)).toBe(w); }   // it waits
    if (k === '6') break;
  }
  expect(seen.length).toBe(await page.evaluate(() => ATHAR_DM_PANEL.STAGES.reduce((a, s) => a + s.steps, 1))); expect(new Set(seen).size).toBe(seen.length); expect(longest).toBeLessThan(6000);
  await page.waitForTimeout(3000); expect(await where(page)).toBe(seen.at(-1));
  await expect(page.locator('.dm-end')).toContainText('Nobody has the full story.'); await expect(page.locator('.dm-end')).toContainText('ما أحد عنده القصة كاملة.');
  expect(warn).toEqual([]); expect(page.sent).toEqual([]);
  await page.click('#dm-again'); await still(page); expect(await where(page)).toBe(seen[0]); await expect(page.locator('.dm-end')).toHaveCount(0);
});

test('Back goes one step back, with the case exactly as it was, all the way to the start', async ({page}, info) => {
  only390(info); await start(page); await still(page); const seen = [await where(page)];
  while (!seen.at(-1).startsWith('6')) { await page.evaluate(() => ATHAR_DM_PANEL.next()); await still(page); seen.push(await where(page)); }
  for (const w of seen.slice(0, -1).reverse()) { await page.click('#dm-back'); await still(page); expect(await where(page)).toBe(w); }
  await expect(page.locator('#dm-back')).toBeDisabled();
});

test('a double press never skips a step, a press during a motion only finishes it, and keys and clickers work', async ({page}, info) => {
  only390(info); await start(page); await still(page); const s = () => page.evaluate(() => [ATHAR_DM_PANEL.stage, ATHAR_DM_PANEL.step].join('/'));
  await page.dblclick('#dm-next'); await still(page); expect(await s()).toBe('0/1');
  await page.click('#dm-next'); await page.waitForTimeout(400); await page.click('#dm-next'); await still(page); expect(await s()).toBe('0/2');
  await page.keyboard.press('PageDown'); await still(page); expect(await s()).toBe('1/0'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500); await page.keyboard.press('ArrowRight'); await still(page); expect(await s()).toBe('1/1'); await expect(page.locator('.cs-reveal')).toBeVisible();   // the halves are joined although the motion was cut short
  await page.keyboard.press('PageUp'); await still(page); expect(await s()).toBe('1/0'); await page.keyboard.press('ArrowLeft'); await still(page); expect(await s()).toBe('0/2');
  await page.keyboard.press('6'); await still(page); expect(await s()).toBe('5/0'); await page.keyboard.press('2'); await still(page); expect([await s(), await level(page)]).toEqual(['1/0', 3]);
  await page.evaluate(() => { for (let i = 0; i < 40; i++) document.getElementById(['dm-next', 'dm-next', 'dm-back'][i % 3]).click(); }); await still(page); await rest(page, (await st(page)).k);
});

test('a highlight stands on its target, also after the app scrolls or redraws', async ({page}, info) => {
  only390(info); await start(page); await still(page);
  const off = () => page.evaluate(() => { const m = document.querySelector('.dm-ring:not([hidden])'), r = m && m.getBoundingClientRect(); return !m ? null : [...document.querySelectorAll('.cs-p.cleared,.cs-p.last,.st-top h3,[data-st-scan],[data-c="bury"],.st-latest,[data-sr="me"],.biz-st.v')].some(e => { const q = e.getBoundingClientRect(); return Math.abs(q.top - 5 - r.top) < 3 && Math.abs(q.bottom + 5 - r.bottom) < 3; }); });
  for (const [k, n] of [[0, 1], [1, 1], [2, 0], [2, 1], [4, 0], [4, 1], [4, 3], [5, 0]]) { await page.evaluate(([k, n]) => ATHAR_DM_PANEL.go(k, {fresh: true, step: n}), [k, n]); await still(page); await page.waitForTimeout(700); if (k === 4 && n === 1) { await page.evaluate(() => storyRefresh()); await page.waitForTimeout(1500); await page.evaluate(() => storyRefresh()); await page.waitForTimeout(600); } expect([k, n, await off()]).toEqual([k, n, true]); }
  await page.evaluate(() => { document.querySelector('#sheet-in').scrollTop += 25; }); await page.waitForTimeout(150); expect(await off()).toBe(true);
});

test('between steps a stray touch does nothing; at the end of a stage the app is live, and its scan button leads to the Seal', async ({page}, info) => {
  only390(info); await start(page); await go(page, 2); await still(page); const w = await where(page);
  await page.mouse.click(200, 500); expect(await where(page)).toBe(w); expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dm-shield')).display)).toBe('block');
  await rest(page, 2); expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dm-shield')).display)).toBe('none');
  await page.evaluate(() => storyOpen()); await page.click('[data-st-scan]'); await page.waitForFunction(() => ATHAR_DM_PANEL.stage === 3);
});

test('language: the demo follows the app, and changing it keeps the step', async ({page}, info) => {
  only390(info); await start(page, 'ar'); await expect(page.locator('.dm')).toHaveAttribute('dir', 'rtl'); await expect(page.locator('.dm-n')).toContainText('١ من ٦');
  await go(page, 3); await press1(page); await page.click('#dm-lang'); await still(page); expect(await where(page)).toBe('3/1/1/6');   // the same step
  await expect(page.locator('.dm-hl .on')).toHaveText('Visit. Scan. Unlock.'); await expect(page.locator('.dm-n')).toContainText('4 of 6'); await expect(page.frameLocator('.dm-ph iframe').locator('.dm-host')).toContainText('SAMPLE CODE');
  await page.click('#dm-lang'); await expect(page.locator('.dm-hl .on')).toHaveText('زُر. امسح. افتح النهاية.');
  expect(await page.evaluate(() => [...document.querySelectorAll('.dm-stack span')].filter(e => /[A-Za-z]/.test(e.textContent)).length)).toBe(0);     // nothing left untranslated
});

test('a refresh returns to the same step; the old links open the one demonstration', async ({page}, info) => {
  only390(info); await start(page); await go(page, 3); await press1(page); await page.reload(); await ready(page); await still(page); expect(await where(page)).toBe('3/1/1/6');
  for (const q of ['guided', 'free&lang=ar']) { await page.evaluate(() => sessionStorage.clear()); const p = await page.context().newPage(); await p.goto('/index.html?demomode=' + q); await ready(p); expect(await p.evaluate(() => [ATHAR_DM.kind, document.documentElement.lang])).toEqual(['guided', /ar/.test(q) ? 'ar' : 'en']); await p.close(); }
});

test('Seals: a true demo Seal passes the real check; expired, forged, reused and other codes do not; normal Athar refuses it', async ({page, context}, info) => {
  only390(info); await start(page); await go(page, 2);
  const r = await page.evaluate(async () => { const good = await ATHAR_DEMO_STATE.sealCode(), old = await ATHAR_DM_ENGINE.oldCode();
    const bad = good.slice(0, -6) + (good.slice(-6) === 'AAAAAA' ? 'BBBBBB' : 'AAAAAA'), other = good.replace('demo-farm-liwa', 'some-real-place'), e = async c => { const x = await NASIB.seal(c); return x.ok || x.error; };
    return {good, res: [await e(old), await e(bad), await e(other), await e('hello'), await e(good), await e(good)]}; });
  expect(r.res).toEqual(['expired', 'signature', 'demo', 'format', true, 'used']);
  const p2 = await context.newPage(); await p2.route(/supabase\.co/, x => x.abort()); await p2.goto('/index.html?nosplash');     // another tab: normal Athar, same browser
  expect(await p2.evaluate(() => ATHAR_DM.on)).toBe(false);
  const n = await p2.evaluate(c => ATHAR.checkIn(c), r.good); expect(n.ok).toBe(false); expect(await p2.evaluate(() => ATHAR.balance())).toBe(0);
  await p2.evaluate(() => openScan()); await expect(p2.locator('#sc')).toBeAttached();                // and its scanner is the real one
});

test('isolation: nothing real is read, changed or sent, and Exit works from every stage', async ({page}, info) => {
  only390(info); await start(page); const before = await real(page); expect(before['athar.bio']).toBe('my real bio');
  expect(await page.evaluate(() => [localStorage.getItem('athar.bio'), Object.keys(localStorage).includes('athar.bio'), localStorage['athar.bio']])).toEqual([null, false, undefined]);
  await go(page, 4); await page.evaluate(async () => { localStorage.setItem('athar.bio', 'demo'); await fetch('https://ylryisqrisnhrrqyznyw.supabase.co/rest/v1/feedback', {method: 'POST', body: '{}'});
    try { new WebSocket('wss://ylryisqrisnhrrqyznyw.supabase.co/x'); } catch {} navigator.sendBeacon('https://ylryisqrisnhrrqyznyw.supabase.co/x', '1'); });
  expect(await page.evaluate(() => ATHAR_DM.blocked.length)).toBe(3); expect(page.sent).toEqual([]); expect(await real(page)).toEqual(before);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await ready(page);             // storage was cleared inside the demo: it still starts
  await page.route(/supabase\.co/, x => x.abort());
  for (let k = 0; k <= 6; k++) {
    await go(page, k); await page.click(k === 6 ? '#dm-next' : '#dm-exit'); await page.waitForFunction(() => window.ATHAR_DM && !ATHAR_DM.on && window.ATHAR_MODE);
    expect(await page.evaluate(() => [localStorage.getItem('athar.bio'), localStorage.getItem('athar.name.test'), Object.keys(sessionStorage).filter(k => /dm|demoMode/.test(k)).length, document.querySelectorAll('.dm').length])).toEqual(['my real bio', 'keep me', 0, 0]);
    expect(await page.evaluate(async () => (await indexedDB.databases()).filter(d => /demo-mode/.test(d.name)).length)).toBe(0);
    if (k < 6) { await page.goto('/index.html?demomode=1'); await ready(page); }
  }
});

test('works without a connection once Athar is on the phone, refresh included', async ({page, context}, info) => {
  only390(info); await normal(page); await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; }); await page.waitForTimeout(1500);
  await page.goto('/index.html?demomode=1'); await ready(page); await context.setOffline(true);
  await page.reload(); await ready(page); await go(page, 3); await rest(page, 3); expect((await session(page)).status).toBe('reunited');
  await go(page, 5); await rest(page, 5); await expect(page.frameLocator('.dm-ph iframe').locator('.bz-wk')).toBeVisible(); await context.setOffline(false);
});

for (const lang of ['en', 'ar']) test(`layout ${lang}: words and controls never cover the app, nothing is cut off, targets are large enough`, async ({page}) => {
  await start(page, lang);
  const check = () => page.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), a = r('.device'), h = r('.dm-h'), f = r('.dm-f'), wide = innerWidth >= 900, vis = [...document.querySelectorAll('.dm button')].filter(b => b.getClientRects().length);
    return {over: document.documentElement.scrollWidth - innerWidth, clear: wide ? (a.left >= h.right - 1 || a.right <= h.left + 1) : h.bottom <= a.top + 1 && a.bottom <= f.top + 1, small: vis.filter(b => b.offsetHeight < 44 || b.offsetWidth < 44).map(b => b.id),
      cut: [...vis, ...document.querySelectorAll('.dm-stack .on, .dm-who span, .dm-n b, .dm-sim')].filter(e => e.scrollWidth > e.clientWidth + 2 && e.clientWidth).map(e => e.textContent), inside: a.top >= 0 && a.bottom <= innerHeight + 1, app: Math.round(a.height), size: parseFloat(getComputedStyle(document.querySelector('.dm-c')).fontSize)}; });
  const good = c => { expect(c.over).toBeLessThanOrEqual(0); expect([c.clear, c.inside, c.small, c.cut]).toEqual([true, true, [], []]); expect(c.app).toBeGreaterThan(300); expect(c.size).toBeGreaterThanOrEqual(14); };
  for (let k = 0; k < 6; k++) { await go(page, k); good(await check()); }
  for (const s of [{width: 768, height: 1024}, {width: 1280, height: 720}, {width: 1920, height: 1080}]) { await page.setViewportSize(s); await page.waitForTimeout(300); for (const k of [0, 3, 5]) { await go(page, k); good(await check()); } }
});
