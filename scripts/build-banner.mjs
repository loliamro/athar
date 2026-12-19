// Builds screenshots/banner.png from REAL screenshots of the deployed app (run scripts/capture-current.mjs first).
// Athar palette and fonts (Reem Kufi, Bricolage Grotesque, IBM Plex Mono) from the repository; nothing is generated or mocked up.
import {chromium} from '@playwright/test';
import {writeFileSync, unlinkSync} from 'node:fs';
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="assets/fonts/fonts.css"><style>
:root{--v:#ED432B;--u:#2538D9;--s:#F3C43D;--i:#F5EFE3;--k:#191919;--d:#425D43}
*{box-sizing:border-box;margin:0}
body{width:1600px;height:720px;background:var(--i);color:var(--k);font-family:'Bricolage Grotesque',sans-serif;position:relative;overflow:hidden}
.weave{position:absolute;left:0;right:0;height:26px;background:url(assets/dune/editorial/rule-teeth.svg) 0 0/auto 100% repeat-x}
.top{top:0}.bot{bottom:56px}
.brand{position:absolute;left:64px;top:56px;display:flex;align-items:baseline;gap:14px}
.brand b{font-size:50px;font-weight:800;letter-spacing:-.04em}.brand span{font-family:'Reem Kufi';font-size:54px;font-weight:700;color:var(--v)}
.ar{position:absolute;left:64px;top:122px;width:740px;font-family:'Reem Kufi';font-weight:700;color:var(--v);font-size:116px;line-height:1.12;direction:rtl;text-align:right;white-space:nowrap}
.en{position:absolute;left:64px;top:402px;width:740px;font-weight:800;font-size:56px;letter-spacing:-.04em;line-height:1}
.modes{position:absolute;left:64px;top:500px;display:flex;gap:44px}
.mode{border-top:8px solid var(--v);padding-top:10px;min-width:260px}.mode.c{border-color:var(--u)}
.mode b{font-family:'Reem Kufi';font-size:44px;font-weight:700;display:block;line-height:1.1}
.mode span{font-family:'IBM Plex Mono';font-size:15px;letter-spacing:.16em}
.phones{position:absolute;right:56px;top:70px;display:flex;gap:30px}
.ph{width:206px;border:6px solid var(--k);background:#000;box-shadow:10px 10px 0 var(--s);position:relative}
.ph img{display:block;width:100%;height:446px;object-fit:cover;object-position:top}
.ph:nth-child(1){margin-top:34px;box-shadow:10px 10px 0 var(--v)}.ph:nth-child(2){margin-top:0}.ph:nth-child(3){margin-top:60px;box-shadow:10px 10px 0 var(--u)}
.cap{position:absolute;left:-6px;right:-6px;bottom:-38px;font-family:'IBM Plex Mono';font-size:13px;letter-spacing:.14em;text-align:center}
.foot{position:absolute;left:0;right:0;bottom:0;height:56px;background:var(--k);color:var(--i);font-family:'IBM Plex Mono';font-size:18px;letter-spacing:.16em;display:flex;align-items:center;justify-content:center;gap:28px}
.foot i{width:10px;height:10px;background:var(--s);display:inline-block}
</style></head><body>
<div class="weave top"></div>
<div class="brand"><b>athar</b><span>أثر</span></div>
<div class="ar">ما أحد عنده<br>القصة كاملة</div>
<div class="en">Nobody has the full story.</div>
<div class="modes"><div class="mode"><b>التحقيق</b><span>INVESTIGATION</span></div><div class="mode c"><b>المجتمع</b><span>COMMUNITY</span></div></div>
<div class="phones">
 <div class="ph"><img src="screenshots/current/play.png" alt=""><div class="cap">THE CASE · YOUR HALF</div></div>
 <div class="ph"><img src="screenshots/current/missing-half.png" alt=""><div class="cap">THE TWO HALVES JOIN</div></div>
 <div class="ph"><img src="screenshots/current/community.png" alt=""><div class="cap">COMMUNITY · STORIES</div></div>
</div>
<div class="weave bot"></div>
<div class="foot"><span>TATWEER HACKATHON</span><i></i><span>EDITION 2</span><i></i><span>COMMUNITY TRACK</span><i></i><span>TEAM SDG</span></div>
</body></html>`;
writeFileSync('_banner.html', html);
const b = await chromium.launch({channel: 'msedge'});
const p = await (await b.newContext({viewport: {width: 1600, height: 720}, deviceScaleFactor: 2})).newPage();
await p.goto('file:///' + process.cwd().replace(/\\/g, '/') + '/_banner.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
await p.screenshot({path: 'screenshots/banner.png'});
await b.close(); unlinkSync('_banner.html'); console.log('banner built');
