import {chromium} from '@playwright/test';
const b = await chromium.launch({channel: 'msedge'});
const sizes = {'390': {width: 390, height: 844}, 'desktop': {width: 1280, height: 800}};
for (const [sn, vp] of Object.entries(sizes)) for (const lang of ['en', 'ar']) for (const mode of ['inv', 'com', 'places', 'msgs']) {
  const c = await b.newContext({viewport: vp, deviceScaleFactor: sn === '390' ? 2 : 1}); const p = await c.newPage();
  await p.goto('http://127.0.0.1:8765/index.html?nosplash'); await p.evaluate(([l, m]) => { localStorage.setItem('athar.lang', l); localStorage.setItem('athar.mode', m === 'com' ? 'com' : 'inv'); }, [lang, mode]);
  await p.reload(); await p.click('#si-skip').catch(() => {});
  if (mode === 'places') await p.evaluate(() => show('atlas')); else if (mode === 'msgs') await p.evaluate(() => { ATHAR_MODE.set('com'); show('msgs'); document.querySelector('[data-msg-open]').click(); }); else await p.evaluate(m => ATHAR_MODE.set(m), mode);
  await p.waitForTimeout(2500);
  if (mode === 'com') await p.evaluate(() => { document.querySelector('#v-feed').scrollTop = 600; }), await p.waitForTimeout(800);
  await p.screenshot({path: `screenshots/dual-mode/${mode}-${lang}-${sn}.png`}); await c.close();
}
await b.close();
