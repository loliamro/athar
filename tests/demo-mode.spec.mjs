// Demo Mode (app/demo-mode): one device plays both sides of the mystery, on the app's real screens, in a session that
// cannot touch the person's own Athar or the real database. docs/DEMO-MODE.md describes it.
import {test, expect} from '@playwright/test';

const only390 = info => test.skip(info.project.name !== 'phone-390', 'behaviour, not layout: one size is enough');
test.setTimeout(150_000);
test.use({actionTimeout: 15000});

async function start(page, kind = 'free', lang = 'en') {
  await page.goto('/index.html?nosplash');
  await page.evaluate(l => { localStorage.setItem('athar.lang', l); localStorage.setItem('athar.bio', 'my real bio'); localStorage.setItem('athar.name.test', 'keep me'); }, lang);
  await page.reload();
  await page.click('.dm-open');
  page.sent = []; await page.click(kind === 'free' ? '#dm-free' : '#dm-guided');
  await page.waitForFunction(() => window.ATHAR_DM_PANEL && ATHAR_DM_PANEL.ready);
  page.on('request', r => { if (/supabase\.co/.test(r.url())) page.sent.push(r.url()); });
}
const go = (page, n) => page.evaluate(n => ATHAR_DM_PANEL.go(n), n);
const level = page => page.evaluate(() => ATHAR_DM_PANEL.level());
const session = page => page.evaluate(() => { const s = ATHAR_DM_ENGINE.cur(); return s && {status: s.status, reunion: s.reunion}; });
const manual = page => page.evaluate(() => { ATHAR_DM_ENGINE.auto = false; });
const real = page => page.evaluate(() => { const f = document.createElement('iframe'); f.src = 'about:blank'; document.body.append(f); const s = f.contentWindow.localStorage, o = {}; for (let i = 0; i < s.length; i++) o[s.key(i)] = s.getItem(s.key(i)); f.remove(); return o; });

test('normal Athar is unchanged, and the way in opens, closes and speaks both languages', async ({page}, info) => {
  await page.goto('/index.html?nosplash');
  expect(await page.evaluate(() => [ATHAR_DM.on, ATHAR_DEMO.on, !!window.ATHAR_DM_ENGINE, !!window.ATHAR_DM_PANEL, document.querySelectorAll('.dm-p,.dm-tag').length, document.documentElement.className.includes('is-dm'),
    /native code/.test(Function.prototype.toString.call(window.fetch)), /native code/.test(Function.prototype.toString.call(IDBFactory.prototype.open))])).toEqual([false, false, false, false, 0, false, true, true]);
  await expect(page.locator('#si-demo')).toBeVisible();                                     // the earlier interactive demo is still there
  const b = page.locator('.dm-open'); await expect(b).toContainText('Demo Mode'); await expect(b).toContainText('الوضع التجريبي');
  const box = await b.boundingBox(); expect(box.height).toBeGreaterThanOrEqual(44);
  await b.click(); await expect(page.locator('.dm-l')).toBeVisible(); await expect(page.locator('#dm-guided')).toBeFocused();
  await page.click('#dm-l-lang'); await expect(page.locator('#dm-free')).toContainText('محاكاة حرّة');
  expect(await page.evaluate(() => { const e = document.querySelector('.dm-l'); return e.scrollWidth - e.clientWidth; })).toBeLessThanOrEqual(0);
  await page.keyboard.press('Escape'); await expect(page.locator('.dm-l')).toHaveCount(0);
  expect(await page.evaluate(() => ATHAR_DM.on)).toBe(false);
});

test('the whole mystery by hand with a manual partner: join, share, halves, scene, accusation, Seal, ending, burial', async ({page}, info) => {
  only390(info); await start(page); await manual(page);
  page.on('dialog', d => d.accept());
  await page.click('#si-next'); await page.fill('#si-name', 'Mariam'); await page.click('#si-next'); await page.click('[data-si-go="look"]');
  await page.click('#v-walk [data-obj-go="link"]'); await page.waitForTimeout(2200);
  expect(await session(page)).toBeNull();                                                    // Manual: nobody moves until asked
  await page.click('#dm-step'); await expect.poll(() => level(page)).toBe(2);
  await page.click('#v-walk [data-obj-go="open"]'); await page.click('[data-show-all]'); await page.waitForTimeout(2000);
  expect(await page.evaluate(() => ATHAR_DM_ENGINE.shared())).toBe(false);
  await page.click('#dm-step'); await expect(page.locator('.cj-slide')).toBeVisible();
  await page.click('[data-cs-joinbtn]'); await expect(page.locator('.cs-reveal')).toBeVisible();
  const who = +(await page.locator('[data-cs-scene]').getAttribute('data-who'));
  expect(who).toBe(await page.evaluate(() => ATHAR_DM_ENGINE.state.secrets.culprit));         // the evidence alone leads to the dealt culprit
  await page.click('[data-cs-scene]'); await page.waitForFunction(() => document.querySelector('#wc-c').width > 310);
  const cv = await page.locator('#wc-c').boundingBox();
  await page.locator('#wc-c').click({position: {x: cv.width * [.22, .7, .45, .78, .3][who - 1], y: cv.height * [.74, .66, .8, .72, .62][who - 1]}});
  await page.click('.wc .btn.clay'); await page.locator('.cs-main[data-accuse]').click();
  await expect.poll(async () => (await session(page)).status).toBe('solved');
  // the player scans alone first: the ending waits for the partner, as on the server
  await page.click('[data-st-scan]'); await page.click('.dm-simscan');
  await expect(page.locator('#sheet-in .burst')).toBeVisible({timeout: 15000});
  expect((await session(page)).status).toBe('solved');
  await page.click('#dm-step'); await expect.poll(async () => await session(page)).toEqual({status: 'reunited', reunion: 'together'});
  await page.evaluate(() => { closeSheet(); storyOpen(); });
  await page.click('[data-st-choose][data-c="bury"]'); await expect.poll(() => level(page)).toBe(8);
  await page.click('#dm-step'); await page.click('#dm-step');                                  // Salem keeps his half; a later visitor finds yours
  await expect.poll(() => page.evaluate(() => ATHAR_DM_ENGINE.state.items.some(i => i.key === 'was_found'))).toBe(true);
  expect(page.sent).toEqual([]);
});

test('guided presentation plays every stage by itself, can be paused, and finishes', async ({page}, info) => {
  only390(info); await start(page, 'guided');
  await expect(page.locator('.dm-tag')).toContainText('Demo Mode — Simulated Session');
  await page.waitForFunction(() => ATHAR_DM_PANEL.stage === 1, null, {timeout: 25000});
  await page.click('#dm-play'); const at = await page.evaluate(() => ATHAR_DM_PANEL.stage); await page.waitForTimeout(2500);
  expect(await page.evaluate(() => [ATHAR_DM_PANEL.stage, ATHAR_DM_PANEL.playing])).toEqual([at, false]);
  const t0 = Date.now(), warn = []; page.on('console', m => { if (/Demo Mode, stage/.test(m.text())) warn.push(m.text()); });
  await page.click('#dm-play');
  await page.waitForFunction(() => ATHAR_DM_PANEL.stage === 10 && !ATHAR_DM_PANEL.playing, null, {timeout: 110000});
  expect(warn).toEqual([]);                                                                   // no stage had to be rescued
  expect(Date.now() - t0).toBeLessThan(100000);
  expect(await session(page)).toEqual({status: 'closed', reunion: 'together'});
  await expect(page.frameLocator('.dm-ph iframe').locator('.dm-host')).toContainText('not a real business');
  expect(page.sent).toEqual([]);
});

test('each phone shows only what that player may see, and switching loses nothing', async ({page}, info) => {
  only390(info); await start(page); await manual(page); await go(page, 2);
  const ev = () => page.evaluate(async () => (await NASIB.storyMe()).items.filter(i => i.key.startsWith('ev.')).map(i => i.data.suspect).sort().join());
  const a = await ev();
  await page.click('#dm-p2'); await expect(page.locator('.dm-tag')).toContainText('Player 2'); await expect(page.locator('.cs-line')).toBeVisible();
  const b = await ev(); expect(a).toBe('2,4'); expect(b).toBe('1,3');
  await page.click('[data-show-all]');                                                       // Player 2 acts through the real screen
  await page.click('#dm-p1'); await expect.poll(ev).toBe('1,2,3,4'); expect(await level(page)).toBe(2);
});

test('stages: every checkpoint restores its own state; previous, restart and very fast presses are safe', async ({page}, info) => {
  only390(info); await start(page);
  const want = await page.evaluate(() => ATHAR_DM_PANEL.STAGES.map(s => s.level));
  for (const n of [10, 3, 7, 0, 6, 2, 9, 5, 1, 4, 8]) { await go(page, n); expect([n, await page.evaluate(() => ATHAR_DM_PANEL.stage), await level(page)]).toEqual([n, n, want[n]]); }
  await page.click('#dm-prev'); await expect.poll(() => page.evaluate(() => !ATHAR_DM_PANEL.moving && ATHAR_DM_PANEL.stage)).toBe(7);
  await page.evaluate(() => { for (let i = 0; i < 40; i++) document.getElementById(['dm-next', 'dm-prev', 'dm-next', 'dm-play'][i % 4])?.click(); });
  await page.evaluate(() => { ATHAR_DM_PANEL.pause(); return ATHAR_DM_PANEL.go(3); }); await page.waitForTimeout(2500);
  expect([await page.evaluate(() => ATHAR_DM_PANEL.stage), await level(page)]).toEqual([3, 3]);
  for (let i = 0; i < 3; i++) { await page.evaluate(() => ATHAR_DM_PANEL.go(0, {fresh: true})); expect(await page.evaluate(() => [ATHAR_DM_ENGINE.state.sessions.length, ATHAR_DM_ENGINE.state.visits.length, ATHAR.balance()])).toEqual([0, 0, 0]); await go(page, 10); expect(await level(page)).toBe(8); }
});

test('a refresh keeps the case, paused where it was', async ({page}, info) => {
  only390(info); await start(page); await go(page, 5); await page.reload();
  await page.waitForFunction(() => window.ATHAR_DM_PANEL && ATHAR_DM_PANEL.ready);
  expect([await page.evaluate(() => [ATHAR_DM_PANEL.stage, ATHAR_DM_PANEL.playing]), await level(page)]).toEqual([[5, false], 5]);
});

test('an automatic partner answers by itself; its timers end with a restart', async ({page}, info) => {
  only390(info); await start(page); await page.evaluate(() => { ATHAR_DM_ENGINE.delay = 500; }); await go(page, 1);
  await page.click('#v-walk [data-obj-go="link"]'); await expect.poll(() => level(page)).toBe(2);
  await go(page, 1); await page.click('#v-walk [data-obj-go="link"]'); await page.evaluate(() => ATHAR_DM_PANEL.go(0, {fresh: true})); await page.waitForTimeout(1500);
  expect(await level(page)).toBe(0);
});

test('Seals: a true demo Seal passes the real check; expired, forged, reused and other codes do not; normal Athar refuses it', async ({page, context}, info) => {
  only390(info); await start(page); await go(page, 6);
  const r = await page.evaluate(async () => { const good = await ATHAR_DEMO_STATE.sealCode(), old = await ATHAR_DM_ENGINE.oldCode();
    const bad = good.slice(0, -6) + (good.slice(-6) === 'AAAAAA' ? 'BBBBBB' : 'AAAAAA'), other = good.replace('demo-farm-liwa', 'some-real-place'), e = async c => { const x = await NASIB.seal(c); return x.ok || x.error; };
    return {good, res: [await e(old), await e(bad), await e(other), await e('hello'), await e(good), await e(good)]}; });
  expect(r.res).toEqual(['expired', 'signature', 'demo', 'format', true, 'used']);
  const p2 = await context.newPage(); await p2.route(/supabase\.co/, x => x.abort()); await p2.goto('/index.html?nosplash');     // another tab: normal Athar, same browser
  expect(await p2.evaluate(() => ATHAR_DM.on)).toBe(false);
  const n = await p2.evaluate(c => ATHAR.checkIn(c), r.good); expect(n.ok).toBe(false);
  expect(await p2.evaluate(() => ATHAR.balance())).toBe(0);
  await p2.evaluate(() => openScan()); await expect(p2.locator('#sc')).toBeAttached(); await expect(p2.locator('.dm-simscan')).toHaveCount(0);
});

test('isolation: nothing real is read, changed or sent, and leaving puts everything back', async ({page}, info) => {
  only390(info); await start(page); const before = await real(page); expect(before['athar.bio']).toBe('my real bio');
  expect(await page.evaluate(() => [localStorage.getItem('athar.bio'), Object.keys(localStorage).includes('athar.bio'), localStorage['athar.bio']])).toEqual([null, false, undefined]);
  await go(page, 10); await page.evaluate(async () => { localStorage.clear(); localStorage.setItem('athar.bio', 'demo'); await fetch('https://ylryisqrisnhrrqyznyw.supabase.co/rest/v1/feedback', {method: 'POST', body: '{}'});
    try { new WebSocket('wss://ylryisqrisnhrrqyznyw.supabase.co/x'); } catch {} navigator.sendBeacon('https://ylryisqrisnhrrqyznyw.supabase.co/x', '1'); });
  expect(await page.evaluate(() => ATHAR_DM.blocked.length)).toBe(3); expect(page.sent).toEqual([]); expect(await real(page)).toEqual(before);
  await page.reload(); await page.waitForFunction(() => window.ATHAR_DM_PANEL && ATHAR_DM_PANEL.ready);     // storage was cleared inside the demo: it still starts
  await page.evaluate(() => { const m = document.getElementById('dm-exit') ? null : document.getElementById('dm-more'); if (m) m.click(); });
  page.on('dialog', d => d.accept());
  await page.click('#dm-exit'); await page.waitForFunction(() => window.ATHAR_DM && !ATHAR_DM.on && window.ATHAR_MODE);
  expect(await page.evaluate(() => [localStorage.getItem('athar.bio'), localStorage.getItem('athar.name.test'), Object.keys(sessionStorage).filter(k => /dm|demoMode/.test(k)).length, document.querySelectorAll('.dm-p').length])).toEqual(['my real bio', 'keep me', 0, 0]);
  expect(await page.evaluate(async () => (await indexedDB.databases()).filter(d => /demo-mode/.test(d.name)).length)).toBe(0);
});

test('free simulation opens the feed, camera, stamps, clues, words, the partner shop, the portal and its weekly numbers', async ({page}, info) => {
  only390(info); await start(page); await go(page, 9); if (!(await page.locator('.dm-tray').count())) await page.click('#dm-more'); await page.click('#dm-t-explore');
  const open = async (id, sel) => { await page.click('#dm-x-' + id); await expect(page.locator(sel).first()).toBeVisible(); };
  await open('feed', '#v-feed.on'); await open('story', '.cm'); await open('post', '.cm'); await open('stamps', '#pp-stamps'); await open('clues', '#v-evidence.on'); await open('ai', '#dm-fit');
  await open('shop', '.biz-id'); await expect(page.locator('#sheet-in')).toContainText('PROPOSED');           // Al Khairat House keeps its honest status
  await page.click('#dm-x-seal'); const f = page.frameLocator('.dm-ph iframe'); await expect(f.locator('#seal-qr svg')).toBeVisible(); await expect(f.locator('.dm-host')).toContainText('sample numbers');
  await page.click('#dm-x-weeks'); await expect(f.locator('.bz-wk')).toBeVisible();
  await page.click('#dm-x-old'); await expect(page.locator('#sheet-in .res.bad')).toContainText('expired'); expect(page.sent).toEqual([]);
});

for (const lang of ['en', 'ar']) test(`layout ${lang}: the controls never cover the app, nothing overflows, targets are large enough`, async ({page}) => {
  await start(page, 'free', lang); await go(page, 2);
  const check = () => page.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), a = r('.device'), p = r('.dm-p'), t = r('.dm-tag'); const side = innerWidth >= 900;
    return {over: document.documentElement.scrollWidth - innerWidth, clear: side ? a.right <= p.left + 1 : a.bottom <= p.top + 1, tag: t.bottom <= a.top + 1, app: Math.round(a.height), small: [...document.querySelectorAll('.dm-p button')].filter(b => b.offsetHeight < 44).map(b => b.id), wide: [...document.querySelectorAll('.dm-p button')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.id), dir: document.querySelector('.dm-p').dir}; });
  const good = c => { expect(c.over).toBeLessThanOrEqual(0); expect([c.clear, c.tag, c.small, c.wide, c.dir]).toEqual([true, true, [], [], lang === 'ar' ? 'rtl' : 'ltr']); expect(c.app).toBeGreaterThan(180); };
  good(await check()); if (!(await page.locator('.dm-tray').count())) await page.click('#dm-more'); else await page.click('#dm-more').then(() => page.click('#dm-more'));
  for (const t of ['controls', 'stages', 'explore']) { await page.click('#dm-t-' + t); await page.waitForTimeout(100); good(await check()); }
  await page.setViewportSize({width: 1280, height: 720}); await page.waitForTimeout(600); good(await check());
  if (lang === 'ar') expect(await page.locator('.dm-tag').innerText()).toContain('الوضع التجريبي — جلسة محاكاة');
});
