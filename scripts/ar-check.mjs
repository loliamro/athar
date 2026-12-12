// AR dig view check: fake camera stream, simulated compass turns, hold-to-dig in AR. Screenshots to <out>.
import {chromium} from '@playwright/test';
const out = process.argv[2] || '.', base = process.argv[3] || 'http://127.0.0.1:8765';
const b = await chromium.launch({channel: 'msedge', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']});
const ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, permissions: ['camera']});
const p = await ctx.newPage(), errors = [];
p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/service worker|fetching the script/i.test(m.text()) && errors.push(m.text()));
await p.goto(base + '/index.html', {waitUntil: 'networkidle'});
await p.evaluate(() => {localStorage.clear(); localStorage.setItem('athar.onboarded', '1');}); await p.reload({waitUntil: 'networkidle'}); await p.waitForTimeout(800);
await p.screenshot({path: `${out}/ar0-home.png`});
// seal a visit at Liwa Fort through the real flow (a test place signed with a fresh key)
await p.evaluate(async () => {
  const kp = await ATHAR.newKeyPair(), place = {id: 'arfort01', name: 'Liwa Fort Cafe', pub: kp.pub, lat: null, lon: null, rewards: []};
  ATHAR.addLocalPlace({placeId: place.id, pub: place.pub, name: place.name, lat: '', lon: '', rewards: []});
  REG = await ATHAR.registry(); openSheet('<div></div>'); await handleCode(await ATHAR.makeSeal(place, kp.privateKey));
});
await p.waitForTimeout(500);
const arBtn = p.locator('#dig-here [data-ar]');
const btnText = await arBtn.textContent();
await p.screenshot({path: `${out}/ar1-checkin.png`});
await arBtn.click(); await p.waitForTimeout(1500);
const cam = await p.evaluate(() => {const v = document.querySelector('#ar video'); return {playing: !!(v && v.srcObject && !v.hidden), w: v?.videoWidth};});
const visible1 = await p.locator('#ar .arm:visible').count();
await p.screenshot({path: `${out}/ar2-view.png`});
// turn the phone: compass events move the mounds the opposite way
const before = await p.evaluate(() => document.querySelector('#ar .arm')?.style.transform);
await p.evaluate(() => {for (const a of [350, 340, 330]) window.dispatchEvent(Object.assign(new Event('deviceorientation'), {alpha: a, beta: 70, gamma: 0}));});
await p.waitForTimeout(300);
const after = await p.evaluate(() => document.querySelector('#ar .arm')?.style.transform);
await p.screenshot({path: `${out}/ar3-turned.png`});
// face the first diggable mound again and hold it
const target = await p.evaluate(() => {const it = ARV.items.find((x) => !digBlock(x.n)); window.dispatchEvent(Object.assign(new Event('deviceorientation'), {alpha: (360 - it.bearing) % 360, beta: 70, gamma: 0})); return it.n.id;});
await p.waitForTimeout(300);
const mb = await p.locator(`#ar [data-arid="${target}"] .go`).boundingBox();
await p.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2); await p.mouse.down(); await p.waitForTimeout(1300); await p.mouse.up();
await p.waitForTimeout(500);
const found = await p.locator('#ar .found').textContent().catch(() => '');
await p.screenshot({path: `${out}/ar4-found.png`});
const dug = await p.evaluate((id) => !!JSON.parse(localStorage.getItem('athar.d.dug') || '{}')[id], target);
await p.click('[data-arback]'); await p.click('[data-arclose]');
const closed = await p.locator('#ar').count();
const camStopped = await p.evaluate(() => !ARV.stream);
// Arabic
await p.evaluate(() => setLang('ar', false)); await p.waitForTimeout(300);
await p.screenshot({path: `${out}/ar5-arabic-home.png`});
console.log(JSON.stringify({btnText, cam, visible1, moved: before !== after, dug, found: found.slice(0, 80), closed, camStopped, errors}, null, 1));
await b.close();
