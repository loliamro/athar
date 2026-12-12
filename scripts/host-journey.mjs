// Exploratory run of the host story in demo mode, with screenshots.
import {chromium} from '@playwright/test';
const out = process.argv[2] || '.';
const b = await chromium.launch({channel: 'msedge'});
const ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2});
const host = await ctx.newPage(), vis = await ctx.newPage();
const errors = [];
for (const p of [host, vis]) {p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));}
await vis.goto('http://127.0.0.1:8765/index.html', {waitUntil: 'networkidle'});
await vis.evaluate(() => {localStorage.clear();}); await vis.reload({waitUntil: 'networkidle'}); await vis.waitForTimeout(800);

await host.goto('http://127.0.0.1:8765/app/host.html', {waitUntil: 'networkidle'}); await host.waitForTimeout(800);
await host.screenshot({path: `${out}/h1-signin.png`});
await host.click('[data-host="saeed"]'); await host.waitForTimeout(1200);
await host.screenshot({path: `${out}/h2-seal.png`});
const code = await host.getAttribute('#seal', 'data-code');

// the visitor scans the host's live Seal
await vis.evaluate((c) => AtharUI.onCode(c), code); await vis.waitForTimeout(900);
const here = await vis.textContent('#voice');
await vis.click('.thread[data-id="palm"] .open'); await vis.waitForTimeout(700);
await vis.fill('#c-note', 'Tied the top fronds.'); await vis.click('#tapstitch'); await vis.waitForTimeout(6300);
await vis.locator('[data-benefit]').first().click(); await vis.waitForTimeout(500);
const tx = (await vis.textContent('.code')).trim();
await vis.screenshot({path: `${out}/h3-visitor-benefit.png`});

// host: update, invitation, redeem once (and refuse a second time), create an encounter
await host.reload({waitUntil: 'networkidle'}); await host.waitForTimeout(900);
await host.locator('details').first().click();
await host.fill('[data-uen="palm"]', 'The top fronds are tied. Pollination is next, when the spathes open.');
await host.click('[data-pub="palm"]'); await host.waitForTimeout(900);
await host.locator('details').nth(1).click();
await host.fill('[data-iten="palm"]', 'Come back for the harvest. The dates from this palm are yours too.');
await host.fill('[data-idate="palm"]', '2027-07-15'); await host.click('[data-inv="palm"]'); await host.waitForTimeout(600);
const invited = await host.textContent('[data-invres="palm"]');
await host.fill('#tx', tx); await host.click('#redeem'); await host.waitForTimeout(600);
const first = await host.textContent('#tx-res');
await host.waitForTimeout(1600);
await host.fill('#tx', tx); await host.click('#redeem'); await host.waitForTimeout(600);
const second = await host.textContent('#tx-res');
await host.fill('#c-ten', 'Mending the old fishing net'); await host.selectOption('#c-kind', 'tradition');
await host.fill('#stages .stage-row:nth-child(1) [data-s="title_en"]', 'Untangle and sort the net');
await host.fill('#stages .stage-row:nth-child(2) [data-s="title_en"]', 'Mend the torn panels');
await host.locator('#cf button.wide').click(); await host.waitForTimeout(1800);
const impact = await host.textContent('.impact');
await host.screenshot({path: `${out}/h4-host-after.png`, fullPage: true});

// the visitor sees the update and the invitation
await vis.goto('http://127.0.0.1:8765/index.html', {waitUntil: 'networkidle'}); await vis.waitForTimeout(900);
const voice = await vis.textContent('#voice');
await vis.screenshot({path: `${out}/h5-visitor-invited.png`});
await vis.click('.thread[data-id="palm"] .open'); await vis.waitForTimeout(700);
await vis.screenshot({path: `${out}/h6-visitor-letter.png`, fullPage: false});
const newThread = await vis.locator('.thread').count();
console.log(JSON.stringify({here, tx, invited, first, second, impact, voice, threads: newThread, errors}, null, 1));
await b.close();
