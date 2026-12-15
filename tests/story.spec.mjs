// النصف الآخر end to end against the real shared database. Separate browser contexts are separate phones:
// a farm that says yes to the story, two friends who each carry a different piece, and a stranger who comes later.
// Checks that nobody can read what is not theirs, that each person receives something different, that the
// chapter needs both people (and, for the full version, both at the place), and that it all goes on afterwards.
// Removes everything it created, even when it fails.
import {test, expect} from '@playwright/test';

test.describe.configure({mode: 'serial'});
test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'runs once: it writes to the shared database'));
test.setTimeout(900_000);
const tag = 'S' + Date.now().toString(36).slice(-5);

async function phone(browser) { const c = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true}); return [c, await c.newPage()]; }
async function visitor(browser, name, extra = '') {
  const [c, p] = await phone(browser);
  await p.goto('/index.html?nosplash' + extra);
  await p.evaluate(() => { localStorage.setItem('athar.onboarded', '1'); localStorage.setItem('athar.lang', 'en'); sessionStorage.setItem('athar.notif', '1'); });
  await p.reload();
  await expect(p.locator('#nb-name')).toBeVisible({timeout: 30000});
  await p.fill('#nb-name', name); await p.click('#nb-go');
  await expect(p.locator('.nb-acts')).toBeVisible({timeout: 30000});
  return [c, p];
}
async function business(browser, name) {
  const [c, p] = await phone(browser);
  await p.goto('/app/business.html');
  await p.fill('#s-name', name); await p.click('#s-go');
  await expect(p.locator('#nh-story')).toBeVisible({timeout: 30000});
  return [c, p];
}
const sealCode = p => p.evaluate(() => ATHAR.makeSeal(place, privateKey, getDrop()));
async function scan(p, code) { await p.evaluate(async code => { openSheet('<div></div>'); await handleCode(code); }, code); }
const storyRefresh = p => p.evaluate(() => storyRefresh());
const raw = (p, f) => p.evaluate(async f => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
  const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); return (new Function('sb', 'return (' + f + ')(sb)'))(sb); }, f.toString());

test('two friends, two different halves, one farm: the story only moves when both bring their piece', async ({browser}) => {
  const ctx = [], people = [], places = [];
  try {
    // the farm says yes, in its own words, with an optional offer
    const [fc, farm] = await business(browser, `${tag} Saeed date farm`); ctx.push(fc); places.push(farm);
    await farm.click('#nh-story');
    await farm.check('#hs-on');
    await farm.fill('#hs-frag', 'My grandfather counted the rows from the well too. Ask me and I will show you.');
    await farm.fill('#hs-prod', 'A box of Khalas packed the old way'); await farm.fill('#hs-aed', '60');
    await farm.click('#hs-save');
    await expect(farm.locator('#nh-ston')).toHaveText('(on)', {timeout: 15000});
    const farmId = await farm.evaluate(() => place.id);

    // Mariam and Lena are each other's people
    const [ac, A] = await visitor(browser, `${tag} Mariam`, '&local=1'); ctx.push(ac); people.push(A);
    const code = await A.evaluate(() => NASIB.profile.code);
    const [bc, B] = await visitor(browser, `${tag} Lena`, '&join=' + code); ctx.push(bc); people.push(B);
    await expect(B.locator('#toast')).toContainText(`${tag} Mariam is one of your people`);

    // the first five seconds: the line is on the home page
    await expect(A.locator('#story-home')).toContainText('Nobody has the full story.');
    await expect(A.locator('#story-home')).toContainText('ما أحد عنده القصة كاملة');

    // Mariam has been to the farm; the matcher on her phone reads that (nothing leaves the phone) and offers a piece
    await scan(A, await sealCode(farm));
    await expect(A.locator('#sheet-in .big')).toBeVisible();
    await A.evaluate(() => closeSheet());
    await A.evaluate(() => { const s = store('mytraces'); s.farm = [{id: 'x1', text: 'First rutab of the season, straight from the palm', t: Date.now(), sealed: true}]; save('mytraces', s); });
    await A.click('#story-home');
    await expect(A.locator('#st-take')).toBeVisible({timeout: 240000});
    const matched = await A.locator('.st-ai.done h3').textContent();
    expect(matched).toBe('The Farmer');
    await expect(A.locator('.st-ai.done')).toContainText('Because of');
    await A.click('#st-take');
    await expect(A.locator('.st-top h3')).toContainText('The Farmer', {timeout: 20000});
    await expect(A.locator('.st-doc')).toContainText('Obaid hid the box');

    // Lena chooses hers herself
    await B.click('#story-home');
    await B.locator('[data-st-pick="navigator"]').click();
    await expect(B.locator('.st-top h3')).toContainText('The Navigator', {timeout: 20000});

    // Mariam sees Lena holds a different piece, and opens a chapter with her
    await storyRefresh(A);
    await expect(A.locator('.st-partner')).toContainText(`${tag} Lena`, {timeout: 20000});
    await A.locator('[data-st-invite]').click();
    await expect(A.locator('.st-sess')).toContainText('Waiting for them to accept', {timeout: 20000});
    await storyRefresh(B);
    await expect(B.locator('.st-sess')).toContainText('thinks their piece fits yours', {timeout: 20000});
    await B.locator('[data-st-accept][data-yes="1"]').click();
    await expect(B.locator('.st-log')).toBeVisible({timeout: 20000});          // the Navigator's piece is a log
    await storyRefresh(A);
    await expect(A.locator('.st-tally').first()).toBeVisible({timeout: 20000}); // the Farmer's is a harvest tally

    // nobody has the full story: each sees only their own piece, and nobody can read the answer
    const [aItems, bItems] = await Promise.all([A, B].map(p => p.evaluate(() => NASIB.storyMe().then(m => m.items.map(i => i.key)))));
    expect(aItems).toContain('piece.farmer'); expect(aItems).not.toContain('piece.navigator');
    expect(bItems).toContain('piece.navigator'); expect(bItems).not.toContain('piece.farmer');
    expect(await raw(A, async sb => (await sb.from('story_secrets').select('*')).data)).toEqual([]);
    expect(await raw(A, async sb => (await sb.from('story_players').select('*')).data.length)).toBe(1);
    expect(await raw(A, async sb => (await sb.from('story_choices').select('*')).data)).toEqual([]);

    // the two halves only make sense together: work out the answer from both pieces
    const piece = (p, k) => p.evaluate(k => NASIB.storyMe().then(m => m.items.find(i => i.key === k).data), k);
    const pa = await piece(A, 'piece.farmer'), pb = await piece(B, 'piece.navigator');
    const row = pb.rule === 'first' ? pa.first : pa.second, palm = pa.rule === 'first' ? pb.first : pb.second;
    expect(pa.what).toBe('row'); expect(pb.what).toBe('palm');

    // Lena shows her piece to Mariam; Mariam talks it through
    await B.locator('.st-log [data-st-show]').click();
    await expect(B.locator('.st-log .st-shared')).toBeVisible({timeout: 15000});
    await storyRefresh(A);
    await expect(A.locator('.st-log .st-from')).toContainText(`${tag} Lena`, {timeout: 15000});
    await A.fill(`.st-say input`, 'My tally says the scratched count is the one to trust for yours.');
    await A.locator('[data-st-say]').click();
    await storyRefresh(B);
    await expect(B.locator('.st-talk')).toContainText('scratched count', {timeout: 15000});

    // a wrong answer is counted, the right one moves the story for both
    const wrong = row === 9 ? 2 : row + 1;
    await A.locator('.st-ans select').nth(0).selectOption(String(wrong)); await A.locator('.st-ans select').nth(1).selectOption(String(palm));
    await A.locator('[data-st-answer]').click();
    await expect(A.locator('#toast')).toContainText('Not there');
    await A.locator('.st-ans select').nth(0).selectOption(String(row));
    await A.locator('[data-st-answer]').click();
    await expect(A.locator('#toast')).toContainText('That is where it slept');
    await expect(A.locator('.st-secret')).toContainText('Don’t tell the sea people', {timeout: 15000});
    await storyRefresh(B);
    await expect(B.locator('.st-secret')).toContainText('two lamps', {timeout: 15000});

    // a private choice each: Mariam keeps her second line, Lena shows hers
    await A.locator('[data-st-choose][data-c="keep"]').click();
    await expect(A.locator('[data-st-meet]')).toBeVisible({timeout: 15000});
    await B.locator('[data-st-choose][data-c="share"]').click();
    await storyRefresh(A);
    await expect(A.locator('.st-secret', {hasText: 'two lamps'})).toBeVisible({timeout: 15000});   // Lena's line, shown to her
    expect(await A.locator('.st-secret').count()).toBe(2);
    await storyRefresh(B);
    expect(await B.locator('.st-secret').count()).toBe(1);                                          // Mariam's stayed hers

    // the next part is at the farm: one seal is not enough
    await A.locator('[data-st-meet]').click();
    await expect(A.locator('#toast')).toContainText(`Waiting for ${tag} Lena`);
    // Lena arrives and seals it: the reunion happens for both, each receives something different
    await scan(B, await sealCode(farm));
    await expect(B.locator('.st-sealnote')).toContainText('met here', {timeout: 20000});
    await storyRefresh(A); await storyRefresh(B);
    await A.evaluate(() => storyOpen()); await B.evaluate(() => storyOpen());
    await expect(A.locator('.st-reunion')).toContainText('count the rows from the well', {timeout: 20000});
    await expect(B.locator('.st-reunion')).toContainText('Rashid never saw', {timeout: 20000});
    for (const p of [A, B]) await expect(p.locator('.st-keeper')).toContainText('My grandfather counted the rows');
    await expect(A.locator('.st-reunion')).toContainText('You kept your second line');
    await expect(B.locator('.st-reunion')).toContainText('They did not show it to you');

    // the farm's offer is optional, and when someone asks, the farm sees a real request
    await A.locator('[data-st-order]').click();
    await expect(A.locator('#toast')).toContainText('Sent to the place');
    await farm.click('#nh-req');
    await expect(farm.locator('#sheet-in')).toContainText('A box of Khalas packed the old way', {timeout: 15000});
    await farm.evaluate(() => closeSheet());

    // what each does with their half: Mariam buries hers at the farm, Lena gives hers to Mariam
    await A.locator('[data-st-choose][data-c="bury"]').click();
    await expect(A.locator('.st-doc', {hasText: 'What you left'})).toContainText('You buried your half', {timeout: 15000});
    await B.locator('[data-st-choose][data-c="give"]').click();
    await expect(B.locator('.st-doc', {hasText: 'What you left'})).toContainText('You gave your half away', {timeout: 15000});
    await storyRefresh(A);
    await expect(A.locator('.st-doc', {hasText: 'gave you their half'})).toBeVisible({timeout: 15000});
    await expect(A.locator('.st-sess-h')).toContainText('CHAPTER CLOSED');

    // weeks later, a stranger seals the same farm and digs up Mariam's half: their story begins with hers
    const [sc, S] = await visitor(browser, `${tag} Stranger`); ctx.push(sc); people.push(S);
    await scan(S, await sealCode(farm));
    await expect(S.locator('.st-sealnote')).toContainText('dug up someone else’s half', {timeout: 20000});
    const sItems = await S.evaluate(() => NASIB.storyMe().then(m => m.items));
    expect(sItems.map(i => i.key)).toEqual(['found']);
    expect(JSON.stringify(sItems)).not.toContain(`${tag} Mariam`);     // never who left it
    await storyRefresh(A);
    expect(await A.evaluate(() => NASIB.storyMe().then(m => m.items.some(i => i.key === 'was_found')))).toBe(true);

    // ---------- spring: the farm says pollination has started, and what each did in winter comes with them ----------
    await farm.click('#nh-story');
    await farm.check('#hs-spring');
    await farm.fill('#hs-sw', 'We climb at 7 in the morning, before it gets hot. Ask for Saeed.');
    await farm.click('#hs-save');
    await expect(farm.locator('#toast')).toContainText('Saved');
    // the stranger takes a piece, so the one who buried the half can reach them, without names
    await S.evaluate(() => closeSheet()); await S.click('#story-home');
    await S.locator('[data-st-pick="weaver"]').click();
    await expect(S.locator('.st-top h3')).toContainText('The Weaver', {timeout: 20000});
    await storyRefresh(A); await A.evaluate(() => storyOpen());
    await expect(A.locator('[data-sp-invite]')).toHaveCount(1, {timeout: 20000});
    await expect(A.locator('.st-partner', {hasText: 'The one who dug up your half'})).toBeVisible();
    await A.locator('[data-sp-invite]').click();
    await storyRefresh(B); await B.evaluate(() => storyOpen());
    await expect(B.locator('.st-sess', {hasText: 'asks you into spring'})).toBeVisible({timeout: 20000});
    await B.locator('.st-sess', {hasText: 'asks you into spring'}).locator('[data-st-accept][data-yes="1"]').click();
    await expect(B.locator('.st-names')).toBeVisible({timeout: 20000});
    await storyRefresh(A);
    await expect(A.locator('.st-sketch')).toBeVisible({timeout: 20000});
    // what came with each of them from winter: different papers
    const sp = p => p.evaluate(() => NASIB.storyMe().then(m => m.items.filter(i => i.key.startsWith('spring.')).map(i => i.key)));
    const [aSp, bSp] = [await sp(A), await sp(B)];
    expect(aSp).toEqual(expect.arrayContaining(['spring.sketch', 'spring.buried_found', 'spring.kept_line', 'spring.two']));
    expect(aSp).not.toContain('spring.names');
    expect(bSp).toEqual(expect.arrayContaining(['spring.names', 'spring.gave']));
    expect(bSp).not.toContain('spring.sketch'); expect(bSp).not.toContain('spring.kept_line');
    expect(await raw(A, async sb => (await sb.from('story_spring_secrets').select('*')).data)).toEqual([]);
    // the drawing and the names only answer it together
    const marked = (await piece(A, 'spring.sketch')).marked, palms = (await piece(B, 'spring.names')).palms;
    const answer = palms[marked - 1], wrongPalm = palms[marked % 4];
    await A.locator(`[data-sp-answer][data-palm="${wrongPalm}"]`).click();
    await expect(A.locator('#toast')).toContainText('Not that one');
    await A.locator(`[data-sp-answer][data-palm="${answer}"]`).click();
    await expect(A.locator('#toast')).toContainText('That is the palm');
    // Mariam is at the pollinating farm; Lena finishes from where she is
    await A.locator('[data-sp-end][data-apart="0"]').click();
    await expect(A.locator('.st-reunion', {hasText: 'Pollination at'})).toContainText('two lamps', {timeout: 20000});   // her kept line pays off
    await expect(A.locator('.st-reunion', {hasText: 'Pollination at'}).locator('.st-keeper')).toContainText('We climb at 7');
    await storyRefresh(B);
    B.once('dialog', d => d.accept());
    await B.locator('[data-sp-end][data-apart="1"]').click();
    await expect(B.locator('.st-doc', {hasText: 'Spring, from where you are'})).toBeVisible({timeout: 20000});
    await expect(B.locator('.st-spring .st-sess-h')).toContainText('SPRING CLOSED', {timeout: 20000});
    // the stranger link: Mariam opens spring with whoever dug up her half; neither sees a name
    await storyRefresh(A);
    await A.locator('[data-sp-link]').click();
    await storyRefresh(S); await S.evaluate(() => storyOpen());
    const inv = S.locator('.st-sess', {hasText: 'The one who left the half you found'});
    await expect(inv).toBeVisible({timeout: 20000});
    await inv.locator('[data-st-accept][data-yes="1"]').click();
    await expect(S.locator('.st-spring .st-sess-h')).toContainText('the one who left the half you found', {timeout: 20000});
    expect(await S.locator('#sheet-in').textContent()).not.toContain(`${tag} Mariam`);
    await storyRefresh(A);
    await expect(A.locator('.st-spring .st-sess-h', {hasText: 'the one who dug up your half'})).toBeVisible({timeout: 20000});
    expect(await A.locator('#sheet-in').textContent()).not.toContain(`${tag} Stranger`);

    // what the story brought the farm, from real records only
    const m = await farm.evaluate(() => NASIB.hostStoryMetrics(place.id));
    expect(m).toMatchObject({chapters: 1, together: 1, people_in_person: 2, spring_in_person: 1, spring_chapters: 2, buried_here: 1, found_here: 1, product_requests: 1});

    // real emergencies are never part of it: 998 is still one tap away on the home page
    await A.evaluate(() => closeSheet());
    await expect(A.locator('#v-walk a[href="tel:998"]')).toBeVisible();
  } finally {
    for (const p of places) await p.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); await sb.from('places').delete().eq('id', place.id); }).catch(() => {});
    for (const p of people) await p.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); await sb.from('profiles').delete().eq('id', NASIB.me); }).catch(() => {});
    for (const c of ctx) await c.close();
  }
});

test('the opening: the mystery, how it is played, a name, a character, then the first paper', async ({browser}) => {
  const [c, p] = await phone(browser);
  try {
    await p.goto('/index.html?nosplash');
    await p.evaluate(() => localStorage.setItem('athar.lang', 'en'));
    await p.reload();
    const intro = p.locator('.intro.si');
    await expect(intro).toContainText('Nobody has the full story.');
    await expect(intro).toContainText('FICTION');
    await expect(p.locator('#notif')).toBeHidden();                       // nothing covers the opening
    await p.click('#si-next');
    await expect(intro).toContainText('Your people carry the others');
    await expect(intro).toContainText('998 is on every screen');
    await p.click('#si-next');
    await p.click('#si-next');
    await expect(p.locator('#toast')).toContainText('Add your name');      // a name is needed
    await p.fill('#si-name', `${tag} Hessa`); await p.click('#si-next');
    await expect(p.locator('[data-si-char]')).toHaveCount(5, {timeout: 20000});
    await p.click('#si-next');
    await expect(p.locator('#toast')).toContainText('Choose one');
    await p.click('[data-si-char="weaver"]'); await p.click('#si-next');
    await expect(intro).toContainText('You carry The Weaver’s piece', {timeout: 20000});
    await p.click('[data-si-go="story"]');
    await expect(p.locator('.st-top h3')).toContainText('The Weaver', {timeout: 20000});
    await expect(p.locator('.st-doc')).toContainText('Moza wove the plan');
    // the server knows them by the name they chose, and their character is on their profile
    expect(await p.evaluate(() => NASIB.profile.name)).toBe(`${tag} Hessa`);
    await p.evaluate(() => closeSheet()); await p.click('.nav [data-view="me"]');
    await expect(p.locator('#me-head .st-char')).toContainText('The Weaver');
    await expect(p.locator('[data-ptab="story"]')).toHaveAttribute('aria-selected', 'true');
    // it does not come back on the next visit
    await p.reload(); await p.waitForTimeout(1500);
    await expect(p.locator('.intro.si')).toHaveCount(0);
  } finally {
    await p.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); if (NASIB.me) await sb.from('profiles').delete().eq('id', NASIB.me); }).catch(() => {});
    await c.close();
  }
});
