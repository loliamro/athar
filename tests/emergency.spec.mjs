// The Missing Minutes: 998 is always one tap away; a rehearsal gathers statements from separate phones through the
// shared database and the in-browser models put them in order. Uses ./models-local (see lab/mm-eval/RESULTS.md).
import {test, expect} from '@playwright/test';
test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'runs once: it writes to the shared database'));
test.setTimeout(300_000);

test('998 is on the home screen and on every emergency screen', async ({page}) => {
  await page.goto('/index.html?nosplash'); await page.evaluate(() => { localStorage.setItem('athar.onboarded', '1'); sessionStorage.setItem('athar.notif', '1'); }); await page.reload();
  await expect(page.locator('a[href="tel:998"]').first()).toBeVisible();
  await page.goto('/emergency.html'); await expect(page.locator('a[href="tel:998"]')).toHaveCount(2);
});

test('rehearsal: witnesses on separate phones, one ordered picture with sources, disagreements kept', async ({browser}) => {
  const ctx = async () => { const c = await browser.newContext({viewport: {width: 390, height: 844}}); return [c, await c.newPage()]; };
  const [cc, C] = await ctx(); await C.goto('/emergency.html?local=1'); await C.evaluate(() => localStorage.setItem('athar.lang', 'en')); await C.reload();
  await C.click('#go-sim');
  await expect(C.locator('#banner')).toContainText('SIMULATION');
  const code = (await C.locator('#share .code').textContent({timeout: 30000})).trim();
  await C.click('#st-demo');
  await expect(C.locator('#stList .st')).toHaveCount(3, {timeout: 20000});
  const [wc, W] = await ctx(); await W.goto('/emergency.html?add=' + code);
  await expect(W.locator('#addBanner')).toContainText('SIMULATION', {timeout: 30000});
  await W.fill('#ad-text', 'I opened the north gate for the ambulance at 3:58.'); await W.click('#ad-send');
  await expect(W.locator('#ad-msg')).toContainText('Only the coordinator can read it');
  const seen = await W.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
    const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}});
    const r = await sb.from('incident_reports').select('text'); const i = await sb.from('incidents').select('id'); return {reports: r.data.length, incidents: i.data.length}; });
  expect(seen).toEqual({reports: 1, incidents: 0});     // a witness reads only their own statement, never the incident or the others
  await expect(C.locator('#stList .st')).toHaveCount(4, {timeout: 20000});
  await C.click('#run');
  await expect(C.locator('#res .ev').first()).toBeVisible({timeout: 120000});
  const tl = (await C.locator('#res .ev').allInnerTexts()).join(' | ');
  expect(tl).toContain('15:40');                       // the rehearsal's own clock
  expect(tl).toContain('called 998');
  await expect(C.locator('#res .cf')).toContainText('water tank ≠ third row');
  await expect(C.locator('#res .acc').first()).toContainText('verified by farm owner');
  const hand = await C.locator('#htext').textContent();
  expect(hand).toContain('SIMULATION');
  expect(hand).toMatch(/\[W1\.1\]/);                  // every line names its source
  for (const c of [cc, wc]) await c.close();
});

test('a farm records its own way in and its lessons; a rehearsal there uses them; a new lesson waits for the owner', async ({browser}) => {
  const ctx = async () => { const c = await browser.newContext({viewport: {width: 390, height: 844}}); return [c, await c.newPage()]; };
  const tag = 'T' + Date.now().toString(36).slice(-5);
  const [fc, F] = await ctx(); await F.goto('/app/business.html');
  await F.fill('#s-name', `${tag} Hamad palm farm`); await F.click('#s-go');
  await expect(F.locator('#nh-twin')).toBeVisible({timeout: 30000});
  await F.click('#nh-twin');
  await F.locator('.nh-lm [data-k=en]').first().fill('date shed'); await F.locator('.nh-lm [data-k=ar]').first().fill('مخزن التمر');
  await F.locator('.nh-ac [data-k=en]').first().fill('East gate from the truck road, gravel all the way to the date shed');
  await F.locator('.nh-ac [data-k=ok]').first().check();
  await F.fill('#nh-meet', 'Petrol station on the truck road'); await F.click('#nh-tsave');
  await expect(F.locator('#toast')).toContainText('Saved');
  await F.click('#nh-mem'); await F.fill('#nh-mt', 'Ambulances miss the east gate at night; someone should stand at the petrol station with a light.'); await F.click('#nh-madd');
  await expect(F.locator('[data-mem]')).toContainText('public');
  await F.evaluate(() => closeSheet());

  const [cc, C] = await ctx(); await C.goto('/emergency.html?local=1'); await C.evaluate(() => localStorage.setItem('athar.lang', 'en')); await C.reload();
  await C.click('#go-sim'); await expect(C.locator('#share .code')).toBeVisible({timeout: 30000});
  await expect(C.locator('#placeSel option', {hasText: `${tag} Hamad palm farm`})).toHaveCount(1, {timeout: 20000});
  await C.selectOption('#placeSel', {label: `${tag} Hamad palm farm`});
  await C.fill('#st-text', 'I found him behind the date shed at 9:10 pm. The ambulance went past the gate in the dark.'); await C.click('#st-add');
  await expect(C.locator('#stList .st')).toHaveCount(1, {timeout: 20000});
  await C.click('#run'); await expect(C.locator('#res .ev').first()).toBeVisible({timeout: 120000});
  await expect(C.locator('#res .ev').first()).toContainText('date shed');
  await expect(C.locator('#res .acc').first()).toContainText(`verified by ${tag} Hamad palm farm`);
  await expect(C.locator('#res')).toContainText('Petrol station on the truck road');
  await expect(C.locator('#res')).toContainText('someone should stand at the petrol station');   // the place's own lesson, retrieved
  await C.fill('#lesson', 'Say "east gate" first: the driver did not know the farm had two gates.'); await C.click('#lessonGo');
  await expect(C.locator('#lessonMsg')).toContainText('Sent to the owner');
  await F.reload(); await expect(F.locator('#nh-memn')).toHaveText('(1)', {timeout: 30000});
  await F.click('#nh-mem'); await F.locator('[data-mem]', {hasText: 'two gates'}).locator('[data-ok]').click();
  await expect(F.locator('[data-mem]', {hasText: 'two gates'})).toContainText('public');
  // clean up: the place (with its memory) and the rehearsal
  await F.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
    const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); await sb.from('places').delete().eq('id', place.id); });
  for (const c of [fc, cc]) await c.close();
});
