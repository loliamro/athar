// The main app (index.html): purpose on the first screen, and the AR dig view.
import {test, expect} from '@playwright/test';
test.use({permissions: ['camera'], launchOptions: {args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']}});

test('opening plays once, then the purpose arrives as a notification and posts come first', async ({page}) => {
  await page.goto('/index.html'); await page.evaluate(() => {localStorage.clear(); localStorage.setItem('athar.onboarded', '1'); sessionStorage.clear();}); await page.reload();
  await expect(page.locator('#splash')).toBeVisible();
  await expect(page.locator('#splash')).toBeHidden({timeout: 6000});
  await expect(page.locator('#notif.on')).toContainText('Over 700,000 people came to Liwa');
  await expect(page.locator('#notif')).toContainText('SOURCE: WAM');
  const firstPost = await page.evaluate(() => {const f = document.querySelector('#feed'), b = document.querySelector('#burials'); return f.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;});
  expect(firstPost).toBeTruthy(); // the feed comes before the buried places
  await page.click('#notif-x');
  await expect(page.locator('#notif')).toBeHidden();
  await page.reload();
  await expect(page.locator('#splash')).toBeHidden(); // once per session
});

test('AR: dig a buried note through the camera view, then the camera stops', async ({page}) => {
  await page.goto('/index.html?nosplash'); await page.evaluate(() => {localStorage.clear(); localStorage.setItem('athar.onboarded', '1');}); await page.reload();
  await page.waitForFunction(() => typeof handleCode === 'function' && typeof ATHAR !== 'undefined');
  await page.evaluate(async () => {
    const kp = await ATHAR.newKeyPair(), place = {id: 'arfort01', name: 'Liwa Fort Cafe', pub: kp.pub, lat: null, lon: null, rewards: []};
    ATHAR.addLocalPlace({placeId: place.id, pub: place.pub, name: place.name, lat: '', lon: '', rewards: []});
    REG = await ATHAR.registry(); openSheet('<div></div>'); await handleCode(await ATHAR.makeSeal(place, kp.privateKey));
  });
  await page.locator('#dig-here [data-ar]').click();
  await expect(page.locator('#ar video')).toBeVisible();
  const id = await page.evaluate(() => {const it = ARV.items.find((x) => !digBlock(x.n)); window.dispatchEvent(Object.assign(new Event('deviceorientation'), {alpha: (360 - it.bearing) % 360, beta: 70, gamma: 0})); return it.n.id;});
  const go = page.locator(`#ar [data-arid="${id}"] .go`);
  await expect(go).toBeVisible();
  await page.waitForTimeout(400);
  // press and hold with the keyboard (Space), the accessible alternative to holding a finger on the mound
  await page.locator(`#ar [data-arid="${id}"]`).focus();
  await page.keyboard.down('Space'); await page.waitForTimeout(1400); await page.keyboard.up('Space');
  await expect(page.locator('#ar .found')).toBeVisible();
  expect(await page.evaluate((x) => !!JSON.parse(localStorage.getItem('athar.d.dug') || '{}')[x], id)).toBe(true);
  await page.click('[data-arback]'); await page.click('[data-arclose]');
  await expect(page.locator('#ar')).toHaveCount(0);
  expect(await page.evaluate(() => ARV.stream)).toBeNull();
});
