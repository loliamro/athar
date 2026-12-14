// Athar browser tests. Uses the Microsoft Edge already installed (no browser download).
//   npm test            all journeys at three phone sizes
//   npx playwright test --project=phone-390   one size
import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  fullyParallel: false,
  workers: 2,
  reporter: [['list'], ['html', {open: 'never'}]],
  use: {baseURL: 'http://127.0.0.1:8766', channel: 'msedge', trace: 'retain-on-failure', screenshot: 'only-on-failure',
    // a fake microphone and camera, so recording and the Seal scanner can be tested
    launchOptions: {args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']}},
  webServer: {command: 'node scripts/serve.mjs 8766', url: 'http://127.0.0.1:8766/index.html', reuseExistingServer: true},
  projects: [
    {name: 'phone-320', use: {viewport: {width: 320, height: 568}, deviceScaleFactor: 2, isMobile: false, hasTouch: true}},
    {name: 'phone-390', use: {viewport: {width: 390, height: 844}, deviceScaleFactor: 2, hasTouch: true}},
    {name: 'phone-430', use: {viewport: {width: 430, height: 932}, deviceScaleFactor: 2, hasTouch: true}},
  ],
});
