// النصف الآخر end to end against the real shared database, played the way a person plays it: from the one
// objective Athar shows, never by knowing where things are. Separate browser contexts are separate phones:
// a farm that says yes to the story, two friends, and a stranger who comes later.
// Checks that a new player reaches a clue in three screens, that an invitation link starts the chapter at once,
// that nobody can read what is not theirs, that every state has one obvious next action, and that it all goes on.
// Removes everything it created, even when it fails.
import {test, expect} from '@playwright/test';

test.describe.configure({mode: 'serial'});
test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'runs once: it writes to the shared database'));
test.setTimeout(900_000);
test.use({actionTimeout: 15000});   // a tap that cannot happen fails in 15 s instead of waiting for the whole test
const tag = 'S' + Date.now().toString(36).slice(-5);

async function phone(browser) { const c = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true}); return [c, await c.newPage()]; }
// a new player through the opening: curiosity, name, first clue
async function newPlayer(browser, name, url = '/index.html', extra = '') {
  const [c, p] = await phone(browser);
  await p.goto(url + (url.includes('?') ? '&' : '?') + 'nosplash' + extra);
  await p.evaluate(() => localStorage.setItem('athar.lang', 'en'));
  await expect(p.locator('.intro.si')).toContainText('Nobody has the full story.');
  await p.click('#si-next');
  await p.fill('#si-name', name); await p.click('#si-next');
  await expect(p.locator('.si-clue')).toContainText('YOUR FIRST CLUE', {timeout: 30000});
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
const sync = p => p.evaluate(() => storyRefresh());
const objective = p => p.locator('#story-home .st-obj');
async function home(p) { await p.evaluate(() => { closeSheet(); show('walk'); }); await sync(p); }
async function go(p) { await p.locator('#story-home [data-obj-go]').first().click(); }
const raw = (p, f) => p.evaluate(async f => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
  const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); return (new Function('sb', 'return (' + f + ')(sb)'))(sb); }, f.toString());
const piece = (p, k) => p.evaluate(k => NASIB.storyMe().then(m => m.items.find(i => i.key === k).data), k);

test('play it as a person would: a clue, a link to a friend, solve, meet at the farm, choose, spring, a stranger', async ({browser}) => {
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

    // ---------- Mariam: three screens to her first clue ----------
    const [ac, A] = await newPlayer(browser, `${tag} Mariam`, '/index.html', '&local=1'); ctx.push(ac); people.push(A);
    await A.click('[data-si-go="look"]');
    await expect(objective(A)).toContainText('Your friends hold the other half', {timeout: 20000});
    // she has been to the farm; "Change my piece" lets the matcher on her phone suggest one from it (optional)
    await scan(A, await sealCode(farm));
    await expect(A.locator('#sheet-in .big')).toBeVisible();
    await A.evaluate(() => { closeSheet(); const s = store('mytraces'); s.farm = [{id: 'x1', text: 'First rutab of the season, straight from the palm', t: Date.now(), sealed: true}]; save('mytraces', s); });
    await A.evaluate(() => storyOpen());
    await A.locator('.st-fold', {hasText: 'Your piece'}).locator('summary').click();
    await A.click('#st-change');
    await expect(A.locator('#st-take')).toBeVisible({timeout: 240000});
    expect(await A.locator('.st-ai.done h3').textContent()).toBe('The Farmer');
    await A.click('#st-take');
    await expect(A.locator('.st-fold', {hasText: 'Your piece'})).toContainText('The Farmer', {timeout: 20000});

    // her one objective: invite a friend. The link is all it takes.
    await home(A);
    await A.evaluate(() => { Object.defineProperty(navigator, 'share', {value: undefined, configurable: true}); navigator.clipboard.writeText = t => { window.__sent = t; return Promise.resolve(); }; });
    await go(A);
    await expect(A.locator('#toast')).toContainText('Link copied');
    const link = (await A.evaluate(() => window.__sent)).match(/\?join=\S+/)[0];
    expect(link).toContain('&play=1&with=farmer');

    // ---------- Lena opens the link: a different clue, and the chapter has already started ----------
    const [bc, B] = await newPlayer(browser, `${tag} Lena`, '/index.html' + link); ctx.push(bc); people.push(B);
    await expect(B.locator('.si-missing')).toContainText(`${tag} Mariam has it, and your chapter has started`);
    const bRole = await B.evaluate(() => NASIB.storyMe().then(m => m.player.role));
    expect(bRole).not.toBe('farmer');
    await B.click('[data-si-go="story"]');
    await expect(B.locator('.st-top h3')).toContainText('Where did the box sleep the first night?', {timeout: 20000});
    await expect(B.locator('.st-step').first()).toContainText('Your clue');
    await expect(B.locator('.st-wait')).toContainText(`Ask ${tag} Mariam`);
    await expect(B.locator('.st-means').first()).toContainText('Your number is the palm');
    await expect(B.locator('.st-missing')).toContainText(`Missing: the row. ${tag} Mariam has it.`);

    // Mariam's home now says the same chapter, from her side
    await home(A);
    await expect(objective(A)).toContainText('Where did the box sleep the first night?', {timeout: 20000});
    await expect(objective(A)).toContainText('Compare clues');
    await expect(objective(A).locator('.st-steps .now')).toHaveText('Investigate');
    await expect(objective(A)).toContainText('The box that slept among the palms');

    // nobody has the full story: each sees only their own clue, and nobody can read the answer
    const [aItems, bItems] = await Promise.all([A, B].map(p => p.evaluate(() => NASIB.storyMe().then(m => m.items.filter(i => i.mine).map(i => i.key)))));
    expect(aItems).toContain('piece.farmer'); expect(aItems).not.toContain('piece.' + bRole);
    expect(bItems).toContain('piece.' + bRole); expect(bItems).not.toContain('piece.farmer');
    expect(await raw(A, async sb => (await sb.from('story_secrets').select('*')).data)).toEqual([]);
    expect(await raw(A, async sb => (await sb.from('story_players').select('*')).data.length)).toBe(1);

    // Lena shows her clue; Mariam's objective changes to "answer"
    await B.locator('[data-st-show]').first().click();
    await expect(B.locator('.st-shared').first()).toBeVisible({timeout: 15000});
    await home(A);
    await expect(objective(A)).toContainText('SHOWED YOU THEIR CLUE', {timeout: 20000});
    await go(A);
    await expect(A.locator('.st-focus .st-from').first()).toContainText(`${tag} Lena`);
    await A.locator('[data-st-join-go]').click();
    await expect(A.locator('.st-joined')).toContainText('THE TWO HALVES, TOGETHER', {timeout: 10000});
    await expect(A.locator('.st-joined')).toContainText('ROW'); await expect(A.locator('.st-joined')).toContainText('PALM');
    await A.evaluate(() => { closeSheet(); show('evidence'); });
    await expect(A.locator('#evidence .ev-pin').first()).toBeVisible();
    await expect(A.locator('#evidence')).toContainText('SHOWN TO YOU BY FRIENDS');
    await expect(A.locator('#evidence .ev-pin small').first()).toContainText(`${tag} Lena`);
    await expect(A.locator('#evidence .ev-q')).toContainText('Where did the box sleep');
    await A.locator('#evidence .ev-q').click();
    await A.fill('#sheet-in .st-say input', 'Mine says to trust one of your two numbers. Which hand is first on yours?');
    await A.locator('[data-st-say]').click();
    await sync(B);
    await expect(B.locator('.st-talk')).toContainText('Which hand is first', {timeout: 15000});

    // a wrong answer says something does not fit; a hint helps without giving it away; the right answer unlocks
    const pa = await piece(A, 'piece.farmer'), pb = await piece(B, 'piece.' + bRole);
    // one number each, said plainly: Mariam's half is the row, Lena's half is the palm
    expect(pa.what).toBe('row'); expect(pb.what).toBe('palm');
    const row = pa.value, palm = pb.value;
    await A.locator('.st-ans select').nth(0).selectOption(String(row === 9 ? 2 : row + 1)); await A.locator('.st-ans select').nth(1).selectOption(String(palm));
    await A.locator('[data-st-answer]').click();
    await expect(A.locator('#toast')).toContainText('Not there');
    await expect(A.locator('.st-top .st-kick')).toContainText('SOMETHING DOES NOT FIT YET', {timeout: 15000});
    await A.locator('[data-st-hint]').click();
    await expect(A.locator('.st-q .st-doc')).toContainText('Your clue is the row', {timeout: 15000});
    await A.locator('.st-ans select').nth(0).selectOption(String(row));
    await A.locator('[data-st-answer]').click();
    await expect(A.locator('#toast')).toContainText('That is where it slept');

    // solved: each is shown something only they can see, and chooses
    await home(A);
    await expect(objective(A)).toContainText('You unlocked something only you can see', {timeout: 15000});
    await go(A);
    await expect(A.locator('.st-secret:visible')).toContainText('Don’t tell the sea people');
    await A.locator('[data-st-choose][data-c="keep"]').click();
    await home(B); await go(B);
    await B.locator('[data-st-choose][data-c="share"]').click();

    // the next part is at the farm, explained: why, what, who, what you earn, when
    await home(A);
    await expect(objective(A)).toContainText(`Meet ${tag} Lena at ${tag} Saeed date farm`, {timeout: 15000});
    await expect(objective(A).locator('.st-u.story')).toContainText('a different ending for each of you');
    await expect(objective(A).locator('.st-u.grains')).toContainText('+30');
    await expect(objective(A).locator('.st-u.host')).toContainText('A box of Khalas packed the old way');
    await expect(objective(A).locator('.st-why')).toContainText(`${tag} Saeed date farm`);
    await A.evaluate(() => show('atlas'));
    await expect(A.locator('#discover .di-card.next')).toContainText('YOUR NEXT CHAPTER IS HERE');
    await A.evaluate(() => show('walk'));
    await go(A);
    const visit = A.locator('.st-visit');
    for (const w of ['Why here', 'What you find', 'Who comes', 'What you earn', 'When']) await expect(visit).toContainText(w);
    await expect(visit).toContainText('30 grains');
    await A.locator('[data-st-meet]').click();
    await expect(A.locator('#toast')).toContainText(`Waiting for ${tag} Lena`);
    // Lena arrives and scans the Seal: both move on, each to something different
    await scan(B, await sealCode(farm));
    await expect(B.locator('.st-sealnote')).toContainText('met here', {timeout: 20000});
    await home(A); await home(B);
    await expect(objective(A)).toContainText('Choose what happens to your half', {timeout: 20000});
    await go(A); await go(B);
    await expect(A.locator('.st-reunion:visible')).toContainText('Count the rows from the well', {timeout: 20000});
    for (const p of [A, B]) await expect(p.locator('.st-keeper:visible')).toContainText('My grandfather counted the rows');
    await expect(A.locator('.st-reunion:visible')).toContainText('You kept your second line');
    await expect(B.locator('.st-reunion:visible')).toContainText('They did not show it to you');
    // the farm's offer is optional; asking reaches the farm as a real request
    await A.locator('[data-st-order]').click();
    await expect(A.locator('#toast')).toContainText('Sent to the place');
    await farm.click('#nh-req');
    await expect(farm.locator('#sheet-in')).toContainText('A box of Khalas packed the old way', {timeout: 15000});
    await farm.evaluate(() => closeSheet());
    // Mariam buries her half at the farm; Lena gives hers to Mariam. Their stories go different ways.
    await A.locator('[data-st-choose][data-c="bury"]').click();
    await B.locator('[data-st-choose][data-c="give"]').click();
    await home(A);
    await expect(objective(A)).toContainText('Share what you found', {timeout: 15000});
    await expect(objective(A).locator('.st-steps .now')).toHaveText('Share');
    await A.locator('#story-home [data-obj-go="noshare"]').click();
    await home(B); await B.locator('#story-home [data-obj-go="noshare"]').click();
    const aKeys = await A.evaluate(() => NASIB.storyMe().then(m => m.items.map(i => i.key)));
    expect(aKeys).toEqual(expect.arrayContaining(['after.bury', 'given']));

    // ---------- a stranger scans the same farm and digs up Mariam's half ----------
    const [sc, S] = await newPlayer(browser, `${tag} Stranger`); ctx.push(sc); people.push(S);
    await S.click('[data-si-go="look"]');
    await scan(S, await sealCode(farm));
    await expect(S.locator('.st-sealnote')).toContainText('dug up someone else’s half', {timeout: 20000});
    const sItems = await S.evaluate(() => NASIB.storyMe().then(m => m.items));
    expect(sItems.map(i => i.key)).toContain('found');
    expect(JSON.stringify(sItems)).not.toContain(`${tag} Mariam`);

    // ---------- spring: the farm says pollination has started; the objective changes for those who finished ----------
    await farm.click('#nh-story');
    await farm.check('#hs-spring');
    await farm.fill('#hs-sw', 'We climb at 7 in the morning, before it gets hot. Ask for Saeed.');
    await farm.click('#hs-save');
    await expect(farm.locator('#toast')).toContainText('Saved');
    await home(A);
    await expect(objective(A)).toContainText('Spring has started at a farm', {timeout: 20000});
    await expect(objective(A)).toContainText(`Open spring with ${tag} Lena`);
    await go(A);
    await home(B);
    await expect(objective(B)).toContainText(`${tag} Mariam has the other half`, {timeout: 20000});
    await go(B);   // "Play with Mariam"
    await expect(B.locator('.st-names:visible')).toBeVisible({timeout: 20000});
    await home(A); await go(A);
    await expect(A.locator('.st-drawing:visible')).toBeVisible({timeout: 20000});
    const aSp = await A.evaluate(() => NASIB.storyMe().then(m => m.items.filter(i => i.key.startsWith('spring.')).map(i => i.key)));
    expect(aSp).toEqual(expect.arrayContaining(['spring.sketch', 'spring.buried_found', 'spring.kept_line', 'spring.two']));
    expect(aSp).not.toContain('spring.names');
    const marked = (await piece(A, 'spring.sketch')).marked, palms = (await piece(B, 'spring.names')).palms;
    await A.locator(`[data-sp-answer][data-palm="${palms[marked % 4]}"]`).click();
    await expect(A.locator('#toast')).toContainText('Not that one');
    await A.locator(`[data-sp-answer][data-palm="${palms[marked - 1]}"]`).click();
    await expect(A.locator('#toast')).toContainText('That is the palm');
    await home(A);
    await expect(objective(A)).toContainText('Watch a farm pollinate its palms', {timeout: 15000});
    await go(A);
    await A.locator('[data-sp-end][data-apart="0"]').click();
    await expect(A.locator('.st-reunion:visible', {hasText: 'Pollination at'})).toContainText('The line you kept was right', {timeout: 20000});
    await expect(A.locator('.st-reunion:visible', {hasText: 'Pollination at'}).locator('.st-keeper:visible')).toContainText('We climb at 7');
    await home(B); await go(B);
    await B.locator('[data-sp-end][data-apart="1"]').click();
    await expect(B.locator('.st-doc:visible', {hasText: 'Spring, from where you are'})).toBeVisible({timeout: 20000});

    // the stranger link: Mariam opens spring with whoever dug up her half; neither ever sees a name
    await S.evaluate(() => NASIB.storyJoin('weaver', null, 'chosen'));     // the stranger has a piece of their own
    await home(A);
    await expect(objective(A)).toContainText('Share what you found', {timeout: 20000});
    await A.locator('#story-home [data-obj-go="noshare"]').click();
    await home(A);
    await expect(objective(A)).toContainText('the one who found your half', {timeout: 20000});
    await go(A);
    await home(S);
    await expect(objective(S)).toContainText('the one who left the half you found has the other half', {timeout: 20000});
    expect(await S.locator('body').textContent()).not.toContain(`${tag} Mariam`);
    await go(S);
    await home(A);
    expect(await A.locator('body').textContent()).not.toContain(`${tag} Stranger`);

    // what the story brought the farm, from real records only
    const m = await farm.evaluate(() => NASIB.hostStoryMetrics(place.id));
    expect(m).toMatchObject({chapters: 1, together: 1, people_in_person: 2, spring_in_person: 1, spring_chapters: 2, buried_here: 1, found_here: 1, product_requests: 1});

    // emergencies stay outside the game: 998 on every main screen, and Emergency one tap from Me
    for (const v of ['walk', 'evidence', 'people', 'atlas', 'me']) { await A.evaluate(v => show(v), v); await expect(A.locator(`#v-${v} a[href="tel:998"]`)).toBeVisible(); }
    await expect(A.locator('#v-me .menu-em')).toHaveAttribute('href', 'emergency.html');
  } finally {
    for (const p of places) await p.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); await sb.from('places').delete().eq('id', place.id); }).catch(() => {});
    for (const p of people) await p.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); if (NASIB.me) await sb.from('profiles').delete().eq('id', NASIB.me); }).catch(() => {});
    for (const c of ctx) await c.close();
  }
});

test('a new player reaches their first clue in three screens, and rewards explain themselves', async ({browser}) => {
  const [c, p] = await phone(browser);
  try {
    const t0 = Date.now();
    await p.goto('/index.html?nosplash'); await p.evaluate(() => localStorage.setItem('athar.lang', 'en'));
    await expect(p.locator('.intro.si')).toContainText('Nobody has the full story.');
    await expect(p.locator('#notif')).toBeHidden();
    await p.click('#si-next');
    await p.click('#si-next');
    await expect(p.locator('#toast')).toContainText('Add your name');
    await p.fill('#si-name', `${tag} Hessa`); await p.click('#si-next');
    await expect(p.locator('.si-clue')).toContainText('You carry', {timeout: 30000});
    console.log(`first clue after ${((Date.now() - t0) / 1000).toFixed(1)} s and 3 taps plus a name (automated, not a person)`);
    await expect(p.locator('.si-moves .btn').first()).toContainText('Send the other half to a friend');
    // an optional different piece, without leaving the screen
    await p.click('#si-change'); await p.click('[data-si-role="weaver"]');
    await expect(p.locator('.si-clue h4')).toContainText('Moza', {timeout: 20000});
    await p.click('[data-si-go="look"]');
    await expect(p.locator('#story-home .st-obj .btn[data-obj-go]')).toHaveCount(1);     // one main action on the home
    await expect(p.locator('#story-home .st-obj')).toContainText('Invite a friend');
    // share: a photo from the gallery, the Red filter really changes it, words, and it is on the profile
    await p.click('.nav [data-go="post"]');
    await p.setInputFiles('#cap-lib', 'assets/photo-plain/palm-grove.jpg');
    await expect(p.locator('#cap-f [data-f]')).toHaveCount(5);
    const avg = () => p.evaluate(() => { const c = document.getElementById('cap-cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4 * 97) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } return [r, g, b]; });
    const before = await avg();
    await p.click('#cap-f [data-f="red"]');
    const after = await avg();
    expect(after[0] / after[1]).toBeGreaterThan(before[0] / before[1] * 1.15);        // the photograph is redrawn in vermilion
    await p.fill('#po-text', `${tag} the oasis from the dune`); await p.click('#po-go');
    await expect(p.locator('#toast')).toContainText('Shared');
    // the profile: posts first; edit name, bio and picture
    await p.click('#v-walk .me-chip');
    await expect(p.locator('#me-posts [data-mypost]')).toHaveCount(1);
    await p.click('#me-edit');
    await p.fill('#pe-name', `${tag} Hessa K`); await p.fill('#pe-bio', 'Weekends in Liwa.');
    await p.setInputFiles('#pe-pic', 'assets/photo-plain/falcon.jpg');
    await p.click('#pe-save');
    await expect(p.locator('#me-head h2')).toHaveText(`${tag} Hessa K`, {timeout: 15000});
    await expect(p.locator('#me-head .pbio')).toHaveText('Weekends in Liwa.');
    await expect(p.locator('#me-pic')).toHaveAttribute('style', /blob:/, {timeout: 10000});
    expect(await p.evaluate(() => NASIB.profile.name)).toBe(`${tag} Hessa K`);
    await p.click('[data-ptab="myst"]'); await expect(p.locator('#me-myst')).toContainText('INVESTIGATING NOW');
    await p.click('[data-ptab="story"]'); await expect(p.locator('#me-story')).toContainText('The Weaver');
    await p.click('[data-ptab="posts"]');
    // rewards: what grains are, how to earn, where to spend, how to redeem (already on Me)
    await expect(p.locator('#me-head .st-char')).toContainText('The Weaver');
    await p.click('#v-me .menu-list [data-go="pouch"]');
    for (const w of ['How you earn them', 'Where you spend them', 'How to redeem', '+30', 'Story and grains are separate']) await expect(p.locator('#sheet-in')).toContainText(w);
    await p.evaluate(() => closeSheet());
    // "How to play" is there when wanted, and never comes back on its own
    await p.evaluate(() => storyIntro('how'));
    for (const w of ['Discover', 'Connect', 'Solve', 'Unlock']) await expect(p.locator('.si-how')).toContainText(w);
    await p.click('#si-ok');
    await p.reload(); await p.waitForTimeout(1500);
    await expect(p.locator('.intro.si')).toHaveCount(0);
  } finally {
    await p.evaluate(async () => { const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2.45.4');
      const sb = createClient(window.ATHAR_NASIB.url, window.ATHAR_NASIB.key, {auth: {storageKey: 'athar.nasib.auth'}}); if (NASIB.me) await sb.from('profiles').delete().eq('id', NASIB.me); }).catch(() => {});
    await c.close();
  }
});
