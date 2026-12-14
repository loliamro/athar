// Athar voices: first-time visitor, keeper (business / family), visitor far away, visitor at the place, returning visitor.
// The browser runs with a fake microphone and camera (see playwright.config.mjs).
import {test, expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, rmSync, mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

async function fresh(page, url = '/index.html?nosplash') {
  await page.goto(url);
  await page.evaluate(async () => { localStorage.clear(); localStorage.setItem('athar.lang', 'en'); indexedDB.deleteDatabase('athar'); });
  await page.reload();
}
// keeper sets up a farm and records one spoken voice (with transcript) and one written voice kept for summer
async function keeperWithVoices(page) {
  await page.goto('/app/business.html');
  await page.fill('#s-name', "Umm Saeed's farm"); await page.fill('#s-ar', 'مزرعة أم سعيد');
  await page.selectOption('#s-kind', 'farm'); await page.fill('#s-keeper', 'Saeed');
  await page.click('#s-go');
  await expect(page.locator('#v-go')).toBeVisible();
  await page.fill('#v-speaker', 'Umm Saeed'); await page.fill('#v-role', 'palm farmer');
  await page.fill('#v-title', 'The summer we pollinated by hand');
  await expect(page.locator('#v-ctext')).toContainText('Umm Saeed agreed to be recorded');
  await page.check('#v-consent');
  await page.click('#v-go'); await page.waitForTimeout(2200); await page.click('#v-go');
  await expect(page.locator('#v-done')).toContainText('0:0');
  await page.fill('#v-text', 'We climbed every palm in the morning, before the heat.');
  await page.click('#v-save');
  await expect(page.locator('#pane')).toContainText('Kept. Visitors can hear it now.');
  // a written memory that opens only in a season that is not now
  const notNow = await page.evaluate(() => VOX.SEASONS.find(s => s !== VOX.seasonOf()));
  await page.click('#nv summary');
  await page.fill('#v-speaker', 'Saeed'); await page.fill('#v-title', 'Where to stand at sunset');
  await page.check('#v-consent'); await page.click('.seg [data-mode="write"]');
  await page.fill('#v-text', 'Behind the third row of palms, facing the dune. Bring water.');
  await page.selectOption('#v-opens', notNow);
  await page.click('#v-save');
  await expect(page.locator('#pane .list > li')).toHaveCount(2);
  return notNow;
}
const sealCode = async keeper => { await keeper.click('[data-tab="seal"]'); await expect(keeper.locator('#qr svg')).toBeVisible(); return keeper.locator('#qr').getAttribute('data-code'); };

test('first-time visitor: the opening plays, then an honest empty state that points to keepers', async ({page}) => {
  await fresh(page, '/index.html');
  await expect(page.locator('#splash')).toBeVisible();
  await expect(page.locator('#splash')).toBeHidden({timeout: 6000});
  await expect(page.locator('h1')).toContainText('Hear Al Dhafra from the people who live it');
  await expect(page.locator('.empty h2')).toContainText('No place has spoken yet');
  await expect(page.locator('.how li')).toHaveCount(3);
  await expect(page.locator('a.keep')).toHaveAttribute('href', 'app/business.html');
});

test('keeper records; far away the voice is muffled and its words are hidden; the seasonal voice stays closed', async ({page, context}) => {
  await fresh(page);
  const keeper = await context.newPage(); const notNow = await keeperWithVoices(keeper);
  await page.reload();
  const layer = page.locator('.stratum').first();
  await expect(layer).toContainText('مزرعة أم سعيد'); await expect(layer).toContainText('2 voices');
  await expect(layer).toContainText(`1 kept for ${notNow}`);
  await layer.click();
  await expect(page.locator('.presence.far')).toContainText('You are hearing this through the sand');
  const spoken = page.locator('.voice', {hasText: 'pollinated'});
  await expect(spoken.locator('.veil-note')).toContainText('The words are kept at the place');
  await expect(spoken).not.toContainText('We climbed every palm');
  await expect(page.locator('.voice', {hasText: 'sunset'}).locator('.season')).toContainText(`Kept for ${notNow}`);
  await expect(page.locator('.answer-open')).toHaveCount(0);       // you can only answer when you are there
  await spoken.locator('.vplay').click();
  await expect(spoken.locator('.vstate')).toContainText('Through the sand');
  await expect(spoken).toHaveClass(/playing/);
});

test('at the place: the live Seal opens every word; the visitor answers by writing and by voice', async ({page, context}) => {
  await fresh(page);
  const keeper = await context.newPage(); await keeperWithVoices(keeper);
  const code = await sealCode(keeper);
  await page.reload(); await page.locator('.stratum').first().click();
  await page.click('#by-seal');
  await page.locator('#scanbox details summary').click();
  await page.fill('#scanbox textarea', code); await page.click('#scanbox .paste .btn');
  await expect(page.locator('.presence.here')).toContainText("You are at Umm Saeed's farm");
  const spoken = page.locator('.voice', {hasText: 'pollinated'});
  await expect(spoken.locator('.vtext')).toContainText('We climbed every palm');
  await spoken.locator('.vplay').click();
  await expect(spoken.locator('.vstate')).toContainText('Clear');
  await spoken.locator('[data-answer]').click();
  await spoken.locator('.c-name').fill('Lena');
  await spoken.locator('.c-text').fill('My grandmother did the same in Kerala. Thank you.');
  const hold = spoken.locator('.hold'); await hold.focus();
  await page.keyboard.down('Space'); await page.waitForTimeout(1800); await page.keyboard.up('Space');
  await expect(spoken.locator('.recd')).toContainText('Your voice');
  await spoken.locator('.send').click();
  await expect(page.locator('.voice', {hasText: 'pollinated'}).locator('.ans').first()).toContainText('My grandmother did the same');
  await expect(page.locator('.voice', {hasText: 'pollinated'}).locator('.ans .mini')).toHaveCount(1);
});

test('returning visitor: the keeper answers back, and it is waiting on the home screen and in Your athar', async ({page, context}) => {
  await fresh(page);
  const keeper = await context.newPage(); await keeperWithVoices(keeper);
  const code = await sealCode(keeper);
  await page.evaluate(c => VOX.useCode(c), code);
  await page.reload(); await page.locator('.stratum').first().click();
  const spoken = page.locator('.voice', {hasText: 'pollinated'});
  await spoken.locator('[data-answer]').click();
  await spoken.locator('.c-text').fill('Which palm is the oldest?'); await spoken.locator('.send').click();
  await page.goto('/index.html?nosplash');                               // the visitor has left; the answer comes later
  await keeper.click('[data-tab="answers"]');
  await expect(keeper.locator('#pane')).toContainText('Which palm is the oldest?');
  await keeper.click('[data-back]'); await keeper.fill('.answerbox textarea', 'The one by the well. My father planted it.');
  await keeper.click('.answerbox .btn');
  await expect(keeper.locator('#pane')).toContainText('Sent.');
  await page.reload();
  await expect(page.locator('.for-you')).toContainText("Saeed answered you at Umm Saeed's farm");
  await expect(page.locator('.stratum .flag.ans')).toContainText('Saeed answered you');
  await page.click('a.chip[href="#/trail"]');
  await expect(page.locator('#trail')).toContainText('The one by the well');
  await expect(page.locator('#trail')).toContainText("Umm Saeed's farm");
  await page.click('.back');
  await expect(page.locator('.for-you')).toHaveCount(0);                 // seen
});

test('the Seal refuses expired, forged and mismatched codes', async ({page, context}) => {
  await fresh(page);
  const keeper = await context.newPage(); await keeperWithVoices(keeper);
  const code = await sealCode(keeper);
  const r = await page.evaluate(async code => {
    const p = code.split('|');
    const key = await ATHAR.kvGet('vkey.' + p[1]), oldBody = [p[0], p[1], +p[2] - 5, p[3], p[4]].join('|');
    const expired = await VOX.useCode(oldBody + '|' + await ATHAR.sign(key, oldBody));
    const forged = await VOX.useCode([p[0], p[1], p[2], p[3], encodeURIComponent('Another farm'), p[5]].join('|'));
    const kp = await ATHAR.newKeyPair(); const other = await VOX.makeCode({id: p[1], pub: kp.pub, name: 'Fake farm'}, kp.privateKey);
    const mismatch = await VOX.useCode(other);
    const junk = await VOX.useCode('hello');
    const ok = await VOX.useCode(code);
    return [expired.why, forged.why, mismatch.why, junk.why, ok.ok];
  }, code);
  expect(r).toEqual(['expired', 'badsig', 'mismatch', 'notcode', true]);
});

test('location opens a place only when you are near it', async ({page, context}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({latitude: 23.1213, longitude: 53.7711});
  await fresh(page);
  await page.evaluate(() => { VOX.savePlace({id: 'farmloc1', name: 'Liwa test farm', kind: 'farm', keeper: 'Saeed', pub: 'x', lat: 23.1213, lon: 53.7711, t: Date.now()});
    return VOX.addVoice({id: 'vloc1', place: 'farmloc1', speaker: 'Saeed', title: 'Hello', transcript: 'Welcome to the farm.', hasAudio: false, consent: true, t: Date.now()}); });
  await context.setGeolocation({latitude: 23.2, longitude: 53.9});
  await page.goto('/index.html?nosplash#/p/farmloc1');
  await page.click('#by-loc');
  await expect(page.locator('#pmsg')).toContainText('km away');
  await context.setGeolocation({latitude: 23.1214, longitude: 53.7712});
  await page.click('#by-loc');
  await expect(page.locator('.presence.here')).toBeVisible();
  await expect(page.locator('.vtext')).toContainText('Welcome to the farm.');
});

test('Arabic: right to left, with Arabic words', async ({page, context}) => {
  await fresh(page);
  const keeper = await context.newPage(); await keeperWithVoices(keeper);
  await page.reload(); await page.click('[data-lang]');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('h1')).toContainText('اسمع الظفرة من أهلها');
  await page.locator('.stratum').first().click();
  await expect(page.locator('.presence')).toContainText('تسمع هذا من ورا الرمل');
  await keeper.reload(); await expect(keeper.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('publishing: an exported voice becomes part of voices/voices.json with its audio', async ({page, context}) => {
  await fresh(page);
  const keeper = await context.newPage(); await keeperWithVoices(keeper);
  const pack = await keeper.evaluate(async () => VOX.exportVoice(VOX.voices().find(v => v.hasAudio).id));
  expect(pack.audio).toMatch(/^data:audio\//);
  const dir = mkdtempSync(join(tmpdir(), 'athar-')), f = join(dir, 'v.json'), reg = 'voices/voices.json', before = readFileSync(reg, 'utf8');
  writeFileSync(f, JSON.stringify(pack));
  try {
    const out = execFileSync('node', ['scripts/publish-voice.mjs', f]).toString();
    expect(out).toContain('Published "The summer we pollinated by hand" by Umm Saeed');
    const j = JSON.parse(readFileSync(reg, 'utf8'));
    const v = j.voices.find(x => x.id === pack.voice.id);
    expect(v.audio).toMatch(/^voices\/.+\.(webm|ogg|m4a)$/);
    expect(j.places.find(p => p.id === pack.place.id).pub).toBe(pack.place.pub);
    rmSync(v.audio);
  } finally { writeFileSync(reg, before); rmSync(dir, {recursive: true, force: true}); }
});
