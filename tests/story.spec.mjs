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
test.use({actionTimeout: 15000, launchOptions: {args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']}});   // a fake microphone for the farm's voice welcome   // a tap that cannot happen fails in 15 s instead of waiting for the whole test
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
    const farmId = await farm.evaluate(() => place.id);
    // the farmer as host: a voice welcome, and an experience with a price and a time
    await farm.click('#nh-story');
    await farm.click('#hv-rec'); await farm.waitForTimeout(1500); await farm.click('#hv-rec');
    await expect(farm.locator('#hv-st')).toContainText('Saved', {timeout: 20000});
    await farm.evaluate(() => closeSheet());
    await farm.click('#nh-menu');
    const it = farm.locator('.nh-item').first();
    await it.locator('[data-k=name]').fill('Morning at the palms with the farmer'); await it.locator('[data-k=aed]').fill('60');
    await it.locator('[data-k=when]').fill('Fri–Sat, 7–10 am'); await it.locator('[data-k=kind]').selectOption('experience');
    await farm.click('#nh-save');
    await expect(farm.locator('#toast')).toContainText('Saved');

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
    // the case: who took the star charts? Lena's evidence clears two suspects; Mariam's clears two others
    await expect(B.locator('.st-top h3')).toContainText('Who took the star charts?', {timeout: 20000});
    await expect(B.locator('.cs-scene')).toContainText('The box under the palms is empty');   // one scene, one sentence
    await expect(B.locator('.cs-p')).toHaveCount(5);
    await expect(B.locator('.cs-goal')).toContainText(`${tag} Mariam holds the other two`);
    await expect(B.locator('.cs-p.cleared')).toHaveCount(2);
    await expect(B.locator('.cs-do .btn')).toHaveCount(1);                                        // one main action
    await expect(B.locator('.cs-do .btn')).toContainText(`Show my evidence to ${tag} Mariam`);
    await expect(B.locator('[data-accuse]')).toHaveCount(0);          // no guessing before both halves are in

    // Mariam's home now says the same case, from her side
    await home(A);
    await expect(objective(A)).toContainText('Who took the star charts?', {timeout: 20000});
    await expect(objective(A)).toContainText('Open the case');
    await expect(objective(A).locator('.st-steps .now')).toHaveText('Investigate');

    // nobody has the full story: each holds different evidence, and nobody can read who did it
    const evOf = p => p.evaluate(() => NASIB.storyMe().then(m => m.items.filter(i => i.mine && i.key.startsWith('ev.')).map(i => i.data.suspect)));
    const [aEv, bEv] = [await evOf(A), await evOf(B)];
    expect(aEv.length).toBe(2); expect(bEv.length).toBe(2);
    expect(aEv.filter(x => bEv.includes(x))).toEqual([]);
    expect(await raw(A, async sb => (await sb.from('story_secrets').select('*')).data)).toEqual([]);
    expect(await raw(A, async sb => (await sb.from('story_players').select('*')).data.length)).toBe(1);
    const culprit = [1, 2, 3, 4, 5].find(n => !aEv.includes(n) && !bEv.includes(n));

    // Lena shows all her evidence in one tap; Mariam's line-up leaves one suspect
    await B.locator('.cs-do [data-show-all]').click();
    await home(A);
    await expect(objective(A)).toContainText('SHOWED YOU THEIR CLUE', {timeout: 20000});
    await expect(objective(A)).toContainText('Find who did it');
    await go(A);
    await expect(A.locator('.cs-p.open')).toHaveCount(1, {timeout: 15000});
    await expect(A.locator('.cs-do [data-accuse]')).toHaveCount(1);                               // the one left is the action
    // tapping a face shows that person, and only that person
    await A.locator('.cs-p.cleared').first().click();
    await expect(A.locator('[data-cs-card]:visible')).toHaveCount(1);
    await expect(A.locator('[data-cs-card]:visible')).toContainText('clears them');
    // the companion reads the case as it stands, and never names who did it
    await A.locator('.cs-more > summary').click();
    await A.locator('.cs-comp > summary').click();
    await A.locator('.cs-q').nth(2).locator('summary').click();
    await expect(A.locator('.cs-q').nth(2)).toContainText('Nothing. One person has no alibi');
    await A.locator('.cs-q').nth(1).locator('summary').click();
    await expect(A.locator('.cs-q').nth(1)).toContainText('Your evidence gives');
    await expect(A.locator('.cs-goal')).toContainText('has no alibi');
    await A.evaluate(() => { closeSheet(); show('evidence'); });
    await expect(A.locator('#evidence .ev-pin small').first()).toContainText(`${tag} Lena`);
    await expect(A.locator('#evidence .ev-q')).toContainText('Who took the star charts?');
    await A.locator('#evidence .ev-q').click();
    if (!await A.locator('#sheet-in .cs-more').evaluate(d => d.open)) await A.locator('#sheet-in .cs-more > summary').click();   // talk lives in the fold
    await A.fill('#sheet-in .st-say input', 'Only one of them has no alibi. Shall we accuse?');
    await A.locator('[data-st-say]').click();
    await sync(B);
    await expect(B.locator('.st-talk')).toContainText('Shall we accuse', {timeout: 15000});

    // a wrong accusation says whose evidence clears that suspect; a hint helps; the right one solves it
    const wrong = await A.evaluate(([id, n]) => NASIB.storyAccuse(id, n), [await A.evaluate(() => NASIB.storyMe().then(m => m.sessions[0].id)), aEv[0]]);
    expect(wrong).toMatchObject({ok: false, cleared_by: 'you'});
    await sync(A);
    await A.locator('[data-st-hint]').click();
    await expect(A.locator('.st-q .st-doc')).toContainText('suspect list', {timeout: 15000});
    A.once('dialog', d => d.accept());
    await expect(A.locator('.cs-do [data-accuse]')).toHaveAttribute('data-who', String(culprit));
    await A.locator('.cs-do [data-accuse]').click();
    await expect(A.locator('#toast')).toContainText('It was', {timeout: 15000});
    const solved = await A.evaluate(() => NASIB.storyMe().then(m => m.items.find(i => i.key === 'case.solved')));
    expect(solved.data.culprit).toBe(culprit);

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
    await expect(objective(A).locator('.st-u.u-story')).toContainText('a different ending for each of you');
    await expect(objective(A).locator('.st-u.u-grains')).toContainText('+30');
    await expect(objective(A).locator('.st-u.u-host')).toContainText('A box of Khalas packed the old way');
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
    // the owner's voice welcome: only for people who came in person
    expect(await A.evaluate(p => NASIB.storyVoice(p), farmId)).toMatch(/^data:audio/);
    await expect(A.locator('.hv-play:visible').first()).toBeVisible();
    // an experience can be booked from Discover, and the farm receives the request
    await A.evaluate(() => { closeSheet(); show('atlas'); });
    await A.locator(`[data-book="${farmId}"]`).first().click();
    await expect(A.locator('#toast')).toContainText('Sent', {timeout: 15000});
    await A.evaluate(() => show('walk')); await go(A);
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
    // share: the story camera, a photo from the gallery, the Red filter really changes it, then words, and it is on the profile
    await p.click('.nav [data-go="post"]');
    await p.setInputFiles('#cm-lib', 'assets/photo-plain/palm-grove.jpg');
    await expect(p.locator('#cm-f [data-f]')).toHaveCount(5);
    const avg = () => p.evaluate(() => { const d = ATHAR_CAM.compose().getContext('2d').getImageData(40, 900, 300, 300).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4 * 97) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } return [r, g, b]; });
    const before = await avg();
    await p.click('#cm-f [data-f="red"]');
    const after = await avg();
    expect(after[0] / after[1]).toBeGreaterThan(before[0] / before[1] * 1.15);        // the photograph is redrawn in vermilion
    await p.click('#cm-post');
    await p.fill('#po-text', `${tag} the oasis from the dune`); await p.click('#po-go');
    await expect(p.locator('#toast')).toContainText('Shared');
    // the profile: posts first; edit name, bio and picture
    // the masthead shows a round picture: initials until there is a photo
    await expect(p.locator('#v-walk .mast .me-av i')).toHaveText(/^\S{1,2}$/);
    await p.click('#v-walk .mast .me-av');
    await expect(p.locator('#me-posts [data-mypost]')).toHaveCount(1);
    await p.click('#me-edit');
    await p.fill('#pe-name', `${tag} Hessa K`); await p.fill('#pe-bio', 'Weekends in Liwa.');
    await p.setInputFiles('#pe-pic', 'assets/photo-plain/falcon.jpg');
    await p.click('#pe-save');
    await expect(p.locator('#me-head h2')).toHaveText(`${tag} Hessa K`, {timeout: 15000});
    await expect(p.locator('#me-head .pbio')).toHaveText('Weekends in Liwa.');
    await expect(p.locator('#me-pic')).toHaveAttribute('style', /blob:/, {timeout: 10000});
    for (const v of ['walk', 'evidence', 'people', 'atlas']) await expect(p.locator(`#v-${v} .mast .me-av`)).toHaveClass(/\bph\b/);   // the photo, in every masthead
    expect(await p.evaluate(() => NASIB.profile.name)).toBe(`${tag} Hessa K`);
    await p.click('[data-ptab="myst"]'); await expect(p.locator('#me-myst')).toContainText('INVESTIGATING NOW');
    await p.click('[data-ptab="story"]'); await expect(p.locator('#me-story')).toContainText('The Weaver');
    await p.click('[data-ptab="posts"]');
    // What the sand remembers: a film of real activity only, no sound until asked, ending in a poster
    await p.click('[data-rewind]');
    await expect(p.locator('#rw-go')).toBeVisible({timeout: 30000});
    await p.click('#rw-quiet');
    await expect(p.locator('.rw-name')).toHaveText(`${tag} Hessa K`, {timeout: 10000});
    await p.click('#rw-skip');
    await expect(p.locator('.rw-cap')).toContainText('1 moment you kept');                 // the one photo shared above
    for (let i = 0; i < 6 && !(await p.locator('#rw-poster').count()); i++) await p.click('#rw-skip');
    await expect(p.locator('#rw-poster')).toBeVisible();
    await expect(p.locator('#rw-share')).toBeVisible();
    await p.click('#rw-x');
    await expect(p.locator('.rw')).toHaveCount(0);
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
