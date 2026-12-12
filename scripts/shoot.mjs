// Screenshot pages at phone size with the installed Microsoft Edge (Playwright, no browser download).
// node scripts/shoot.mjs <out-dir> <url-path>[#actions] ...
import {chromium} from '@playwright/test';
const [out, ...paths] = process.argv.slice(2);
const browser = await chromium.launch({channel: 'msedge'});
const page = await browser.newPage({viewport: {width: 390, height: 844}, deviceScaleFactor: 2});
for (const p of paths) {
  await page.goto('http://127.0.0.1:8765/' + p, {waitUntil: 'networkidle'});
  await page.waitForTimeout(600);
  await page.screenshot({path: `${out}/${p.replace(/[\/#?=&]/g, '_')}.png`});
}
await browser.close();
