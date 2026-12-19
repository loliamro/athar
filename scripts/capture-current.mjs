// Captures the current screens of the DEPLOYED app (phone width, English) for the README banner, README, JUDGES.md and the
// partnership evidence. Real screenshots only. Usage: node scripts/capture-current.mjs [baseUrl]
import {chromium} from '@playwright/test';
const BASE = process.argv[2] || 'https://loliamro.github.io/athar';
const OUT = 'screenshots/current/', INT = 'docs/partnerships/khairat-house/integration/';
const b = await chromium.launch({channel: 'msedge'});
const ctx = async () => { const c = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, hasTouch: true}); const p = await c.newPage(); return {c, p}; };
const start = async (p, mode, lang = 'en') => { await p.goto(BASE + '/index.html?nosplash&v=' + Date.now()); await p.evaluate(([m, l]) => { localStorage.setItem('athar.lang', l); localStorage.setItem('athar.mode', m); }, [mode, lang]); await p.reload(); await p.click('#si-skip').catch(() => {}); await p.waitForTimeout(2500); };

{ // Investigation: Play, with the torn Half
  const {c, p} = await ctx(); await start(p, 'inv'); await p.screenshot({path: OUT + 'play.png'});
  // Places, then the partner
  await p.evaluate(() => show('atlas')); await p.waitForTimeout(1500); await p.screenshot({path: OUT + 'places.png'});
  await p.evaluate(() => { document.querySelector('#real-place').scrollIntoView({block: 'start'}); }); await p.waitForTimeout(600); await p.screenshot({path: INT + 'places-map.png'});
  await p.locator('#real-place [data-biz]').click(); await p.waitForTimeout(1500); await p.evaluate(() => { document.querySelector('#sheet-in').scrollTop = 0; }); await p.waitForTimeout(400); await p.screenshot({path: INT + 'business-profile.png'});
  await p.evaluate(() => { document.querySelector('#sheet-in').scrollTop = 520; }); await p.waitForTimeout(600); await p.screenshot({path: INT + 'business-profile-scope.png'});
  await c.close();
}
{ // Community and the partner card
  const {c, p} = await ctx(); await start(p, 'com'); await p.screenshot({path: OUT + 'community.png'});
  await p.evaluate(() => { const card = document.querySelector('.biz-card'); if (card) card.scrollIntoView({block: 'center'}); else { const f = document.querySelector('#v-feed'); f.scrollTop = 2400; } }); await p.waitForTimeout(1200);
  await p.screenshot({path: INT + 'community-card.png'}); await c.close();
}
{ // The Missing Half, played (interactive demo on the live app)
  const {c, p} = await ctx();
  await p.goto(BASE + '/index.html?nosplash&v=' + Date.now()); await p.evaluate(() => { localStorage.setItem('athar.lang', 'en'); localStorage.setItem('athar.mode', 'inv'); }); await p.reload();
  await p.click('#si-demo'); await p.waitForFunction(() => window.ATHAR_DEMO && ATHAR_DEMO.on);
  await p.click('#si-next'); await p.click('#si-next'); await p.waitForSelector('.si-clue'); await p.click('[data-si-go="look"]'); await p.waitForTimeout(800);
  await p.evaluate(() => ATHAR_GUIDE.go(1)); await p.locator('#story-home [data-obj-go]').first().click(); await p.waitForTimeout(3500);
  await p.evaluate(() => storyOpen()); await p.waitForTimeout(600);
  await p.locator('.cs-do [data-show-all]').click(); await p.waitForTimeout(3500); await p.evaluate(() => storyRefresh()); await p.waitForTimeout(800);
  await p.evaluate(() => { document.querySelector('#sheet-in').scrollTop = 0; });
  await p.locator('[data-cs-joinbtn]').click(); await p.waitForTimeout(2600);
  await p.addStyleTag({content: '.dg{display:none!important}'}); await p.evaluate(() => { document.querySelector('#sheet-in').scrollTop = 230; }); await p.waitForTimeout(400); await p.screenshot({path: OUT + 'missing-half.png'}); await c.close();
}
{ // the business app form prepared for the shop
  const {c, p} = await ctx(); await p.goto(BASE + '/app/business.html?shop=khairat'); await p.waitForTimeout(2500); await p.screenshot({path: INT + 'business-portal.png'}); await c.close();
}
await b.close(); console.log('captured from', BASE);
