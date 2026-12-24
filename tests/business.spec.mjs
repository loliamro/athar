// Khairat House: a real shop, shown honestly. No partner claims, no private contact details, no invented offers.
import {test, expect} from '@playwright/test';
for (const lang of ['en', 'ar']) test(`Khairat House in Places (${lang}): profile, directions, stamp, honest status`, async ({page}) => {
  await page.goto('/index.html?nosplash'); await page.evaluate(l => localStorage.setItem('athar.lang', l), lang); await page.reload();
  await page.click('#si-skip').catch(() => {});
  await page.evaluate(() => show('atlas'));
  await expect(page.locator('#real-place .loc.real')).toContainText('بيت الخيرات لتجارة المواد الغذائية');
  await expect(page.locator('#map .pin.biz')).toBeVisible();
  await page.locator('#real-place [data-biz]').click();
  const sheet = page.locator('#sheet-in');
  await expect(sheet).toContainText(lang === 'ar' ? 'شريك محلي متعاون' : 'CONFIRMED LOCAL BUSINESS PARTNER');
  await expect(sheet.locator('a[href^="https://www.google.com/maps/dir/?api=1&destination=23.6618182,53.7323804"]')).toBeVisible();
  await expect(sheet.locator('#biz-stamp canvas')).toHaveCount(1);
  const text = await sheet.innerText();
  expect(text).not.toMatch(/\+?971|\b0?5\d[ -]?\d{3}[ -]?\d{4}|\bAED\b|%|discount|خصم/i);        // no private contact, no invented prices or offers
  await page.locator('[data-biz-story]').click();                                    // the camera opens with this shop's stamp
  await expect(page.locator('.cm')).toBeVisible();
  expect(await page.evaluate(() => ATHAR_STAMPS.byId.khairat.en)).toBe('Al Khairat House');
});
test('the real shop is not in the sample feed, the Place Cup ranking or the mystery', async ({page}) => {
  await page.goto('/index.html?nosplash'); await page.click('#si-skip').catch(() => {});
  expect(await page.evaluate(() => JSON.stringify(TRACES) + JSON.stringify(PLACES))).not.toMatch(/Khairat|بيت الخيرات/);
  expect(await page.evaluate(() => (window.STORY ? JSON.stringify(STORY.SUSPECTS) : ''))).not.toMatch(/Khairat|بيت الخيرات/);
});

test('Khairat House: proposed experiences are pending, a Community card exists, and one switch makes it a partner', async ({page}) => {
  await page.goto('/index.html?nosplash'); await page.evaluate(() => localStorage.setItem('athar.lang', 'en')); await page.reload(); await page.click('#si-skip').catch(() => {});
  await page.evaluate(() => ATHAR_MODE.set('com'));
  await expect(page.locator('#feed-list .biz-card')).toHaveCount(1);                       // in the For You feed
  await expect(page.locator('#feed-list .biz-card')).toContainText('CONFIRMED LOCAL BUSINESS PARTNER');
  await page.locator('#feed-list .biz-card').click();
  const sheet = page.locator('#sheet-in');
  await expect(sheet).toContainText('PROPOSED EXPERIENCES');
  await expect(sheet).toContainText('has not approved any of these specific ones yet');
  expect(await sheet.locator('.biz-row:has-text("PROPOSED · PENDING")').count()).toBeGreaterThanOrEqual(4);
  await expect(sheet.locator('a[href="app/business.html?shop=khairat"]')).toBeVisible();
  await page.evaluate(() => closeSheet());
  // the single switch: only a written confirmation should ever flip this
  await page.evaluate(() => { ATHAR_BIZ.khairat.status = 'listed'; openBiz(); });   // the status flag only changes labels
  await expect(page.locator('#sheet-in')).toContainText('NOT YET AN ATHAR PARTNER');
});
test('the business app prepares Khairat House but creates nothing until the owner presses Create', async ({page}) => {
  await page.goto('/app/business.html?shop=khairat');
  await expect(page.locator('#s-name')).toHaveValue('Al Khairat House');
  await expect(page.locator('#s-locnote')).toContainText('23.6618');
  await expect(page.locator('#s-rewards input[data-k=name]').first()).toHaveValue('');   // the owner decides the rewards
  const saved = await page.evaluate(async () => ATHAR.kvGet('biz.place'));
  expect(saved).toBeFalsy();                                                                // no place, no key yet
  expect(await page.evaluate(() => document.body.innerText)).not.toMatch(/\+?971|\b0?5\d[ -]?\d{3}[ -]?\d{4}|contact person/i);
});

test('Al Khairat House: confirmed partner with its real logo and photographs; nothing operational is switched on', async ({page}) => {
  await page.goto('/index.html?nosplash'); await page.evaluate(() => localStorage.setItem('athar.lang', 'en')); await page.reload(); await page.click('#si-skip').catch(() => {});
  await page.evaluate(() => { show('atlas'); });
  await expect(page.locator('#real-place')).toContainText('Al Khairat House for Foodstuffs Trading');
  await page.locator('#real-place [data-biz]').click();
  const sheet = page.locator('#sheet-in');
  await expect(sheet).toContainText('CONFIRMED LOCAL BUSINESS PARTNER');
  await expect(sheet.locator('a', {hasText: 'Get Directions'})).toHaveAttribute('href', /destination=23\.6618182,53\.7323804/);
  await expect(sheet.locator('a[href*="github.com/loliamro/athar/blob/main/docs/partnerships/khairat-house"]')).toBeVisible();
  const loaded = await sheet.evaluate(async el => { const imgs = [...el.querySelectorAll('.hero img, .biz-id img, .biz-photo')]; await Promise.all(imgs.map(i => i.decode().catch(() => {}))); return imgs.map(i => i.naturalWidth > 0); });
  expect(loaded).toEqual([true, true, true]);                                   // storefront, logo, produce
  const text = await sheet.innerText();
  expect(text).toMatch(/This is not sponsorship/);                              // partner status is not sponsorship
  expect(text).toMatch(/no reward or offer has been agreed/);        // and activates nothing
  expect(text).toMatch(/has agreed to set one up but has not switched it on|Our server checks it/);   // the Seal is called live only when biz-config.js holds the shop's checked place id (24 Dec 2026)
  expect(text).not.toMatch(/\bAED\b|discount|\+971/i);
});
