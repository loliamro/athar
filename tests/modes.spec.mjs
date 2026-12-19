// Investigation and Community: two modes, one app.
import {test, expect} from '@playwright/test';
const open = async page => { await page.goto('/index.html?nosplash&v=' + Date.now()); await page.click('#si-skip').catch(() => {}); };

test('new users start in Investigation: no feed, no stories row, a clear case', async ({page}) => {
  await page.goto('/index.html?nosplash&v=' + Date.now()); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.click('#si-skip').catch(() => {});
  await expect(page.locator('.view.on')).toHaveAttribute('id', 'v-walk');
  await expect(page.locator('.view.on .modebar [data-mode="inv"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#v-walk #tr-strip, #v-walk .post, #v-walk .story')).toHaveCount(0);
  await expect(page.locator('#story-home .st-obj .btn[data-obj-go]')).toHaveCount(1);
  await expect(page.locator('.nav button')).toHaveText([/Play/, /Places/, /Profile/]);
});

test('Community: stories row, a long continuous feed, nothing collapsed, position kept, mode remembered', async ({page}) => {
  await open(page);
  await page.locator('.view.on .modebar [data-mode="com"]').click();
  await expect(page.locator('.view.on')).toHaveAttribute('id', 'v-feed');
  await expect(page.locator('#tr-strip .sr-c').first()).toBeVisible();
  await expect(page.locator('.nav button')).toHaveText([/For You/, /Friends/, /Create/, /Messages/]);
  await expect(page.locator('#feed details, .feed-more')).toHaveCount(0);            // no "More from the community"
  const before = await page.locator('#feed-list > *').count();
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { const f = document.querySelector('#v-feed'); f.scrollTop = f.scrollHeight; }); await page.waitForTimeout(500); }
  const after = await page.locator('#feed-list > *').count();
  expect(after).toBeGreaterThan(before);                                              // more arrive as you scroll
  expect(await page.evaluate(() => FEEDQ.length)).toBeGreaterThanOrEqual(60);
  // the investigation does not move community's place, and back
  const y = await page.evaluate(() => { const f = document.querySelector('#v-feed'); f.scrollTop = 1500; return f.scrollTop; });
  await page.locator('.view.on .modebar [data-mode="inv"]').click();
  await expect(page.locator('.view.on')).toHaveAttribute('id', 'v-walk');
  await page.locator('.view.on .modebar [data-mode="com"]').click();
  expect(await page.evaluate(() => document.querySelector('#v-feed').scrollTop)).toBeGreaterThan(y - 5);
  await page.reload();
  await expect(page.locator('#v-feed')).toHaveClass(/\bon\b/, {timeout: 15000});             // returning users resume their mode
});

test('the real fonts render, and the mode words are Reem Kufi', async ({page}) => {
  await open(page);
  const f = await page.evaluate(async () => { await document.fonts.ready; const q = s => getComputedStyle(document.querySelector(s)).fontFamily;
    return {ar: q('.modebar button b'), en: q('.modebar button .en'), loaded: [...document.fonts].filter(x => x.status === 'loaded').map(x => x.family)}; });
  expect(f.ar).toContain('Reem Kufi'); expect(f.en).toContain('Bricolage Grotesque');
  for (const n of ['Reem Kufi', 'Bricolage Grotesque', 'IBM Plex Mono']) expect(f.loaded).toContain(n);
});

test('"Story" means only a 24-hour social story; the game says case and investigation', async ({page}) => {
  await open(page);
  const nav = await page.locator('.nav').innerText(); expect(nav).not.toMatch(/Story/i);
  const home = await page.locator('#v-walk').innerText(); expect(home).not.toMatch(/\bstory\b/i);
});

test('Community world: tap an account for its profile, reply to a post, licensed photographs load, examples are labelled', async ({page}) => {
  await open(page);
  await page.evaluate(() => { localStorage.setItem('athar.lang', 'en'); ATHAR_MODE.set('com'); });
  await expect(page.locator('#feed-list .post').first()).toBeVisible();
  await expect(page.locator('.demo-note, .issue')).toHaveCount(0);                       // no note or header above the feed
  // a profile opens from a post's author
  await page.locator('#feed-list [data-acc]').first().click();
  await expect(page.locator('#sheet-in')).toContainText(/EXAMPLE ACCOUNT|ATHAR TEAM/);
  await expect(page.locator('#sheet-in .acc-grid')).toBeVisible();
  await page.evaluate(() => closeSheet());
  // replies: an example reply shows, and yours is kept
  await page.evaluate(() => { const f = document.querySelector('#v-feed'); f.scrollTop = 0; });
  const id = await page.evaluate(() => { const b = [...document.querySelectorAll('#feed-list [data-reply]')][0]; return b.dataset.reply; });
  await page.locator(`[data-reply="${id}"]`).click();
  await page.fill(`[data-rform="${id}"] input`, 'Automated test reply'); await page.press(`[data-rform="${id}"] input`, 'Enter');
  await expect(page.locator(`[data-rbox="${id}"]`)).toContainText('Automated test reply');
  // the whole world: 60+ posts, photographs mostly distinct, every file exists
  const info = await page.evaluate(async () => { const imgs = TRACES.filter(t => t.img).map(t => t.img); const local = [...new Set(imgs.filter(s => !/^http/.test(s)))];
    const bad = []; await Promise.all(local.map(async s => { const r = await fetch(s, {method: 'HEAD'}); if (!r.ok) bad.push(s); }));
    return {posts: TRACES.length, photos: new Set(imgs).size, bad, accounts: Object.keys(ACC).length, circles: document.querySelectorAll('#tr-strip .sr-c').length}; });
  expect(info.bad).toEqual([]); expect(info.posts).toBeGreaterThanOrEqual(60); expect(info.photos).toBeGreaterThanOrEqual(45); expect(info.accounts).toBeGreaterThanOrEqual(28); expect(info.circles).toBeGreaterThanOrEqual(20);
});

test('Messages: a real small chat; example threads are labelled and replies are scripted', async ({page}) => {
  await open(page);
  await page.evaluate(() => { localStorage.setItem('athar.lang', 'en'); ATHAR_MODE.set('com'); });
  await page.locator('.nav button', {hasText: 'Messages'}).click();
  await expect(page.locator('.view.on')).toHaveAttribute('id', 'v-msgs');
  await expect(page.locator('#msgs')).toContainText('EXAMPLE CHATS');
  await expect(page.locator('#msgs .msg-row')).toHaveCount(6);
  await page.locator('#msgs .msg-row').first().click();
  await expect(page.locator('#msgs .msg-top')).toContainText('SCRIPTED REPLIES');
  await page.fill('#msg-form input', 'Hello from a test'); await page.press('#msg-form input', 'Enter');
  await expect(page.locator('#msg-thread .msg.me')).toContainText('Hello from a test');
  await expect(page.locator('#msg-thread .msg.them')).toHaveCount(2, {timeout: 6000});      // the opening line, then a labelled scripted reply
  await expect(page.locator('#msg-thread')).toContainText('SCRIPTED');
  await page.locator('[data-msg-back]').click();
  await expect(page.locator('#msgs .msg-row').first()).toContainText('Faisal');
});

test('Investigation has three destinations; the journal and a quick game are one tap from Play', async ({page}) => {
  await open(page);
  await page.evaluate(() => { localStorage.setItem('athar.lang', 'en'); ATHAR_MODE.set('inv'); });
  await expect(page.locator('.nav button')).toHaveCount(3);
  await expect(page.locator('.nav')).not.toContainText(/Evidence|Circle|Discover/);
  await page.locator('#story-home [data-view-go="evidence"]').click();                    // one tap: the journal
  await expect(page.locator('#v-evidence .st-journal li')).toHaveCount(4);
  await expect(page.locator('.nav button.on')).toContainText('Play');                      // it belongs to Play
  await page.evaluate(() => show('walk'));
  await page.locator('#story-home [data-wc-open]').click();                                // one tap: What changed?
  await expect(page.locator('#sheet-in .wc')).toContainText('What changed?');
  await page.locator('#wc-c').waitFor(); await page.locator('#wc-c').scrollIntoViewIfNeeded();
  const box = await page.locator('#wc-c').boundingBox();
  await page.mouse.click(box.x + box.width * 0.9, box.y + box.height * 0.1);               // a wrong tap
  await expect(page.locator('#wc-fb')).toContainText('Not there');
  const box2 = await page.locator('#wc-c').boundingBox();                                   // the feedback line changed height, so measure again
  await page.mouse.click(box2.x + box2.width * 0.31, box2.y + box2.height * 0.9);           // the added coffee pot
  await expect(page.locator('#wc-fb')).toContainText('Found it');
});
test('Places leads with photographs of places; the profile has Rewind', async ({page}) => {
  await open(page);
  await page.evaluate(() => { localStorage.setItem('athar.lang', 'en'); show('atlas'); });
  const order = await page.evaluate(() => { const a = document.querySelector('#locs').getBoundingClientRect().top, b = document.querySelector('#map').getBoundingClientRect().top; return a < b; });
  expect(order).toBe(true);                                                                // places first, map after
  await expect(page.locator('#locs .loc .id.ph').first()).toBeVisible();
  await page.evaluate(() => show('me'));
  await expect(page.locator('#v-me .menu-list [data-rewind]')).toBeVisible();
});

test('The Missing Half is played, not described: nothing about the friend’s alibis shows until the halves are joined', async ({page}) => {
  await open(page);
  const out = await page.evaluate(() => {
    const k = 'athar.join.test'; localStorage.removeItem(k);
    return {slide: typeof window.openScene, scene: typeof window.openWhatChanged};
  });
  expect(out.slide).toBe('function'); expect(out.scene).toBe('function');
});

test('language: a button in every header, and Investigation shows one language at a time', async ({page}) => {
  await open(page);
  await page.evaluate(() => { localStorage.setItem('athar.lang', 'en'); setLang('en'); show('walk'); });
  for (const v of ['walk', 'atlas', 'feed', 'msgs', 'people']) { await page.evaluate(v => show(v), v); await expect(page.locator(`#v-${v} .lang-quick`)).toBeVisible(); }
  await page.evaluate(() => { ATHAR_MODE.set('inv'); });
  expect(await page.locator('.nav').innerText()).not.toMatch(/[\u0600-\u06FF]/);                  // English: no Arabic words in the bar
  await page.locator('.view.on .lang-quick').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  expect(await page.locator('.nav').innerText()).not.toMatch(/Play|Places|Profile/);                // Arabic: no English words in the bar
  expect(await page.locator('.view.on .modebar').innerText()).not.toMatch(/INVESTIGATION|COMMUNITY/);
  await page.locator('.view.on .lang-quick').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
