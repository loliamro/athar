// The interactive demo, as a judge plays it: no account, no friend, no farmer, no trip, no QR code. It runs the real
// screens against an on-device stand-in, never talks to the real database, survives a refresh, and leaving it puts
// the person's own Athar back exactly as it was.
import {test, expect} from '@playwright/test';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'one size: a long single journey'));
test.setTimeout(240_000);
test.use({actionTimeout: 15000});

test('the whole journey in demo mode, with nothing sent to the real database', async ({page}) => {
  // someone's own Athar, before the demo
  await page.goto('/index.html?nosplash');
  await page.evaluate(() => { localStorage.setItem('athar.lang', 'en'); localStorage.setItem('athar.bio', 'my real bio'); });
  await page.reload();
  await page.goto('/index.html?nosplash&demo=1');                                            // its button left the welcome screen (one demo button now: app/demo-mode); the link stays
  await page.waitForFunction(() => window.ATHAR_DEMO && ATHAR_DEMO.on);
  const leaks = []; page.on('request', r => { if (/supabase\.co/.test(r.url())) leaks.push(r.url()); });
  expect(await page.evaluate(() => localStorage.getItem('athar.bio'))).toBeNull();          // set aside, not mixed in

  // 1. onboarding with a prepared identity
  await page.click('#si-next');
  await expect(page.locator('#si-name')).toHaveValue('Guest judge');
  await page.click('#si-next');
  await expect(page.locator('.si-clue')).toBeVisible({timeout: 20000});
  await page.click('[data-si-go="look"]');
  await expect(page.locator('.dg')).toContainText('DEMO');

  // 2-3. stories: example accounts, then your own story in your own circle
  await page.evaluate(() => ATHAR_MODE.set('com'));   // stories live in Community
  await expect(page.locator('#tr-strip .sr-c')).toHaveCount(21);
  await page.click('#tr-strip [data-sr="me"]');
  await page.click('#cm-demo');
  await expect(page.locator('#cm-edit')).toBeVisible();
  await page.click('#cm-go');
  await expect(page.locator('.cm')).toHaveCount(0);                                         // the camera closes; nothing stays over the home
  await expect(page.locator('#tr-strip [data-sr="ex:hamdan.liwa"]')).toBeVisible();
  await expect(page.locator('#tr-strip .sr-c.mine.new')).toHaveCount(1, {timeout: 15000});

  // 4-6. the case: invite, a scripted friend joins, evidence shown both ways
  await page.evaluate(() => { show('walk'); document.getElementById('v-walk').scrollTop = 0; });
  await page.locator('#story-home [data-obj-go]').first().click();
  await expect(page.locator('#toast')).toContainText('Salem (demo friend) opened your link', {timeout: 15000});
  await page.evaluate(() => storyOpen());
  await expect(page.locator('.cs-p')).toHaveCount(5);
  await page.locator('.cs-do [data-show-all]').click();
  await expect(page.locator('#toast')).toContainText('Salem showed you his evidence', {timeout: 15000});
  await page.evaluate(() => storyRefresh());
  await expect(page.locator('.cs-p.cleared')).toHaveCount(2, {timeout: 15000});               // his alibis stay on his half
  await page.locator('[data-cs-joinbtn]').click();                                              // the Missing Half: slide the halves together
  await expect(page.locator('.cs-p.cleared')).toHaveCount(4, {timeout: 15000});
  await expect(page.locator('.cs-reveal')).toContainText('One is on neither');
  // What changed? inside the case: one thing was added to the scene; finding it ties it to the one suspect without an alibi
  const who = +(await page.locator('[data-cs-scene]').getAttribute('data-who'));
  await page.locator('[data-cs-scene]').click();
  await page.locator('#wc-c').scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.querySelector('#wc-c').width > 300);
  const bx = await page.locator('#wc-c').boundingBox(), px = [.22, .7, .45, .78, .3][who - 1], py = [.74, .66, .8, .72, .62][who - 1];
  await page.mouse.click(bx.x + bx.width * px, bx.y + bx.height * py);
  await expect(page.locator('#wc-fb')).toContainText('belongs to');
  await page.locator('.wc .btn.clay').click();
  await expect(page.locator('.cs-reveal')).toContainText('belongs to their trade');
  await expect(page.locator('.cs-main[data-accuse]')).toHaveCount(1);                           // now the action is the accusation

  // 7. hints get more helpful; a wrong accusation says whose evidence clears; the right one solves it
  const sid = await page.evaluate(() => ATHAR_DEMO_STATE.get().sessions[0].id);
  for (let i = 0; i < 3; i++) await page.evaluate(s => NASIB.storyHint(s), sid);
  expect(await page.evaluate(() => ATHAR_DEMO_STATE.get().msgs.filter(m => m.user_id === 'demo-companion').length)).toBe(2);
  expect(await page.evaluate(s => NASIB.storyAccuse(s, 1), sid)).toMatchObject({ok: false, cleared_by: 'partner'});
  await page.evaluate(() => storyOpen());
  page.once('dialog', d => d.accept());
  await page.locator('.cs-do [data-accuse]').click();
  await expect(page.locator('#toast')).toContainText('It was', {timeout: 15000});

  // 9. the farmer gives evidence and takes a request
  await page.evaluate(() => { closeSheet(); ATHAR_GUIDE.go(4); }); await page.click('#dg-do');
  await page.click('.dg-asks [data-q="1"]'); await page.click('.dg-asks [data-q="3"]');
  expect(await page.evaluate(() => ATHAR_DEMO_STATE.get().items.some(i => i.key === 'demo.photo'))).toBe(true);

  // 10. the scanner's demo-only button; the real Seal check runs on this phone
  await page.evaluate(() => { closeSheet(); openScan(); });
  await page.click('#dg-sim');
  await expect(page.locator('#sheet-in .big')).toContainText('+30', {timeout: 20000});
  await expect(page.locator('#sheet-in')).toContainText('Seal checked by Athar');

  // 11-12. the ending, bury your half, a stranger finds it; dig up someone else's
  await page.evaluate(() => { closeSheet(); storyRefresh(); });
  await page.evaluate(() => storyOpen());
  await page.locator('[data-st-choose][data-c="bury"]').first().click();
  await expect(page.locator('#toast')).toContainText('changed someone’s investigation', {timeout: 30000});
  await page.evaluate(id => NASIB.storyDig(id), 'demo-farm-liwa');
  expect(await page.evaluate(() => ATHAR_DEMO_STATE.get().items.some(i => i.key === 'found'))).toBe(true);

  // 14. the owner's side of the same visit
  await page.evaluate(() => { closeSheet(); ATHAR_GUIDE.go(7); }); await page.click('#dg-do');
  await expect(page.locator('.dg-owner')).toContainText('1 kg Khalas dates');
  await page.locator('[data-sell]').first().click();
  await expect(page.locator('.dg-stats')).toContainText('AED 45');
  await page.click('#dg-redeem');
  await expect(page.locator('#toast')).toContainText('Reward confirmed');

  // 15. the film, from the journey
  await page.evaluate(() => { closeSheet(); athaRewind(); });
  await page.click('#rw-quiet', {timeout: 30000});
  for (let i = 0; i < 10 && !(await page.locator('.rw-stage.final').count()); i++) await page.click('#rw-skip');
  await expect(page.locator('.rw-stage.final')).toBeVisible();
  await page.click('#rw-x');

  // a refresh keeps the demo where it was
  await page.reload();
  await page.waitForFunction(() => window.ATHAR_DEMO_STATE);
  expect(await page.evaluate(() => ATHAR_DEMO_STATE.get().sessions[0].status)).toBe('closed');
  expect(leaks).toEqual([]);                                                                 // nothing reached the real database

  // leaving puts the person's own Athar back
  await page.evaluate(() => ATHAR_DEMO.leave());
  await page.waitForFunction(() => localStorage.getItem('athar.demo') === null);
  expect(await page.evaluate(() => localStorage.getItem('athar.bio'))).toBe('my real bio');
});
