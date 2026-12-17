// Athar fills the whole window at every size: phones upright and on their side, tablets, laptops; English and Arabic.
// Guards against the old phone mock-up frame that left the app on part of the screen.
import {test, expect} from '@playwright/test';

const SIZES = [[390, 844], [393, 852], [430, 932], [844, 390], [768, 1024], [1440, 900]];
test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'checks its own sizes once'));

for (const lang of ['en', 'ar']) {
  test(`the app fills the window at every size (${lang})`, async ({page}) => {
    await page.goto('/index.html?nosplash');
    await page.evaluate(l => localStorage.setItem('athar.lang', l), lang);
    await page.reload();
    await expect(page.locator('.intro.si')).toBeVisible();
    for (const [w, h] of SIZES) {
      await page.setViewportSize({width: w, height: h});
      const app = await page.locator('.app').boundingBox();
      expect(app.x).toBeLessThanOrEqual(0.5); expect(app.y).toBeLessThanOrEqual(0.5);
      expect(Math.round(app.width)).toBe(w); expect(Math.round(app.height)).toBe(h);
      await page.locator('#si-next').scrollIntoViewIfNeeded();           // the main action can always be reached
      const start = await page.locator('#si-next').boundingBox();
      expect(start.y).toBeGreaterThanOrEqual(0); expect(start.y + start.height).toBeLessThanOrEqual(h);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
    }
    // the tab bar sits at the bottom edge of the window once you are in
    await page.setViewportSize({width: 390, height: 844});
    await page.click('[data-si-go], #si-skip, .si-look', {timeout: 3000}).catch(() => {});
    await page.evaluate(() => { const i = document.querySelector('.intro'); if (i) i.style.display = 'none'; });
    for (const [w, h] of SIZES) {
      await page.setViewportSize({width: w, height: h});
      const nav = await page.locator('.nav').boundingBox();
      expect(Math.round(nav.y + nav.height)).toBe(h);
    }
  });
}
