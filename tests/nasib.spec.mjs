// لك نصيب end to end against the real shared database (Supabase). Every person is a separate browser context
// with its own storage, like separate phones: Visitor A at the farm, Visitor B far away, a stranger, two businesses.
// Nothing passes between them except through the server. The test removes its own places and profiles at the end.
import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

test.describe.configure({mode: 'serial'});
test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'runs once: it writes to the shared database'));
test.setTimeout(900_000);

const photo = {name: 'farm.png', mimeType: 'image/png', buffer: readFileSync('assets/icons-app/icon-192.png')};
const tag = 'T' + Date.now().toString(36).slice(-5);

async function phone(browser) { const c = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true}); return [c, await c.newPage()]; }
async function visitor(browser, name, extra = '') {
  const [c, p] = await phone(browser);
  await p.goto('/index.html?nosplash' + extra);
  await p.evaluate(() => { localStorage.setItem('athar.onboarded', '1'); localStorage.setItem('athar.lang', 'en'); sessionStorage.setItem('athar.notif', '1'); });
  await p.reload();
  await p.evaluate(() => { ATHAR_MODE.set('com'); show('people'); });      // لك نصيب lives under People
  await expect(p.locator('#nb-name')).toBeVisible({timeout: 30000});
  await p.fill('#nb-name', name); await p.click('#nb-go');
  await expect(p.locator('.nb-acts')).toBeVisible({timeout: 30000});
  return [c, p];
}
async function business(browser, name) {
  const [c, p] = await phone(browser);
  await p.goto('/app/business.html');
  await p.fill('#s-name', name); await p.click('#s-go');
  await expect(p.locator('#nh-req')).toBeVisible({timeout: 30000});
  return [c, p];
}
const sealCode = p => p.evaluate(() => ATHAR.makeSeal(place, privateKey, getDrop()));
async function scan(p, code) { await p.evaluate(async code => { openSheet('<div></div>'); await handleCode(code); }, code); }
const refresh = p => p.evaluate(() => nasibRefresh());

test('A visits a farm, B takes a piece of it from far away, the farmer fulfils it, both see the outcome', async ({browser}) => {
  // the farm joins Athar and says what people can ask for
  const [fc, farm] = await business(browser, `${tag} Saeed date farm`);
  await farm.click('#nh-menu');
  const rows = farm.locator('.nh-item');
  await rows.nth(0).locator('[data-k=name]').fill('1 kg Khalas dates'); await rows.nth(0).locator('[data-k=aed]').fill('45');
  await farm.click('#nh-add');
  await rows.nth(1).locator('[data-k=name]').fill('Barhi palm #9, one season'); await rows.nth(1).locator('[data-k=aed]').fill('150'); await rows.nth(1).locator('[data-k=kind]').selectOption('adopt');
  await farm.fill('#nh-ar', 'مزرعة سعيد'); await farm.click('#nh-save');
  await expect(farm.locator('#toast')).toContainText('Saved');
  const [mc, mirfa] = await business(browser, `${tag} Mirfa corniche cafe`);
  await mirfa.click('#nh-menu'); await mirfa.selectOption('#nh-reg', 'mirfa'); await mirfa.click('#nh-save');

  // Visitor A (Mariam) and Visitor B (Lena) become each other's people through an invite link
  const [ac, A] = await visitor(browser, `${tag} Mariam`);
  const code = await A.evaluate(() => NASIB.profile.code);
  const [bc, B] = await visitor(browser, `${tag} Lena`, '&join=' + code);
  await expect(B.locator('#toast')).toContainText(`${tag} Mariam is one of your people`);
  const [sc, S] = await visitor(browser, `${tag} Stranger`);

  // A stands at the farm: the Seal is checked by the server, then A sends the moment to Lena only
  await scan(A, await sealCode(farm));
  await expect(A.locator('#sheet-in .big')).toBeVisible();
  await expect(A.locator('#nb-to [data-to]')).toHaveCount(1);
  await A.setInputFiles('#nb-photo', photo);
  await A.fill('#nb-mtext', 'At the farm. What should I bring you?');
  await A.click('#nb-share');
  await expect(A.locator('#toast')).toContainText('Sent to your people');

  // B, far away, sees it, picks dates for Mariam, buries a surprise for her there, and promises to come back together
  await refresh(B);
  await expect(B.locator('.nb-m')).toHaveCount(1, {timeout: 20000});
  await expect(B.locator('.nb-m img')).toHaveAttribute('src', /moments/);
  await B.click('.nb-m');
  await expect(B.locator('.nb-cap')).toContainText('At the farm. What should I bring you?');
  await B.click('#nb-tabs [data-nt="pick"]');
  await B.locator('#nb-pane [data-item]', {hasText: 'Khalas'}).click();
  await B.selectOption('#nb-qty', '2'); await B.fill('#nb-text', 'For Mama');
  await B.click('#nb-send');
  await expect(B.locator('.nb-thread')).toContainText('picked: 1 kg Khalas dates × 2');
  await B.click('#nb-tabs [data-nt="bury"]'); await B.fill('#nb-text', 'Walk to the third row and look up.'); await B.click('#nb-send');
  await expect(B.locator('.nb-thread')).toContainText('buried something for you');
  await B.click('#nb-tabs [data-nt="together"]'); await B.locator('#nb-season [data-s="summer"]').click(); await B.fill('#nb-text', 'Rutab at dawn'); await B.click('#nb-send');
  await expect(B.locator('.nb-thread')).toContainText('wants to come back with you in summer');

  // the stranger sees none of it, and cannot fake a visit or a moment
  const leak = await S.evaluate(async () => {
    const m = await NASIB.moments(), a = await NASIB.asks();
    const sb = await (await import('https://esm.sh/@supabase/supabase-js@2.45.4')).createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}});
    const v = await sb.from('visits').insert({user_id: NASIB.me, place_id: (await NASIB.places())[0].id, win: 1, season: 'winter'});
    const mo = await sb.from('moments').insert({place_id: (await NASIB.places())[0].id, text: 'fake'});
    return {moments: m.length, asks: a.length, visitErr: !!v.error, momentErr: !!mo.error};
  });
  expect(leak).toEqual({moments: 0, asks: 0, visitErr: true, momentErr: true});
  // B cannot answer the farm's request for the farm
  const hijack = await B.evaluate(async () => { const a = (await NASIB.asks()).find(x => x.kind === 'pick'); try { await NASIB.hostAnswer(a.id, 'fulfilled', 'x', 1); return 'allowed'; } catch (e) { return e.message; } });
  expect(hijack).toContain('not your request');

  // the farmer gets the request, accepts it, then hands it over and records the payment
  await farm.click('#nh-req');
  const req = farm.locator('[data-ask]').first();
  await expect(req).toContainText('1 kg Khalas dates × 2');
  await expect(req).toContainText(`${tag} Lena for ${tag} Mariam`);
  await expect(farm.locator('[data-ask]')).toHaveCount(1);                       // the buried words and the promise are private
  await req.locator('[data-st="accepted"]').click();
  await expect(farm.locator('[data-ask]').first()).toContainText('Accepted');
  const answers = ['Packed with a ribbon, Mariam has it', '90'];
  farm.on('dialog', d => d.accept(answers.shift()));
  await farm.locator('[data-ask] [data-st="fulfilled"]').first().click();
  await expect(farm.locator('[data-ask]').first()).toContainText('paid AED 90');

  // A sees the outcome and opens Lena's surprise, because A is standing there
  await A.evaluate(() => closeSheet()); await refresh(A);
  await expect(A.locator('.nb-row', {hasText: 'Khalas'})).toContainText('PACKED WITH A RIBBON', {timeout: 20000});
  await A.locator('[data-buried]').first().click();
  await expect(A.locator('.nb-open')).toContainText('Walk to the third row and look up.');
  await expect(A.locator('.nb-row', {hasText: 'COME BACK TOGETHER'})).toContainText('in Summer');
  // B sees it is done, and confirms it reached them
  await refresh(B); await B.evaluate(() => closeSheet()); await B.click('.nb-m');
  await expect(B.locator('.nb-thread')).toContainText('DONE · Packed with a ribbon');
  await B.locator('[data-got]').click();
  await expect(B.locator('.nb-thread')).toContainText('RECEIVED', {timeout: 15000});

  // the season comes: the farm posts the harvest, and both of them see it as a reason to come back
  await farm.evaluate(() => closeSheet());
  await farm.click('#nh-up'); await farm.locator('#nh-k [data-k="harvest"]').click();
  await farm.fill('#nh-t', `${tag} Khalas harvest starts next week. Come at dawn.`); await farm.click('#nh-post');
  await expect(farm.locator('#toast')).toContainText('Posted');
  for (const p of [A, B]) { await p.evaluate(() => closeSheet()); await refresh(p); await expect(p.locator('.nb-harvest')).toContainText('Khalas harvest starts next week', {timeout: 20000}); }

  // ورّث أثرك: A starts an Athar at the farm bound for Mirfa; B carries it on only by really going to Mirfa
  const mirfaId = await mirfa.evaluate(() => place.id);
  // a visit is counted once per 30-second Seal window: wait for the next one, as a real second visit would be
  await A.evaluate(() => new Promise(r => setTimeout(r, ATHAR.WINDOW_MS - (Date.now() % ATHAR.WINDOW_MS) + 800)));
  await scan(A, await sealCode(farm));
  await A.click('[data-leave="relay"]');
  await A.fill('#nb-rt', `${tag} From Liwa to the sea`); await A.fill('#nb-rw', 'Dates from Saeed');
  await A.selectOption('#nb-rn', mirfaId); await A.click('#nb-rgo');
  await expect(A.locator('#sheet-in h3')).toContainText('From Liwa to the sea');
  const early = await B.evaluate(async id => { const r = (await NASIB.relaysWaitingAt([id]))[0]; if (!r) return 'no relay waiting'; try { await NASIB.passRelay(r.id, 'cheat', (await NASIB.places()).find(p => p.id !== id).id); return 'allowed'; } catch (e) { return e.message; } }, mirfaId);
  expect(early).toMatch(/waits at another place|choose another place/);
  await scan(B, await sealCode(mirfa));
  await B.click('[data-leave="relay"]');
  const farmId = await farm.evaluate(() => place.id);
  const relayBox = B.locator('.nb-relay', {hasText: 'From Liwa to the sea'});
  await relayBox.locator('[data-rw]').fill('Sea air for the dates'); await relayBox.locator('[data-rn]').selectOption(farmId);
  await relayBox.locator('[data-pass]').click();
  await expect(B.locator('#sheet-in'), await B.locator('#toast').textContent()).toContainText('2 stops, 2 people, 2 places', {timeout: 15000});

  // نسيج الظفرة: the three verified visits are threads in the public tapestry
  const threads = await A.evaluate(() => NASIB.tapestry().then(t => t.length));
  expect(threads).toBeGreaterThanOrEqual(3);

  // what Athar brought the farm, from real records only
  await farm.click('#nh-met');
  const m = await farm.evaluate(() => NASIB.metrics(place.id));
  expect(m).toMatchObject({visits: 2, visitors: 1, moments_shared: 1, people_reached: 1, requests: 1, fulfilled: 1, confirmed_sales: 1, new_customers: 1});
  expect(Number(m.sales_aed)).toBe(90);

  // clean up: the test's places (with their visits, moments and requests) and profiles
  for (const p of [farm, mirfa]) await p.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
    const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); await sb.from('places').delete().eq('id', place.id); });
  for (const p of [A, B, S]) await p.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
    const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); await sb.from('profiles').delete().eq('id', NASIB.me); });
  for (const c of [fc, mc, ac, bc, sc]) await c.close();
});
