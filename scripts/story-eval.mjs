// Runs lab/story-eval in Edge with the locally mirrored model (this machine's network blocks the model servers).
import {chromium} from '@playwright/test';
const b = await chromium.launch({channel: 'msedge'}), p = await b.newPage();
await p.goto('http://127.0.0.1:8765/lab/story-eval/index.html?local=1');
await p.waitForFunction(() => window.RESULT, null, {timeout: 300000});
console.log(await p.locator('#out').textContent());
await b.close();
