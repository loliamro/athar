// Exploratory run of the hero journey with screenshots (the automated tests live in tests/).
import {chromium} from '@playwright/test';
const out = process.argv[2] || '.';
const b = await chromium.launch({channel: 'msedge'});
const ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2});
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const shot = (n) => p.screenshot({path: `${out}/${n}.png`});
await p.goto('http://127.0.0.1:8765/index.html', {waitUntil: 'networkidle'});
await p.evaluate(() => localStorage.clear()); await p.reload({waitUntil: 'networkidle'}); await p.waitForTimeout(800);
await shot('01-first-open');

// 1. pull the palm's loose end
const strand = p.locator('.thread[data-id="palm"] .strand');
const box = await strand.boundingBox();
await p.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2); await p.mouse.down();
for (let i = 1; i <= 10; i++) await p.mouse.move(box.x + box.width * 0.5 + i * 12, box.y + box.height / 2);
await p.mouse.up(); await p.waitForTimeout(700);
await shot('02-letter-remote');

// 2. scan the farm's Seal (demo: a real signed code from the farm's key)
await p.click('[data-scan]'); await p.waitForTimeout(400);
await shot('03-seal-sheet');
await p.click('[data-demo-seal="saeedfarm"]'); await p.waitForTimeout(800);
await shot('04-here');
await p.click('.thread[data-id="palm"] .open'); await p.waitForTimeout(700);
await p.fill('#c-note', 'Tied back the top fronds with Saeed. My hands are full of fibre.');
await p.fill('#c-fwd', 'The fronds on the north side are stubborn. Start there.');
await p.locator('#hold').scrollIntoViewIfNeeded();
const hb = await p.locator('#hold').boundingBox();
await p.mouse.move(hb.x + 20, hb.y + 20); await p.mouse.down(); await p.waitForTimeout(1200); await p.mouse.up();
await p.waitForTimeout(500); await shot('05-stitching-undo');
await p.waitForTimeout(5600); await shot('06-stitched');
const aState = await p.evaluate(() => AtharData.db.encounters.find((e) => e.id === 'palm').stages.map((s) => s.status));

// 3. Visitor B, three months later (simulated), continues it
await p.evaluate(() => {AtharData.switchParticipant('visitor-b'); AtharData.simulateDays(90);});
await p.goto('http://127.0.0.1:8765/index.html', {waitUntil: 'networkidle'}); await p.waitForTimeout(800);
await p.click('#scan'); await p.waitForTimeout(300); await p.click('[data-demo-seal="saeedfarm"]'); await p.waitForTimeout(800);
await p.click('.thread[data-id="palm"] .open'); await p.waitForTimeout(700);
await shot('07-b-letter');
const forwardBefore = await p.evaluate(async () => {const c = AtharData.db.contributions.find((x) => x.stage_id === 'palm-s0'); return AtharData.readForward(c.id);});
await p.fill('#c-note', 'Pollinated two spathes. Saeed showed me how to shake the strands.');
await p.click('#tapstitch'); await p.waitForTimeout(6200);
const forwardAfter = await p.evaluate(async () => {const c = AtharData.db.contributions.find((x) => x.stage_id === 'palm-s0'); return AtharData.readForward(c.id);});
await p.locator('[data-slip]').first().scrollIntoViewIfNeeded();
await p.locator('[data-slip] .cover').first().press('Enter'); await p.waitForTimeout(600);
await shot('08-b-peeled');

// 4. Visitor A comes back
await p.evaluate(() => AtharData.switchParticipant('visitor-a'));
await p.goto('http://127.0.0.1:8765/index.html', {waitUntil: 'networkidle'}); await p.waitForTimeout(900);
await shot('09-a-returns');
const voice = await p.textContent('#voice');
await p.evaluate(() => I18N.set('ar')); await p.reload({waitUntil: 'networkidle'}); await p.waitForTimeout(900);
await shot('10-arabic');
await p.click('#safety'); await p.waitForTimeout(400); await shot('11-safety-ar');
console.log(JSON.stringify({aState, forwardBefore, forwardAfter, voice, errors}, null, 1));
await b.close();
