// Added 24 December 2026: a shop owner registers alone, starting from the main app, against the real server.
// The test shop is removed at the end. A second phone tries to take it over and must be refused.
import {test, expect} from '@playwright/test';
const tag = 'T' + Date.now().toString(36).slice(-5), SH = process.env.ATHAR_SHOTS;
const PHOTO = 'docs/partnerships/khairat-house/photos/fresh-produce.jpg';
const openMain = async (p, lang) => { await p.goto('/index.html?nosplash'); await p.evaluate(l => { localStorage.setItem('athar.lang', l); localStorage.setItem('athar.onboarded', '1'); sessionStorage.setItem('athar.notif', '1'); }, lang); await p.reload(); await p.click('#si-skip', {timeout: 5000}).catch(() => {}); };

for (const lang of ['en', 'ar']) test(`the main app leads to Athar for Business, and back (${lang})`, async ({page}) => {
  await openMain(page, lang);
  await page.evaluate(() => show('atlas'));
  await expect(page.locator('#reg-biz button')).toContainText(lang === 'ar' ? 'سجّل محلك في أثر' : 'Register your business');
  await page.evaluate(() => show('me'));
  const b = page.locator('#me-biz'); await b.scrollIntoViewIfNeeded(); await expect(b).toBeVisible(); await expect(b).toContainText(lang === 'ar' ? 'سجّله بنفسك' : 'Register it yourself');
  if (SH) await page.screenshot({path: `${SH}/biz-menu-${lang}-${page.viewportSize().width}.png`});
  await b.click(); await expect(page).toHaveURL(/app\/business\.html$/);
  await expect(page.locator('#v-setup h1')).toHaveText(lang === 'ar' ? 'سجّل مكانك' : 'Set up your place');          // same language as the app
  await expect(page.locator('#s-area option')).toHaveCount(8);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  if (SH) await page.screenshot({path: `${SH}/biz-setup-${lang}-${page.viewportSize().width}.png`, fullPage: true});
  await page.click('#b-home a'); await expect(page).toHaveURL(/index\.html/);
});

test('an owner registers alone, edits the business with a photo, and only that phone can change it', async ({browser}, info) => {
  test.skip(info.project.name !== 'phone-390', 'runs once: it writes to the shared database');
  const cs = []; const phone = async o => { const c = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, ...o}); cs.push(c); return c.newPage(); };
  const P = await phone({geolocation: {latitude: 23.655, longitude: 53.705, accuracy: 20}, permissions: ['geolocation']}); let id = null;
  try {
    await openMain(P, 'en'); await P.evaluate(() => show('me')); await P.click('#me-biz');
    await P.fill('#s-name', `${tag} Test bakery`); await P.selectOption('#s-cat', 'Shop');
    await P.click('#s-loc'); await expect(P.locator('#s-area')).toHaveValue('madinat', {timeout: 15000});                // the area follows the location
    await P.click('#s-go'); await expect(P.locator('#seal-qr svg')).toBeVisible();
    await expect(P.locator('#nh-next')).toContainText('Add your photos', {timeout: 30000}); id = await P.evaluate(() => place.id);
    const pub = await P.evaluate(() => place.pub);
    await P.click('#nh-go');
    await P.fill('#pf-name', `${tag} Test bakery 2`); await P.fill('#pf-ar', 'مخبز للاختبار'); await P.fill('#pf-about', 'Bread <b>baked</b> here.'); await P.fill('#pf-hours', 'Every day, 6 am to 9 pm');
    await P.setInputFiles('#pf-file', PHOTO); await expect(P.locator('#pf-ph img')).toHaveCount(1);
    await P.setInputFiles('#pf-file', {name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a photo')}); await expect(P.locator('#toast')).toContainText('could not be opened');
    await P.click('#pf-rwadd'); await P.locator('#pf-rw [data-k=name]').fill('A loaf'); await P.locator('#pf-rw [data-k=cost]').fill('200');
    if (SH) { await P.locator('#sheet .in').evaluate(e => e.scrollTop = 420); await P.screenshot({path: `${SH}/biz-edit.png`}); }
    await P.click('#pf-save'); await expect(P.locator('#toast')).toContainText('Saved', {timeout: 15000}); await expect(P.locator('#p-name')).toHaveText(`${tag} Test bakery 2`);
    if (SH) { await P.waitForTimeout(2600); await P.screenshot({path: `${SH}/biz-dash.png`, fullPage: true}); }
    // emergency details and the profile share one record: saving one keeps the other
    await P.click('#nh-twin'); await P.fill('#nh-meet', 'At the front door'); await P.click('#nh-tsave'); await expect(P.locator('#sheet')).not.toHaveClass(/on/);
    const row = await P.evaluate(async () => (await NASIB.myPlaces()).find(p => p.id === place.id));
    expect(row).toMatchObject({name: `${tag} Test bakery 2`, name_ar: 'مخبز للاختبار', kind: 'Shop', region: 'madinat', lat: 23.655, lon: 53.705, pub});
    expect(row.twin.meet).toBe('At the front door'); expect(row.twin.profile.photos[0].length).toBeLessThan(120000); expect(row.twin.profile.hours).toContain('6 am');
    // coming back through the app opens the dashboard, with the same Seal and the reward
    await P.click('#b-home a'); await P.waitForFunction(() => typeof show === 'function' && document.readyState === 'complete'); await P.evaluate(() => show('me')); await P.click('#me-biz'); await expect(P.locator('#p-name')).toHaveText(`${tag} Test bakery 2`, {timeout: 15000});
    expect(await P.evaluate(() => [place.id, place.pub, place.rewards[0].name])).toEqual([id, pub, 'A loaf']);
    // a visitor scans the live code: the server accepts it and the visitor sees what the owner wrote, as plain text
    const V = await phone(); await openMain(V, 'en'); const code = await P.evaluate(() => ATHAR.makeSeal(place, privateKey, getDrop()));
    await V.evaluate(async c => { openSheet('<div></div>'); await handleCode(c); }, code);
    await expect(V.locator('#sheet-in')).toContainText('Seal checked by Athar', {timeout: 20000}); await expect(V.locator('#biz-here')).toContainText('Bread <b>baked</b> here.'); await expect(V.locator('#biz-here img')).toHaveCount(1);
    if (SH) await V.screenshot({path: `${SH}/biz-scan.png`});
    // the visitor's phone cannot rename the shop, replace its key, change its profile or delete it
    const tried = await V.evaluate(async id => { const out = []; try { await NASIB.registerPlace({id, name: 'Stolen', pub: 'x'}); out.push('renamed'); } catch (e) { out.push(e.message); }
      try { await NASIB.saveTwin(id, {profile: {about: 'Stolen'}}); out.push('changed'); } catch { out.push('refused'); }
      const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4'); const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}});
      await sb.from('places').update({name: 'Stolen', pub: 'x'}).eq('id', id); await sb.from('places').delete().eq('id', id); return out; }, id);
    expect(tried).toEqual(['This place is registered from another phone.', 'refused']);
    const after = await P.evaluate(async () => (await NASIB.myPlaces()).find(p => p.id === place.id)); expect(after).toMatchObject({name: `${tag} Test bakery 2`, pub}); expect(after.twin.profile.about).toContain('baked');
    // and the private key cannot be read out of the owner's phone
    expect(await P.evaluate(async () => { try { await crypto.subtle.exportKey('jwk', privateKey); return 'exported'; } catch { return 'locked'; } })).toBe('locked');
  } finally {
    if (id) await P.evaluate(async id => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); await sb.from('places').delete().eq('id', id); }, id).catch(() => {});
    for (const c of cs) await c.close();
  }
});
