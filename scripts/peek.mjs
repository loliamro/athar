// Open a page at phone size in Edge, print console errors, run optional JS, save a screenshot.
// node scripts/peek.mjs <url> <out.png> [js-to-run-before-shot]
import {chromium} from '@playwright/test';
const [url, out, js] = process.argv.slice(2);
const b = await chromium.launch({channel: 'msedge'});
const p = await b.newPage({viewport: {width: 390, height: 844}, deviceScaleFactor: 2});
p.on('console', (m) => {if (m.type() === 'error') console.log('console error:', m.text());});
p.on('pageerror', (e) => console.log('page error:', e.message));
await p.goto(url, {waitUntil: 'networkidle'});
await p.waitForTimeout(1200);
if (js) console.log('js:', JSON.stringify(await p.evaluate(js)));
await p.waitForTimeout(700);
await p.screenshot({path: out});
await b.close();
