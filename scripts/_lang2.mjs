import {chromium} from '@playwright/test';
const b = await chromium.launch({channel: 'msedge'});
const p = await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
await p.goto('http://127.0.0.1:8765/index.html?nosplash'); await p.evaluate(() => { localStorage.setItem('athar.lang','ar'); localStorage.setItem('athar.mode','com'); }); await p.reload(); await p.click('#si-skip').catch(()=>{}); await p.waitForTimeout(2000);
await p.locator('.view.on .lang-quick').click(); await p.waitForTimeout(1500);
console.log(await p.evaluate(() => ({lang: document.documentElement.lang, logo: [...document.querySelectorAll('.logo')].map(l => l.innerText.replace(/\n/g,' ')), head: document.querySelector('#tr-strip .cx-head')?.innerText.replace(/\n/g,' | '), names: [...document.querySelectorAll('#tr-strip .sr-c')].slice(0,4).map(c => c.innerText.replace(/\n/g,' '))})));
await p.screenshot({path: 'screenshots/dual-mode/lang-com-en-390.png'});
await b.close();
