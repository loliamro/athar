import {chromium} from '@playwright/test';
const b = await chromium.launch({channel: 'msedge'});
for (const lang of ['en', 'ar']) {
  const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true})).newPage();
  await p.goto('http://127.0.0.1:8765/index.html?nosplash'); await p.evaluate(l => localStorage.setItem('athar.lang', l), lang); await p.reload();
  await p.click('#si-demo'); await p.waitForFunction(() => window.ATHAR_DEMO && ATHAR_DEMO.on);
  await p.click('#si-next'); await p.click('#si-next'); await p.waitForSelector('.si-clue'); await p.click('[data-si-go="look"]'); await p.waitForTimeout(800);
  await p.evaluate(() => ATHAR_GUIDE && ATHAR_GUIDE.go(1)); await p.locator('#story-home [data-obj-go]').first().click(); await p.waitForTimeout(3500);
  await p.evaluate(() => storyOpen()); await p.waitForTimeout(600);
  await p.locator('.cs-do [data-show-all]').click(); await p.waitForTimeout(3500); await p.evaluate(() => storyRefresh()); await p.waitForTimeout(800);
  await p.evaluate(() => { document.querySelector('#sheet-in').scrollTop = 0; }); await p.screenshot({path: `screenshots/dual-mode/join-gate-${lang}-390.png`});
  await p.locator('[data-cs-joinbtn]').click(); await p.waitForTimeout(400); await p.screenshot({path: `screenshots/dual-mode/join-sliding-${lang}-390.png`}); await p.waitForTimeout(1800);
  await p.screenshot({path: `screenshots/dual-mode/join-revealed-${lang}-390.png`});
  await p.locator('[data-cs-scene]').click(); await p.waitForTimeout(1500); await p.locator('#wc-c').scrollIntoViewIfNeeded(); await p.screenshot({path: `screenshots/dual-mode/scene-${lang}-390.png`});
}
await b.close();
