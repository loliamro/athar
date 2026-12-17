// Fading Traces against the live database, as three phones: Noura leaves a trace, her friend Salem sees it with the sand
// coming in, adds his side, and both keep the memory; Hind, who is not her friend, sees nothing. Cleans up after itself.
import {test, expect} from '@playwright/test';

test.describe.configure({mode: 'serial'});
test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'runs once: it writes to the shared database'));
test.setTimeout(240_000);
test.use({actionTimeout: 15000});
const tag = 'T' + Date.now().toString(36).slice(-5);

async function phone(browser, name) {
  const c = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true}); const p = await c.newPage();
  await p.goto('/index.html?nosplash'); await p.evaluate(() => localStorage.setItem('athar.lang', 'en')); await p.reload();
  await p.click('#si-skip');
  await p.evaluate(async n => { await NASIB.init(); await NASIB.setName(n); }, name);
  return [c, p];
}
async function shoot(p, photo) {
  await p.setInputFiles('#cm-lib', photo);
  await expect(p.locator('#cm-edit')).toBeVisible();
}

test('a trace for friends only, sand that comes in, a second side, and a memory both keep', async ({browser}) => {
  const ctx = [], people = [];
  try {
    const [ac, A] = await phone(browser, `${tag} Noura`); ctx.push(ac); people.push(A);
    const [bc, B] = await phone(browser, `${tag} Salem`); ctx.push(bc); people.push(B);
    const [cc, C] = await phone(browser, `${tag} Hind`); ctx.push(cc); people.push(C);
    const code = await A.evaluate(() => NASIB.profile.code);
    await B.evaluate(code => NASIB.addFriend(code), code);

    // Noura: her own circle comes first in the stories row; before she posts, it opens the camera
    await A.evaluate(() => ATHAR_TRACES.refresh());
    await expect(A.locator('#tr-strip .sr-c').first()).toHaveAttribute('data-sr', 'me');
    await expect(A.locator('#tr-strip .sr-c').first()).toContainText('Your story');
    await A.click('#tr-strip [data-sr="me"]');
    await shoot(A, 'assets/photo-plain/moreeb.jpg');
    await expect(A.locator('#cm-trace')).toContainText('Fading Trace');
    await A.click('#cm-trace');
    await expect(A.locator('#cm-pub')).toContainText('Only your friends see it');
    await A.fill('#cm-cap', `${tag} the dune at five`);
    await A.click('#cm-pgo');
    await expect(A.locator('#toast')).toContainText('The sand takes it back tomorrow', {timeout: 20000});
    await expect(A.locator('#tr-strip .sr-c.mine.new')).toHaveCount(1, {timeout: 15000});        // her ring is lit
    const tid = await A.evaluate(() => ATHAR_TRACES.list.find(t => t.mine).id);
    const left = await A.evaluate(() => (new Date(ATHAR_TRACES.list.find(t => t.mine).expires_at) - Date.now()) / 36e5);
    expect(left).toBeGreaterThan(23.5); expect(left).toBeLessThanOrEqual(24);         // the server set 24 hours

    // Salem, her friend, sees it; sand gathers at the edges and a button clears it
    const aId = await A.evaluate(() => NASIB.me);
    await B.evaluate(() => ATHAR_TRACES.refresh());
    await expect(B.locator(`#tr-strip [data-sr="u:${aId}"]`)).toBeVisible({timeout: 15000});
    await B.click(`#tr-strip [data-sr="u:${aId}"]`);
    await expect(B.locator('.sv')).toContainText(`${tag} the dune at five`);
    await expect(B.locator('.sv-who')).toContainText(`${tag} Noura`);
    await B.waitForFunction(() => { const c = document.querySelector('.sv-sand'); return c && c.width > 0; });
    const sandAt = await B.evaluate(() => { const c = document.querySelector('.sv-sand'), g = c.getContext('2d'); return [g.getImageData(2, Math.round(c.height / 2), 1, 1).data[3], g.getImageData(Math.round(c.width / 2), Math.round(c.height / 2), 1, 1).data[3]]; });
    expect(sandAt[0]).toBeGreaterThan(0); expect(sandAt[1]).toBe(0);                  // sand at the edge, the picture clear in the middle
    // he adds his side
    await B.click('[data-sv-side]');
    await shoot(B, 'assets/photo-plain/palm-grove.jpg');
    await expect(B.locator('#cm-trace')).toHaveText('Add my side');
    await B.click('#cm-trace'); await B.fill('#cm-cap', 'the same evening, from the farm'); await B.click('#cm-pgo');
    await expect(B.locator('#toast')).toContainText('Your side is on their trace', {timeout: 20000});

    // Hind is not her friend: nothing, not even by asking for it directly
    expect(await C.evaluate(() => NASIB.traceList().then(l => l.length))).toBe(0);
    expect(await C.evaluate(tid => NASIB.traceGet(tid), tid)).toBeNull();
    await expect(C.evaluate(tid => NASIB.traceAdd(tid, 'data:image/jpeg;base64,AA', 'x'), tid)).rejects.toThrow();

    // two sides, one picture; both choose to keep it
    await A.evaluate(() => ATHAR_TRACES.refresh());
    await expect(A.locator('#tr-strip .sr-c.mine')).toBeVisible();
    await A.waitForFunction(tid => (ATHAR_TRACES.list.find(t => t.id === tid) || {}).adds === 1, tid);
    await A.click('#tr-strip [data-sr="me"]');
    await A.click('[data-sv-open]');
    await expect(A.locator('.tr-stage.two img')).toHaveCount(2);
    await expect(A.locator('.tr-view')).toContainText('the same evening, from the farm');
    await A.click('[data-tr-keep]');
    await expect(A.locator('#toast')).toContainText('If they keep it too, it stays');
    await B.evaluate(() => ATHAR_TRACES.refresh());
    await B.waitForFunction(tid => (ATHAR_TRACES.list.find(t => t.id === tid) || {}).adds === 1, tid);
    await B.click(`#tr-strip [data-sr="u:${aId}"]`);
    await B.click('[data-sv-open]');
    await B.click('[data-tr-keep]');
    await expect(B.locator('#toast')).toContainText('Kept for the two of you');
    expect(await A.evaluate(tid => NASIB.traceGet(tid).then(t => !!t.kept_with), tid)).toBe(true);
  } finally {
    for (const p of people) await p.evaluate(async () => { for (const t of await NASIB.traceList()) if (t.mine) await NASIB.traceDelete(t.id); }).catch(() => {});
    for (const p of people) await p.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); if (NASIB.me) await sb.from('profiles').delete().eq('id', NASIB.me); }).catch(() => {});
    for (const c of ctx) await c.close();
  }
});
