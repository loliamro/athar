// Creates the labelled Demo farm on the shared database and writes a private hand-over link that makes any device
// its Seal screen (app/business.html#farm=...). Run once:  node scripts/make-demo-farm.mjs  (preview server on 8765)
// The link holds the farm's signing key and its owner session: it is written only to demo-farm/ (git-ignored).
// Open it on ONE device. If the session ever stops working, the Seal still works; run this again for a new farm.
import {chromium} from '@playwright/test';
import {mkdirSync, writeFileSync} from 'node:fs';

const LIVE = 'https://loliamro.github.io/athar/app/business.html';
const b = await chromium.launch({channel: 'msedge'});
const p = await (await b.newContext()).newPage();
p.on('pageerror', e => console.log('page error:', e.message));
await p.goto('http://127.0.0.1:8765/app/business.html');
await p.waitForFunction(() => typeof NASIB !== 'undefined' && typeof ATHAR !== 'undefined');

const out = await p.evaluate(async () => {
  const kp = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']);
  const pub = ATHAR.b64u.enc(await crypto.subtle.exportKey('raw', kp.publicKey));
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  await NASIB.init();
  const cfg = {name_ar: 'مزرعة تجريبية · ليوا', region: 'liwa', kind: 'farm', menu: [
    {id: 'i1', name: '(Demo) 1 kg Khalas dates', aed: 45, kind: 'product'},
    {id: 'i2', name: '(Demo) Morning at the palms with the farmer', aed: 60, kind: 'experience'},
    {id: 'i3', name: '(Demo) Adopt palm #12 for a season', aed: 150, kind: 'adopt'}]};
  // no location on purpose: the Demo farm can be scanned anywhere (so testers far from Liwa can play)
  const place = {id: 'demo-liwa-farm', name: 'Demo farm · Liwa', category: 'farm', pub, lat: null, lon: null, rewards: []};
  await NASIB.registerPlace({id: place.id, name: place.name, name_ar: cfg.name_ar, kind: 'farm', region: 'liwa', pub, lat: null, lon: null, menu: cfg.menu});
  await NASIB.hostStory(place.id, {on_air: true, per_day: 200, spring_open: false,
    fragment: '(Demo) My grandfather counted the rows from the well, the way you just did. Ask me and I will show you the oldest palm.',
    spring_words: '(Demo) We climb at 7 in the morning, before it gets hot. Watch from the shade.',
    product: '(Demo) A box of Khalas packed the old way', product_aed: 45});
  const auth = localStorage.getItem('athar.nasib.auth');
  const payload = ATHAR.b64u.enc(new TextEncoder().encode(JSON.stringify({place, jwk, cfg, auth})));
  return {payload, id: place.id};
});
await b.close();

const link = LIVE + '#farm=' + out.payload;
mkdirSync('demo-farm', {recursive: true});
writeFileSync('demo-farm/LINK.txt', link + '\n');
writeFileSync('demo-farm/open-on-the-farm-device.html', `<!DOCTYPE html><meta charset="utf-8"><title>Demo farm hand-over (private)</title>
<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"></script>
<body style="font-family:system-ui;max-width:560px;margin:30px auto;padding:0 16px">
<h1>Demo farm · Liwa: open on the farm's device</h1>
<p><b>Private.</b> This link contains the Demo farm's signing key. Scan it with the phone or tablet that will show the farm's Seal, once. Do not post it.</p>
<div id="q"></div><p><a href="${link}">Or open the link on this device</a></p>
<script>const q=qrcode(0,'L');q.addData(${JSON.stringify(link)});q.make();document.getElementById('q').innerHTML=q.createSvgTag({cellSize:3,margin:2});</script>`);
console.log('Demo farm created:', out.id, '\nlink written to demo-farm/LINK.txt and demo-farm/open-on-the-farm-device.html');
