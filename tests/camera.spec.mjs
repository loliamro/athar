// The story camera, as a person uses it: choose a photo, a filter that really redraws it, the place's stamp on its
// own layer (never filtered), move it, change the place, and post. Runs on this phone only: no account, no database.
import {test, expect} from '@playwright/test';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'one size is enough: the camera is a single screen'));

async function inside(page, lang = 'en') {
  await page.goto('/index.html?nosplash');
  await page.evaluate(l => localStorage.setItem('athar.lang', l), lang);
  await page.reload();
  await page.click('#si-skip');
  await page.evaluate(() => ATHAR_MODE.set('com')).then(() => page.click('.nav [data-go="post"]'));
  await expect(page.locator('#cr-story')).toContainText(lang === 'ar' ? 'القصة' : 'Story');   // Create asks: story or post
  await page.click('#cr-post');
  await expect(page.locator('.cm')).toBeVisible();
}
// average colour of a region of the finished 1080 x 1920 picture
const avg = (page, x, y, w, h) => page.evaluate(([x, y, w, h]) => { const d = ATHAR_CAM.compose().getContext('2d').getImageData(x, y, w, h).data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4 * 13) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return [r / n, g / n, b / n]; }, [x, y, w, h]);

test('a photo becomes a 9:16 picture with a real filter and the place stamp, then a post', async ({page}) => {
  await inside(page);
  await expect(page.locator('.cm a[href="tel:998"]')).toBeVisible();                      // emergency stays one tap away
  await page.setInputFiles('#cm-lib', 'assets/photo-plain/palm-grove.jpg');
  await expect(page.locator('.cm-tools [data-tool]')).toHaveCount(3);                       // filter, stamp, words: one open at a time
  await page.click('[data-tool="filter"]');
  await expect(page.locator('#cm-f [data-f]')).toHaveCount(5);
  await expect(page.locator('#cm-stamps [data-cm-v]')).toHaveCount(3);                  // two stamp designs and none
  expect(await page.evaluate(() => { const c = ATHAR_CAM.compose(); return [c.width, c.height]; })).toEqual([1080, 1920]);

  // the stamp sits inside the area that survives sharing, and it is drawn above the photo
  const st = await page.evaluate(() => ATHAR_CAM.state.st);
  expect(st.y).toBeGreaterThan(250); expect(st.y).toBeLessThan(1920 - 380);
  const box = [Math.round(st.x - 60), Math.round(st.y - 60), 120, 120];

  // Red redraws the photograph; the stamp's own ink does not change with it
  const photoBefore = await avg(page, 40, 900, 300, 300), stampWithA = await avg(page, ...box);
  await page.click('#cm-f [data-f="red"]');
  const photoAfter = await avg(page, 40, 900, 300, 300);
  expect(photoAfter[0] / photoAfter[1]).toBeGreaterThan(photoBefore[0] / photoBefore[1] * 1.15);
  await page.click('[data-tool="stamp"]'); await page.click('#cm-stamps [data-cm-v="none"]');
  const noStamp = await avg(page, ...box);
  await page.click('#cm-stamps [data-cm-v="a"]');
  expect(Math.abs(noStamp[0] - stampWithA[0]) + Math.abs(noStamp[1] - stampWithA[1])).toBeGreaterThan(8);   // the stamp is really there

  // strength of the filter
  await page.click('[data-tool="filter"]');
  await page.locator('#cm-amount').fill('0.3');
  const softer = await avg(page, 40, 900, 300, 300);
  expect(softer[0] / softer[1]).toBeLessThan(photoAfter[0] / photoAfter[1]);

  // move the stamp with a finger (a mouse here)
  const s0 = await page.evaluate(() => ({...ATHAR_CAM.state.st}));
  const at = await page.evaluate(() => { const s = ATHAR_CAM.state, r = document.getElementById('cm-cv').getBoundingClientRect(); return {x: r.left + s.st.x * r.width / 1080, y: r.top + s.st.y * r.height / 1920}; });
  await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.move(at.x - 40, at.y - 60, {steps: 6}); await page.mouse.up();
  const s1 = await page.evaluate(() => ATHAR_CAM.state.st);
  expect(s1.x).toBeLessThan(s0.x - 50); expect(s1.y).toBeLessThan(s0.y - 80);
  await expect(page.locator('#cm-adj')).toBeVisible();                                   // its settings appear only once it is chosen

  // the place: chosen from a list of Al Dhafra; the list says a tag is not a visit
  await page.click('#cm-place');
  await expect(page.locator('#cm-places')).toContainText('Only scanning a place’s Seal counts as a visit');
  await expect(page.locator('[data-cm-p]')).toHaveCount(14);
  await page.click('[data-cm-p="mirfa"]');
  await expect(page.locator('#cm-pname')).toHaveText('Mirfa');

  // the stamp alone can be exported as a transparent PNG
  const png = await page.evaluate(() => { const c = ATHAR_STAMPS.draw('mirfa', 'b'); const d = c.getContext('2d').getImageData(0, 0, 4, 4).data; return {w: c.width, corner: d[3]}; });
  expect(png).toEqual({w: 1000, corner: 0});

  // post it: the finished picture goes into a post at the matching place
  await expect(page.locator('#cm-go')).toHaveText('Publish post');
  await page.click('#cm-go');
  await expect(page.locator('.cm')).toHaveCount(0);
  await expect(page.locator('#cap-cv')).toBeVisible();
  await expect(page.locator('#po-place')).toHaveValue('mirfa');
  expect(await page.evaluate(() => { const c = document.getElementById('cap-cv'); return c.height / c.width; })).toBeCloseTo(16 / 9, 1);
});

test('the camera speaks Arabic and every place has two stamps', async ({page}) => {
  await inside(page, 'ar');
  await expect(page.locator('#cm-pname')).toHaveText('الظفرة');
  const n = await page.evaluate(async () => { await ATHAR_STAMPS.fonts(); let ok = 0;
    for (const p of ATHAR_STAMPS.PLACES) for (const v of ['a', 'b']) { const c = ATHAR_STAMPS.draw(p.id, v), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 3; i < d.length; i += 400) if (d[i] > 0) ink++; if (ink > 50) ok++; }
    return ok; });
  expect(n).toBe(28);
});
