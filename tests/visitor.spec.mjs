// Visitor journeys in demo mode. Every test starts from a clean, reproducible demo dataset.
import {test, expect} from '@playwright/test';

const ready = (page) => page.waitForFunction(() => window.AtharData && window.AtharUI && document.querySelectorAll('.thread').length > 0, null, {timeout: 20000});
const fresh = async (page, q = '') => {
  await page.goto('/thread.html' + q); await ready(page);
  await page.evaluate(() => {AtharData.reset(); localStorage.clear();});
  await page.goto('/thread.html' + q); await ready(page);
};
const scanDemo = (page, placeId) => page.evaluate(async (id) => AtharUI.onCode(await AtharData.demoSeal(id)), placeId);
const noOverflow = async (page) => {
  const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(w[0], 'no horizontal overflow').toBeLessThanOrEqual(w[1] + 1);
};
const shot = async (page, testInfo, name) => {await page.waitForTimeout(700); await page.screenshot({path: testInfo.outputPath(`${name}.png`)});};

test('first launch: the fabric speaks, nothing is requested, demo mode is labelled', async ({page, context}, info) => {
  let asked = false;
  page.on('dialog', () => (asked = true));
  await fresh(page);
  await expect(page.locator('#voice')).toContainText('Pull one');
  await expect(page.locator('#mode')).toContainText('DEMO MODE');
  await expect(page.locator('.thread')).toHaveCount(5);
  await expect(page.locator('.thread .moved')).toHaveCount(0); // nothing is "new" on a first visit
  await expect(page.locator('.dock button')).toHaveText(/Scan its Seal/);
  const perms = await page.evaluate(async () => (await navigator.permissions.query({name: 'geolocation'})).state);
  expect(perms).not.toBe('granted'); // location is never requested on launch
  expect(asked).toBe(false);
  await noOverflow(page);
  await shot(page, info, 'first-launch');
});

test('remote discovery: pulling a loose end opens the letter, which explains how to take part', async ({page}, info) => {
  await fresh(page);
  const strand = page.locator('.thread[data-id="palm"] .strand');
  const b = await strand.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(b.x + b.width / 2 + i * 12, b.y + b.height / 2);
  await page.mouse.up();
  await expect(page.locator('#letter.on')).toBeVisible();
  await expect(page.locator('#letter')).toContainText('you need to be at');
  await expect(page.locator('#letter .heat')).toBeVisible(); // outdoor encounter: heat guidance in context
  await shot(page, info, 'letter-remote');
  await page.keyboard.press('Escape');
  await expect(page.locator('#letter')).toBeHidden();
});

test('keyboard: every thread opens with Enter and closes with Escape; focus returns', async ({page}) => {
  await fresh(page);
  await page.locator('.thread[data-id="sadu"] .strand').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#letter.on h1')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.thread[data-id="sadu"] .open')).toBeFocused();
});

test('seals: valid, forged, expired, replayed and not-Athar codes', async ({page}) => {
  await fresh(page);
  const bad = async (code, msg) => {
    await page.click('#scan');
    await page.evaluate((c) => AtharUI.onCode(c), code);
    await expect(page.locator('#seal-res')).toContainText(msg);
    await page.click('[data-close]');
  };
  await bad('hello', 'not an Athar Seal');
  const good = await page.evaluate(() => AtharData.demoSeal('liwafort'));
  await bad(good.slice(0, -6) + 'AAAAAA', 'not signed by this place');
  const expired = await page.evaluate(async () => {
    const key = await ATHAR.kvGet('demo.key.liwafort'), body = ['ATHAR1', 'liwafort', ATHAR.windowNow() - 5, '', ''].join('|');
    return body + '|' + (await ATHAR.sign(key, body));
  });
  await bad(expired, 'expired');
  await page.evaluate((c) => AtharUI.onCode(c), good);
  await expect(page.locator('#voice')).toContainText('You are at Liwa Fort');
  await expect(page.locator('.thread.at')).toHaveCount(2);
  await bad(good, 'already used this code');
});

test('stitching: hold to stitch, undo within five seconds, then stitch for real', async ({page}, info) => {
  await fresh(page);
  await scanDemo(page, 'saeedfarm');
  await page.click('.thread[data-id="palm"] .open');
  await page.fill('#c-note', 'Tied back the fronds.');
  await page.fill('#c-fwd', 'Start on the north side.');
  await page.locator('#hold').focus();
  await page.keyboard.down('Space'); await page.waitForTimeout(1200); await page.keyboard.up('Space');
  await expect(page.locator('.pending')).toBeVisible();
  await page.locator('.c-undo').click();
  await expect(page.locator('.pending')).toHaveCount(0);
  expect(await page.evaluate(() => AtharData.db.contributions.filter((c) => c.encounter_id === 'palm').length)).toBe(0);
  await page.click('#tapstitch');
  await expect(page.locator('#toast')).toContainText('Woven in', {timeout: 15000}); await expect(page.locator('#letter .contrib', {hasText: 'YOU'}).first()).toBeVisible();
  const stages = await page.evaluate(() => AtharData.db.encounters.find((e) => e.id === 'palm').stages.map((s) => s.status));
  expect(stages).toEqual(['done', 'open', 'waiting', 'waiting']);
  await shot(page, info, 'stitched');
});

test('a stage with a real seasonal dependency cannot be stitched early, and opens when its time comes', async ({page}) => {
  await fresh(page);
  await page.evaluate(() => {const e = AtharData.db.encounters.find((x) => x.id === 'palm'); e.stages[0].status = 'done'; e.stages[1].status = 'open'; AtharData.save();});
  await scanDemo(page, 'saeedfarm');
  await page.click('.thread[data-id="palm"] .open');
  await expect(page.locator('#hold')).toHaveCount(0);
  await expect(page.locator('#letter')).toContainText('Opens around 1 March 2027');
  await page.evaluate(() => AtharData.simulateDays(90));
  await page.goto('/thread.html'); await ready(page); await scanDemo(page, 'saeedfarm');
  await page.click('.thread[data-id="palm"] .open');
  await expect(page.locator('#hold')).toBeVisible();
});

test('continuation: Visitor B completes the next stage, reads A’s message, and A is told on return', async ({page}, info) => {
  await fresh(page);
  await scanDemo(page, 'saeedfarm');
  await page.click('.thread[data-id="palm"] .open');
  await page.fill('#c-note', 'Fronds tied.'); await page.fill('#c-fwd', 'The north side is stubborn.');
  await page.click('#tapstitch'); await expect(page.locator('#toast')).toContainText('Woven in', {timeout: 15000}); await expect(page.locator('#letter .contrib', {hasText: 'YOU'}).first()).toBeVisible();
  await page.evaluate(() => {AtharData.markSeen(); AtharData.switchParticipant('visitor-b'); AtharData.simulateDays(90);});
  await page.goto('/thread.html'); await ready(page); await scanDemo(page, 'saeedfarm');
  await page.click('.thread[data-id="palm"] .open');
  await page.locator('[data-slip] .cover').first().press('Enter');
  await expect(page.locator('[data-slip] .msg').first()).toContainText('Only the person who completes the next stage');
  await page.fill('#c-note', 'Pollinated.'); await page.click('#tapstitch');
  await expect(page.locator('#toast')).toContainText('Woven in', {timeout: 15000}); await expect(page.locator('#letter .contrib', {hasText: 'YOU'}).first()).toBeVisible();
  await page.goto('/thread.html'); await ready(page); await page.click('.thread[data-id="palm"] .open');
  await page.locator('[data-slip] .cover').first().press('Enter');
  await expect(page.locator('[data-slip] .msg').first()).toContainText('The north side is stubborn.');
  await shot(page, info, 'b-reads-a');
  await page.evaluate(() => AtharData.switchParticipant('visitor-a'));
  await page.goto('/thread.html'); await ready(page);
  await expect(page.locator('#voice')).toContainText('Someone continued what you started');
  await expect(page.locator('.thread[data-id="palm"] .moved')).toBeVisible();
});

test('the artifact: a finished thread shows every pair of hands', async ({page}, info) => {
  await fresh(page);
  await page.evaluate(() => {
    const db = AtharData.db, e = db.encounters.find((x) => x.id === 'regag');
    e.stages.forEach((s) => (s.status = 'done')); e.status = 'complete';
    db.contributions.push({id: 'x1', encounter_id: 'regag', stage_id: 'regag-s1', participant_id: 'joy', note: 'Baked twelve.', created_at: Date.now(), hidden: false});
    AtharData.save();
  });
  await page.goto('/thread.html'); await ready(page); await page.click('.thread[data-id="regag"] .open');
  await expect(page.locator('.artifact')).toContainText('This thread is finished');
  await expect(page.locator('.artifact .names')).toContainText('Noura');
  await shot(page, info, 'artifact');
});

test('follow, reserve and report from far away', async ({page}) => {
  await fresh(page);
  await page.click('.thread[data-id="sadu"] .open');
  await page.click('#follow'); await expect(page.locator('#follow')).toContainText('Following');
  await page.click('#reserve-open'); await page.fill('#r-date', '2027-01-20'); await page.click('#r-send');
  await expect.poll(() => page.evaluate(() => AtharData.db.reservations.length)).toBe(1);
  page.once('dialog', (d) => d.accept('Not appropriate'));
  await page.locator('[data-report]').first().click();
  await expect.poll(() => page.evaluate(() => AtharData.db.reports.length)).toBe(1);
});

test('safety is always one tap away, with correct emergency numbers and no false promises', async ({page}, info) => {
  await fresh(page);
  await page.click('#safety');
  await expect(page.locator('a[href="tel:999"]')).toContainText('Police');
  await expect(page.locator('a[href="tel:998"]')).toContainText('Ambulance');
  await expect(page.locator('#safety-sheet')).toContainText('does not monitor you');
  await page.fill('#j-who', 'Me and my brother'); await page.fill('#j-where', 'Tal Moreeb'); await page.fill('#j-back', '18:30');
  await page.click('#j-save');
  await expect(page.locator('#j-share')).toBeVisible();
  await shot(page, info, 'safety');
});

test('Arabic: right to left, joined Arabic, no overflow, everything translated', async ({page}, info) => {
  await fresh(page, '?lang=ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#voice')).toContainText('اسحب');
  await noOverflow(page);
  await page.click('.thread[data-id="market"] .open');
  await expect(page.locator('#letter h1')).toContainText('سوق ليوا');
  const latin = await page.evaluate(() => [...document.querySelectorAll('#letter .meta b, #lback, #lsafety, .dock button, #voice')].map((e) => e.textContent).filter((s) => /[A-Za-z]{4,}/.test(s)));
  expect(latin, 'interface labels are in Arabic').toEqual([]);
  await shot(page, info, 'arabic-letter');
});

test('works offline once loaded (demo mode keeps everything on the phone)', async ({page, context}) => {
  await fresh(page);
  await context.setOffline(true);
  await scanDemo(page, 'hessasadu');
  await page.click('.thread[data-id="sadu"] .open');
  await page.fill('#c-note', 'Offline band'); await page.click('#tapstitch');
  await expect(page.locator('#toast')).toContainText('Woven in', {timeout: 15000}); await expect(page.locator('#letter .contrib', {hasText: 'YOU'}).first()).toBeVisible();
  await context.setOffline(false);
});

test('accessibility basics: names, alt text, target sizes', async ({page}) => {
  await fresh(page);
  const unnamed = await page.evaluate(() => [...document.querySelectorAll('button,[role=button],a')].filter((b) => !(b.getAttribute('aria-label') || b.textContent.trim())).length);
  expect(unnamed).toBe(0);
  const small = await page.evaluate(() => [...document.querySelectorAll('.top button,.dock button,.thread .open')].filter((b) => b.getBoundingClientRect().height < 40).length);
  expect(small).toBe(0);
  const noAlt = await page.evaluate(() => [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length);
  expect(noAlt).toBe(0);
});
