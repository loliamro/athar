// Your year in the sands: offered once, never forced again, always reachable from the home; the film is built from
// real activity only (photos, a Seal really scanned, its stamp), and credits its music. Live database; cleans up.
import {test, expect} from '@playwright/test';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'runs once: it writes to the shared database'));
test.setTimeout(240_000);
const tag = 'R' + Date.now().toString(36).slice(-5);

test('a year of real activity is offered once, can wait, and plays as a film with your stamps', async ({browser}) => {
  let farm, A;
  try {
    const fc = await browser.newContext({viewport: {width: 390, height: 844}}); farm = await fc.newPage();
    await farm.goto('/app/business.html'); await farm.fill('#s-name', `${tag} Test farm`); await farm.click('#s-go');
    await expect(farm.locator('#nh-story')).toBeVisible({timeout: 30000});
    const ac = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true}); A = await ac.newPage();
    await A.goto('/index.html?nosplash'); await A.evaluate(() => localStorage.setItem('athar.lang', 'en')); await A.reload();
    await A.click('#si-next'); await A.fill('#si-name', `${tag} Noura`); await A.click('#si-next');
    await expect(A.locator('.si-clue')).toBeVisible({timeout: 30000});
    await A.click('[data-si-go="look"]');
    // nothing to remember yet: no offer
    await A.evaluate(() => ATHAR_REWIND.offer());
    await A.waitForTimeout(1500);
    await expect(A.locator('.rw-offer')).toHaveCount(0);
    // a real year: two photographs and one Seal really scanned
    for (const ph of ['falcon.jpg', 'moreeb.jpg']) {
      await A.evaluate(() => ATHAR_MODE.set('com')).then(() => A.click('.nav [data-go="post"]')); await A.click('#cr-post'); await A.setInputFiles('#cm-lib', 'assets/photo-plain/' + ph);
      await A.click('#cm-go'); await A.fill('#po-text', 'A moment'); await A.evaluate(() => { document.querySelector('#toast').textContent = ''; }); await A.click('#po-go');   // the message of the previous post must not count
      await expect(A.locator('#toast')).toContainText('Shared');
    }
    const code = await farm.evaluate(() => ATHAR.makeSeal(place, privateKey, getDrop()));
    await A.evaluate(async c => { openSheet('<div></div>'); await handleCode(c); }, code);
    await expect(A.locator('#sheet-in .big')).toBeVisible({timeout: 20000});
    await A.evaluate(() => { closeSheet(); show('feed'); });   // the yearly film is offered in Community

    await A.evaluate(() => ATHAR_REWIND.offer());
    await expect(A.locator('.rw-offer')).toContainText('YOUR YEAR IN THE SANDS', {timeout: 20000});
    await expect(A.locator('.rw-offer')).toContainText(String(new Date().getFullYear()));
    await A.click('[data-rw-later]');
    await expect(A.locator('.rw-offer')).toHaveCount(0);
    await A.evaluate(() => ATHAR_REWIND.offer()); await A.waitForTimeout(1500);
    await expect(A.locator('.rw-offer')).toHaveCount(0);                                    // dismissed: not forced again
    await A.evaluate(() => ATHAR_REWIND.home());
    await expect(A.locator('#rw-home .rw-entry')).toBeVisible({timeout: 20000});           // but it stays on the home

    await A.click('#rw-home .rw-entry');
    await A.click('#rw-quiet', {timeout: 30000});
    const seen = [];
    for (let i = 0; i < 10 && !(await A.locator('.rw-stage.final').count()); i++) { seen.push(await A.locator('.rw').getAttribute('data-scene')); await A.click('#rw-skip'); }
    expect(seen).toEqual(expect.arrayContaining(['photos', 'journal', 'identity']));
    await expect(A.locator('.rw-credit')).toContainText('Kevin MacLeod');
    expect(await A.evaluate(() => localStorage.getItem('athar.rw.sound'))).toBe('0');       // the quiet choice is remembered
  } finally {
    if (farm) await farm.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4'); const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); await sb.from('places').delete().eq('id', place.id); }).catch(() => {});
    if (A) await A.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4'); const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); if (NASIB.me) await sb.from('profiles').delete().eq('id', NASIB.me); }).catch(() => {});
  }
});
