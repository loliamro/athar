// "What did you think?": anonymous, saved for the team, unreadable through the app, and marked as test data here.
import {test, expect} from '@playwright/test';
test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-390', 'runs once: it writes to the shared database'));

test('feedback from the profile: a rating, a sentence, a part; saved as test data; nobody can read it back', async ({page}) => {
  await page.goto((process.env.LIVE ? 'https://loliamro.github.io/athar' : '') + '/index.html?nosplash&v=' + Date.now()); await page.evaluate(() => localStorage.setItem('athar.lang', 'en')); await page.reload();
  await page.click('#si-skip');
  await page.evaluate(() => show('me'));
  await page.click('#v-me [data-fb-open]');
  await expect(page.locator('.fb')).toContainText('Anonymous: no name, email or phone');
  await expect(page.locator('#fb-send')).toBeDisabled();                       // one rating is the least it needs
  await expect(page.locator('.fb-rate')).toHaveCount(6);                       // six anonymous questions
  await page.click('.fb-rate[data-q="enjoyment"] [data-fb-r="4"]');
  await expect(page.locator('.fb-rate[data-q="enjoyment"] .on')).toHaveCount(4);
  await page.fill('#fb-note', 'Automated test: the line-up is clear.');
  await page.click('.fb-parts input[value="game"]');
  await page.click('#fb-send');
  await expect(page.locator('#toast')).toContainText('It goes straight to the team');
  // nobody reads feedback through the app, not even the person who sent it
  const read = await page.evaluate(async () => { const c = window.ATHAR_NASIB; const r = await fetch(c.url + '/rest/v1/feedback?select=*', {headers: {apikey: c.key, Authorization: 'Bearer ' + c.key}});
    return {status: r.status, body: await r.text()}; });
  expect(read.status === 401 || read.status === 403 || read.body === '[]').toBe(true);
  // a test browser marks itself, so the summary never counts this row
  expect(await page.evaluate(() => navigator.webdriver)).toBe(true);
});
