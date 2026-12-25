// Community rewards (app/community-rewards.js): every 25 eligible likes = 10 Grains to the author. In normal Athar nothing is
// paid (there is no server to check likes yet); the full loop runs in Demo Mode only, opened by the key 7.
import {test, expect} from '@playwright/test';
const only390 = info => test.skip(info.project.name !== 'phone-390', 'behaviour, not layout: one size is enough');
test.setTimeout(120_000);
const normal = async (page, lang = 'en') => { await page.goto('/index.html?nosplash&lang=' + lang); await page.click('#si-skip').catch(() => {}); await page.waitForFunction(() => window.ATHAR_CR && window.ATHAR_MODE); };
const demo = async (page, lang = 'en') => { await page.goto('/index.html?demomode=1&lang=' + lang); await page.waitForFunction(() => window.ATHAR_DM_PANEL && ATHAR_DM_PANEL.ready); await still(page); };
const still = page => page.waitForFunction(() => !ATHAR_DM_PANEL.playing && !ATHAR_DM_PANEL.moving, null, {timeout: 25000});
const key = async (page, k) => { await page.waitForTimeout(320); await page.keyboard.press(k); await page.waitForTimeout(60); await still(page); };
const at = page => page.evaluate(() => [ATHAR_DM_PANEL.stage, ATHAR_DM_PANEL.step, ATHAR_DM_PANEL.extra ? 'extra' : '', ATHAR.balance()].join('/'));
// a book in memory, with the payments it makes
const inBook = (page, f, opt = {}) => page.evaluate(([src, opt]) => {
  const paid = []; let store = {}; let today = 'd1';
  const b = ATHAR_CR.book({load: () => JSON.parse(JSON.stringify(store)), save: s => { store = JSON.parse(JSON.stringify(s)); }, pay: e => { if (!paid.some(x => x.key === e.key)) paid.push(e); }}, {day: () => today, ...opt});
  const many = (id, a, z) => { let r; for (let i = a; i <= z; i++) r = b.like(id, 'u' + i); return r; };
  return (0, eval)('(' + src + ')')({b, many, paid, sum: () => paid.reduce((s, e) => s + e.pts, 0), next: () => { today = 'd2'; }});
}, [f.toString(), opt]);

test('the rule: 24 likes 0, 25 likes 10, 50 likes 20, and progress to the next', async ({page}, info) => { only390(info); await normal(page);
  expect(await page.evaluate(() => [0, 1, 24, 25, 26, 49, 50, 75, 250, -3].map(n => ATHAR_CR.grainsFor(n)))).toEqual([0, 0, 0, 10, 10, 10, 20, 30, 100, 0]);
  expect(await page.evaluate(() => ATHAR_CR.progress(20))).toEqual({likes: 20, into: 20, of: 25, left: 5, earned: 0});
  expect(await page.evaluate(() => ATHAR_CR.grainsFor(30, {likes: 10, grains: 5}))).toBe(15);            // both numbers can be configured
});
test('likes: paid at each milestone, once, to the author', async ({page}, info) => { only390(info); await normal(page);
  expect(await inBook(page, ({b, many, paid, sum}) => { b.add('p', 'maryam'); many('p', 1, 24); const a = sum(); many('p', 25, 25); const c = sum(); many('p', 26, 50); return [a, c, sum(), paid.map(e => e.author + e.milestone), b.post('p').earned, b.totals('maryam').earned]; }))
    .toEqual([0, 10, 20, ['maryam1', 'maryam2'], 20, 20]);
});
test('abuse: no duplicate, own, example-account or like-unlike-like Grains', async ({page}, info) => { only390(info); await normal(page);
  expect(await inBook(page, ({b, many, sum}) => { b.add('p', 'maryam'); many('p', 1, 24); const dup = b.like('p', 'u1'), own = b.like('p', 'maryam'), ex = b.like('p', 'noura', {sample: true}), none = b.like('p', ''); return [dup.why, own.why, ex.why, none.why, b.post('p').likes, sum()]; }))
    .toEqual(['already-liked', 'own-post', 'example-account', 'no-account', 24, 0]);
  expect(await inBook(page, ({b, many, sum}) => { b.add('p', 'maryam'); many('p', 1, 25); for (let i = 0; i < 5; i++) { b.unlike('p', 'u25'); b.like('p', 'u25'); } return [b.post('p').likes, sum()]; })).toEqual([25, 10]);
  expect(await inBook(page, ({b, many, sum}) => { b.add('ex', 'noura', {sample: true}); many('ex', 1, 60); b.add('gone', 'maryam'); many('gone', 1, 24); b.remove('gone'); many('gone', 25, 60); return [sum(), b.like('gone', 'x').why, b.like('nothing', 'x').why]; })).toEqual([0, 'no-post', 'no-post']);
});
test('a daily limit holds a milestone, and pays it on a later day', async ({page}, info) => { only390(info); await normal(page);
  expect(await inBook(page, ({b, many, sum, next}) => { b.add('p', 'maryam'); many('p', 1, 75); const a = sum(); next(); many('p', 76, 76); return [a, sum()]; }, {cfg: {likes: 25, grains: 10, perDay: 20}})).toEqual([20, 30]);
});
test('normal Athar: the card is honest, nothing can be paid, likes and posts change no balance', async ({page}, info) => { only390(info); await normal(page);
  await page.locator('.view.on .modebar [data-mode="com"]').click();
  const card = page.locator('#cr-card'); await expect(card).toHaveCount(1);
  await expect(card).toContainText('Share your Athar. Earn rewards.'); await expect(card).toContainText('Every 25 likes earns you 10 Grains. Redeem them at participating local businesses.');
  await expect(card).toContainText('Starts with the pilot'); await expect(card).toContainText('Likes are not counted yet'); await expect(page.locator('[data-cr=see]')).toHaveCount(0);
  expect(await page.evaluate(() => [ATHAR_CR.demo, localStorage.getItem('athar.community')])).toEqual([null, null]);
  await page.evaluate(() => { for (const t of TRACES.slice(0, 30)) { const s = store('tlikes'); s[t.id] = 1; save('tlikes', s); } renderFeed(); });
  await page.evaluate(async () => { openPost(); document.querySelector('#po-text').value = 'A test post'; await savePost(); });
  await expect(page.locator('.mypost')).toHaveCount(1); await expect(page.locator('.cr-line')).toHaveCount(0); await expect(card).toHaveCount(1);
  expect(await page.evaluate(() => [ATHAR.balance(), ATHAR.ledger().length])).toEqual([0, 0]);
  await page.click('[data-cr=rewards]'); await expect(page.locator('.pouch h3')).toHaveText('Rewards'); await expect(page.locator('.cr-li')).toContainText('starts with the pilot');
  await expect(page.locator('.nav button')).toHaveCount(4);
});
test('normal Athar in Arabic: the card reads right to left with no English left in it', async ({page}) => { await normal(page, 'ar');
  await page.locator('.view.on .modebar [data-mode="com"]').click(); const card = page.locator('#cr-card'); await expect(card).toContainText('شارك أثرك، واكسب مكافآت.');
  expect(await card.innerText()).not.toMatch(/[A-Za-z]/); expect(await card.evaluate(e => getComputedStyle(e).direction)).toBe('rtl');
  expect(await card.evaluate(e => [...e.querySelectorAll('*')].every(x => x.scrollWidth <= x.clientWidth + 1 || !x.clientWidth))).toBe(true);
});
test('after an ending: an optional invitation that opens the existing post camera, with no clue in it', async ({page}, info) => { only390(info); await demo(page); await key(page, '4'); for (let i = 0; i < 4; i++) await key(page, 'ArrowRight');   // after a scan at the shop
  const c = page.locator('#sheet-in .cr-cta'); await expect(c).toContainText('Share your discovery with the community and earn Grains.'); await expect(c).toContainText('Share Your Athar');
  await expect(page.locator('[data-st-choose][data-c="keep"]')).toBeVisible();                              // the ending itself is as before
  await page.evaluate(() => document.querySelector('.cr-cta [data-cr=share]').click()); await expect(page.locator('.cm')).toHaveCount(1);
  expect(await page.evaluate(() => [ATHAR_CAM.state.place, ATHAR_CAM.state.mode, document.querySelector('#cm-cap').value])).toEqual(['khairat', 'post', '']);
});
for (const lang of ['en', 'ar']) test(`demo ${lang}: 7 shows 24 likes, the 25th, +10 Grains and an example reward; then stage 6`, async ({page}) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await demo(page, lang); const next = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
  const inApp = sel => page.locator(sel).evaluate(e => { const r = e.getBoundingClientRect(), n = document.querySelector('.nav').getBoundingClientRect(), d = document.querySelector('.device').getBoundingClientRect(); return r.top >= d.top && r.bottom <= n.top + 1 && r.left >= d.left - 1 && r.right <= d.right + 1; });
  await key(page, '7'); expect(await at(page)).toBe('4/0/extra/90'); await expect(page.locator('.cr-likes b')).toHaveText(lang === 'ar' ? '٢٤ إعجابًا' : '24 likes'); expect(await inApp('.cr-line')).toBe(true);
  await expect(page.locator('.dm-c .on')).toContainText(lang === 'ar' ? 'محاكاة' : 'Simulated'); await expect(page.locator('.dm-sim')).toBeVisible();
  await key(page, next); expect(await at(page)).toBe('4/1/extra/100'); await expect(page.locator('.cr-likes b')).toHaveText(lang === 'ar' ? '٢٥ إعجابًا' : '25 likes'); await page.waitForTimeout(900); expect(await inApp('.cr-win')).toBe(true); await expect(page.locator('.cr-now')).toHaveText('100');
  await key(page, next); expect(await at(page)).toBe('4/2/extra/100'); await expect(page.locator('.pouch .list-row .btn.gold')).toHaveCount(1); await expect(page.locator('.pouch .list-row .btn.soft[disabled]')).toHaveCount(2);
  expect(await page.locator('.pouch').innerText()).not.toMatch(/Khairat|الخيرات.*مكافأة/); await expect(page.locator('.pouch')).toContainText(lang === 'ar' ? 'غير حقيقي' : 'made up');
  await key(page, next); expect(await at(page)).toMatch(/^5\/0\/\//);
  expect(errors).toEqual([]);
});
test('demo: 7 again, Back, language and 6 all behave; Next alone never enters the scene', async ({page}, info) => { only390(info); await demo(page);
  await key(page, '7'); await key(page, 'ArrowRight'); await key(page, '7'); expect(await at(page)).toBe('4/0/extra/90');              // no double payment
  await key(page, 'ArrowRight'); await key(page, 'ArrowLeft'); expect(await at(page)).toBe('4/0/extra/90');
  await page.evaluate(() => setLang('ar')); await page.waitForTimeout(80); await still(page); expect(await at(page)).toBe('4/0/extra/90'); await page.evaluate(() => setLang('en')); await page.waitForTimeout(80); await still(page);
  await key(page, 'ArrowLeft'); expect(await at(page)).toMatch(/^4\/3\/\//);                                                       // Back from its first step: the end of stage 5
  await key(page, 'ArrowRight'); expect(await at(page)).toMatch(/^5\/0\/\//); await key(page, '7'); await key(page, '6'); expect(await at(page)).toMatch(/^5\/0\/\//);
  await key(page, '5'); const seen = []; for (let i = 0; i < 4; i++) { await key(page, 'ArrowRight'); seen.push((await at(page)).split('/').slice(0, 3).join('/')); } expect(seen).toEqual(['4/1/', '4/2/', '4/3/', '5/0/']);
});
test('demo: the card opens the scene by touch, and a repeated or own like earns nothing', async ({page}, info) => { only390(info); await demo(page);
  await key(page, '5'); for (let i = 0; i < 3; i++) await key(page, 'ArrowRight'); await page.click('[data-cr=see]'); await page.waitForTimeout(80); await still(page); expect(await at(page)).toBe('4/0/extra/90');
  await key(page, 'ArrowRight');
  expect(await page.evaluate(() => { const id = myPosts()[0].id, s = ATHAR_CR.demo; return [s.like(id).why, s.sim.like(id, 'me', {sample: true}).why, ATHAR.balance()]; })).toEqual(['already-liked', 'own-post', 100]);
});
test('demo: the example reward goes through the real request and signed receipt, once, and never below zero', async ({page}, info) => { only390(info); await demo(page); await key(page, '7'); await key(page, 'ArrowRight'); await key(page, 'ArrowRight');
  await page.click('.pouch .list-row .btn.gold'); await expect(page.locator('#sheet-in .qrbox svg')).toBeVisible(); expect(await page.evaluate(() => ATHAR.balance())).toBe(100);      // opening a reward takes nothing
  const r = await page.evaluate(async () => { const nonce = Object.keys(JSON.parse(localStorage.getItem('athar.pending')))[0], k = await ATHAR.kvGet('demo.farm.key'), code = await ATHAR.makeReceipt('sample-shop', 's1', nonce, k), out = [];
    const fake = await ATHAR.makeReceipt('sample-shop', 's1', nonce, (await ATHAR.newKeyPair()).privateKey);
    for (const c of [fake, code, code]) { await handleCode(c); out.push(ATHAR.balance()); }
    requestReward('sample-shop', 's2'); const n2 = Object.keys(JSON.parse(localStorage.getItem('athar.pending')))[0]; await handleCode(await ATHAR.makeReceipt('sample-shop', 's2', n2, k)); out.push(ATHAR.balance()); return out; });
  expect(r).toEqual([100, 0, 0, 0]);
});
test('demo data never reaches the real app, and nothing is sent', async ({page}, info) => { only390(info); await normal(page);
  await page.evaluate(() => { ATHAR.addEntry({type: 'checkin', place: 'x', placeName: 'x', pts: 30}); }); const sent = [];
  await demo(page); page.on('request', q => { if (/supabase\.co/.test(q.url())) sent.push(q.url()); }); await key(page, '7'); await key(page, 'ArrowRight'); expect(await at(page)).toBe('4/1/extra/100'); expect(sent).toEqual([]);
  await page.click('#dm-exit'); await page.waitForFunction(() => !window.ATHAR_DM_PANEL && window.ATHAR_CR && window.ATHAR_MODE);
  expect(await page.evaluate(() => [ATHAR.balance(), ATHAR.ledger().length, localStorage.getItem('athar.community'), Object.keys(JSON.parse(localStorage.getItem('athar.mytraces') || '{}')).length, (localStorage.getItem('athar.localPlaces') || '').includes('sample-shop')])).toEqual([30, 1, null, 0, false]);
});
test('demo: the scene works with no connection', async ({page, context}, info) => { only390(info); await normal(page);
  await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; }); await page.waitForTimeout(1500); await demo(page); await page.waitForTimeout(1500);
  await context.setOffline(true); await page.reload(); await page.waitForFunction(() => window.ATHAR_DM_PANEL && ATHAR_DM_PANEL.ready); await still(page);
  await key(page, '7'); await key(page, 'ArrowRight'); expect(await at(page)).toBe('4/1/extra/100'); expect(await page.locator('.mypost .pimg').evaluate(i => i.naturalWidth)).toBeGreaterThan(100); await context.setOffline(false);
});
