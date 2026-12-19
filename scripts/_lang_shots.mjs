import {chromium} from '@playwright/test';
const b = await chromium.launch({channel: 'msedge'});
for (const lang of ['en', 'ar']) {
  const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8765/index.html?nosplash'); await p.evaluate(l => { localStorage.setItem('athar.lang', l); localStorage.setItem('athar.mode', 'inv'); }, lang); await p.reload(); await p.click('#si-skip').catch(() => {}); await p.waitForTimeout(1800);
  await p.screenshot({path: `screenshots/dual-mode/lang-play-${lang}-390.png`});
  await p.evaluate(() => show('atlas')); await p.waitForTimeout(1200); await p.screenshot({path: `screenshots/dual-mode/lang-places-${lang}-390.png`});
}
await b.close();
