// Host journeys in demo mode, and the hero story across a host tab and a visitor tab.
import {test, expect} from '@playwright/test';

test('hero story: host Seal → visitor stitches → host updates, invites, redeems once → visitor is invited back', async ({context}, info) => {
  const vis = await context.newPage(), host = await context.newPage();
  await vis.goto('/thread.html'); await vis.waitForFunction(() => window.AtharUI); await vis.evaluate(() => {AtharData.reset(); localStorage.clear();}); await vis.goto('/thread.html'); await vis.waitForFunction(() => window.AtharUI && document.querySelector('.thread'));
  await host.goto('/app/host.html');
  await host.click('[data-host="saeed"]');
  await expect(host.locator('#seal svg')).toBeVisible();
  const code = await host.getAttribute('#seal', 'data-code');
  expect(code).toMatch(/^ATHAR1\|saeedfarm\|\d+\|\|\|/);

  await vis.evaluate((c) => AtharUI.onCode(c), code);
  await expect(vis.locator('#voice')).toContainText("Saeed's family farm");
  await vis.click('.thread[data-id="palm"] .open');
  await vis.fill('#c-note', 'Tied the top fronds.'); await vis.click('#tapstitch');
  await expect(vis.locator('#toast')).toContainText('Woven in', {timeout: 15000}); await expect(vis.locator('#letter .contrib', {hasText: 'YOU'}).first()).toBeVisible();
  await vis.locator('[data-benefit]').first().click();
  const tx = (await vis.locator('.code').textContent()).trim();
  expect(tx).toMatch(/^[0-9a-f]{12}$/);

  await host.reload();
  await host.locator('details').first().click();
  await host.fill('[data-uen="palm"]', 'Top fronds tied. Pollination next.'); await host.click('[data-pub="palm"]');
  await host.locator('details').nth(1).click();
  await host.fill('[data-iten="palm"]', 'Come back for the harvest.'); await host.fill('[data-idate="palm"]', '2027-07-15');
  await host.click('[data-inv="palm"]');
  await expect(host.locator('[data-invres="palm"]')).toContainText('1 person invited');
  await host.fill('#tx', tx); await host.click('#redeem');
  await expect(host.locator('#tx-res')).toContainText('Redeemed');
  await host.waitForTimeout(1700);
  await host.fill('#tx', tx); await host.click('#redeem');
  await expect(host.locator('#tx-res')).toContainText('already redeemed');
  await expect(host.locator('.impact')).toContainText('Benefits redeemed');
  const impact = await host.evaluate(() => AtharData.host.impact());
  expect(impact).toMatchObject({verified_visits: 1, contributions: 1, redemptions: 1});
  await host.screenshot({path: info.outputPath('host.png'), fullPage: true});

  await vis.evaluate(() => AtharData.endVisit());
  await vis.goto('/thread.html');
  await expect(vis.locator('#voice')).toContainText('Saeed invited you back');
  await vis.click('.thread[data-id="palm"] .open');
  await expect(vis.locator('.invite')).toContainText('15 July 2027');
  await vis.locator('[data-inv="accepted"]').click();
  await expect.poll(() => vis.evaluate(() => AtharData.db.invitations[0].status)).toBe('accepted');
  await expect(vis.locator('#letter')).toContainText('Top fronds tied');
});

test('a new host registers a place, creates an encounter, and it appears on the fabric', async ({context}) => {
  const host = await context.newPage();
  await host.goto('/thread.html'); await host.waitForFunction(() => window.AtharUI); await host.evaluate(() => {AtharData.reset(); localStorage.clear();});
  await host.goto('/app/host.html');
  await host.fill('#hn', 'Fatima’s kitchen'); await host.selectOption('#hk', 'kitchen'); await host.click('#hstart');
  await host.fill('#p-id', 'fatimakitchen'); await host.fill('#p-en', "Fatima's kitchen, Ghayathi"); await host.locator('[data-fac="water"]').check();
  await host.click('#p-save');
  await expect(host.locator('#seal svg')).toBeVisible();
  await host.fill('#c-ten', 'Harees for the neighbours'); await host.selectOption('#c-kind', 'recipe');
  await host.fill('#stages .stage-row:nth-child(1) [data-s="title_en"]', 'Soak and pound the wheat');
  await host.fill('#stages .stage-row:nth-child(1) [data-s="depends_en"]', 'The wheat must soak overnight');
  await host.fill('#stages .stage-row:nth-child(2) [data-s="title_en"]', 'Cook it slowly with the meat');
  await host.locator('#cf button.wide').click();
  await expect(host.locator('#cf-res')).toContainText('on the fabric now');
  const vis = await context.newPage(); await vis.goto('/thread.html');
  await expect(vis.locator('.thread', {hasText: 'Harees for the neighbours'})).toBeVisible();
  await vis.locator('.thread', {hasText: 'Harees'}).locator('.open').click();
  await expect(vis.locator('#letter .badge.warn')).toContainText('Unverified place'); // new places are visibly unverified
});

test('host portal in Arabic', async ({page}) => {
  await page.goto('/app/host.html?lang=ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#title')).toHaveText('أثر للمضيفين');
});
