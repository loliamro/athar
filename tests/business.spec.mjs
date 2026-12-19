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
  await expect(sheet).toContainText(lang === 'ar' ? 'ليس شريكًا في أثر بعد' : 'NOT YET AN ATHAR PARTNER');
  await expect(sheet.locator('a[href^="https://www.google.com/maps/dir/?api=1&destination=23.6618182,53.7323804"]')).toBeVisible();
  await expect(sheet.locator('#biz-stamp canvas')).toHaveCount(1);
  const text = await sheet.innerText();
  expect(text).not.toMatch(/56\s?937|4252|Ahmed|أحمد|\bAED\b|%|discount|خصم/i);        // no private contact, no invented prices or offers
  await page.locator('[data-biz-story]').click();                                    // the camera opens with this shop's stamp
  await expect(page.locator('.cm')).toBeVisible();
  expect(await page.evaluate(() => ATHAR_STAMPS.byId.khairat.en)).toBe('Khairat House');
});
test('the real shop is not in the sample feed, the Place Cup ranking or the mystery', async ({page}) => {
  await page.goto('/index.html?nosplash'); await page.click('#si-skip').catch(() => {});
  expect(await page.evaluate(() => JSON.stringify(TRACES) + JSON.stringify(PLACES))).not.toMatch(/Khairat|بيت الخيرات/);
  expect(await page.evaluate(() => (window.STORY ? JSON.stringify(STORY.SUSPECTS) : ''))).not.toMatch(/Khairat|بيت الخيرات/);
});
