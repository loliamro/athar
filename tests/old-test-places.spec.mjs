// Added 24 December 2026: places left behind by automated tests are not offered to visitors; real and new places are.
import {test, expect} from '@playwright/test';
test('people choose only from real places, not from old test ones', async ({page}, info) => {
  test.skip(info.project.name !== 'phone-390', 'runs once: it reads the shared database');
  await page.goto('/emergency.html'); await page.waitForFunction(() => typeof NASIB !== 'undefined'); await page.evaluate(() => NASIB.init());
  const r = await page.evaluate(async () => { const old = new Date(Date.now() - 864e5).toISOString(), now = new Date().toISOString(), o = (name, created_at) => NASIB.offered({name, created_at});
    return {hidden: [o('Tkl4cg Hamad palm farm', old), o('R5ehqs Test farm', old)], shown: [o('Tkl4cg Hamad palm farm', now), o('Al Khairat House', old), o('Hamad palm farm', old), o('Demo farm · Liwa', old), o('Khalid Saeed date farm shop', old)], names: (await NASIB.twinPlaces()).map(p => p.name)}; });
  expect(r.hidden).toEqual([false, false]); expect(r.shown).toEqual([true, true, true, true, true]);
  expect(r.names).toContain('Demo farm · Liwa'); expect(r.names).not.toContain('Tkl4cg Hamad palm farm');
});
