// Missing Minutes: per-sentence decisions for chosen scenarios. node scripts/mm-debug.mjs S1,S2
import {chromium} from '@playwright/test';
const b = await chromium.launch({channel: 'msedge'}); const p = await b.newPage();
p.on('pageerror', e => console.log('ERR', e.message.slice(0, 300)));
await p.goto('http://127.0.0.1:8765/lab/mm-eval/debug.html?ids=' + (process.argv[2] || 'S1,S2,S3,S4'));
await p.waitForFunction(() => window.__dbg, null, {timeout: 300000});
for (const s of await p.evaluate(() => window.__dbg)) { console.log('==', s.id); s.clauses.forEach(c => console.log('  ', c)); console.log('  EVENTS', s.events.join(' ; ')); console.log('  GOLD  ', s.gold.join(' ; ')); console.log('  CONF', s.conflicts.join(' ; '), '| GOLD', s.goldConf.join(','), '| MISS', s.missing.join(','), '| GOLD', s.goldMissing.join(',')); }
await b.close();
