// Missing Minutes evaluation: runs lab/mm-eval in Edge and prints the scores.
// node scripts/mm-eval.mjs <out.json> [scenarios-unseen]   (needs node scripts/serve.mjs 8765 running and ./models-local, see lab/mm-eval/RESULTS.md)
import {chromium} from '@playwright/test';
import {writeFileSync} from 'node:fs';
const b = await chromium.launch({channel: 'msedge'}); const p = await b.newPage();
p.on('pageerror', e => console.log('ERR', e.message.slice(0, 300)));
await p.goto('http://127.0.0.1:8765/lab/mm-eval/index.html?local=1' + (process.argv[3] ? '&set=' + process.argv[3] : ''));
await p.waitForFunction(() => window.__eval, null, {timeout: 560000});
const r = await p.evaluate(() => window.__eval);
writeFileSync(process.argv[2], JSON.stringify(r, null, 1));
for (const [n, s] of Object.entries(r.systems)) console.log(n, '\n dev ', JSON.stringify(s.dev), '\n test', JSON.stringify(s.test));
await b.close();
