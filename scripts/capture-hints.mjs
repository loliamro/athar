// Captures the case guidance screens for the before/after record: node scripts/capture-hints.mjs <before|after> [baseUrl]
import {chromium} from '@playwright/test';
const TAG = process.argv[2] || 'after', BASE = process.argv[3] || 'https://loliamro.github.io/athar', OUT = 'docs/feedback/improvements/';
const b = await chromium.launch({channel: 'msedge'});
for (const lang of ['en', 'ar']) {
  const c = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, hasTouch: true}); const p = await c.newPage();
  await p.goto(BASE + '/index.html?nosplash&v=' + Date.now()); await p.evaluate(l => { localStorage.setItem('athar.lang', l); localStorage.setItem('athar.mode', 'inv'); }, lang); await p.reload();
  await p.click('#si-demo'); await p.waitForFunction(() => window.ATHAR_DEMO && ATHAR_DEMO.on);
  await p.click('#si-next'); await p.click('#si-next'); await p.waitForSelector('.si-clue'); await p.click('[data-si-go="look"]'); await p.waitForTimeout(800);
  await p.evaluate(() => ATHAR_GUIDE.go(1)); await p.locator('#story-home [data-obj-go]').first().click(); await p.waitForTimeout(3500);
  await p.addStyleTag({content: '.dg{display:none!important}'});
  await p.evaluate(() => storyOpen()); await p.waitForTimeout(700);
  await p.evaluate(() => { document.querySelector('#sheet-in').scrollTop = 420; }); await p.waitForTimeout(300); await p.screenshot({path: `${OUT}${TAG}-1-first-open-${lang}.png`});
  await p.locator('.cs-do [data-show-all]').click(); await p.waitForTimeout(3500); await p.evaluate(() => storyRefresh()); await p.waitForTimeout(800);
  await p.evaluate(() => { document.querySelector('#sheet-in').scrollTop = 420; }); await p.waitForTimeout(300); await p.screenshot({path: `${OUT}${TAG}-2-join-${lang}.png`});
  await p.locator('[data-cs-joinbtn]').click(); await p.waitForTimeout(2600);
  await p.evaluate(() => { document.querySelector('#sheet-in').scrollTop = 560; }); await p.waitForTimeout(300); await p.screenshot({path: `${OUT}${TAG}-3-joined-${lang}.png`});
  await p.locator('[data-cs-scene]').click(); await p.waitForTimeout(1500); await p.locator('#wc-c').scrollIntoViewIfNeeded();
  await p.locator('#wc-hint').click(); await p.locator('#wc-hint').click(); await p.waitForTimeout(400); await p.evaluate(() => { document.querySelector('#sheet-in').scrollTop = 99999; }); await p.waitForTimeout(300);
  await p.screenshot({path: `${OUT}${TAG}-4-scene-hints-${lang}.png`}); await c.close();
}
await b.close(); console.log(TAG, 'captured from', BASE);
