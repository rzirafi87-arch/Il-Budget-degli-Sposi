import { defineConfig } from '@playwright/test';
import { browserProcessEnv } from './playwright.browser-env';
export default defineConfig({
  testDir: './e2e', testMatch: ['celebration-lifecycle.spec.ts', 'celebration-details.spec.ts', 'event-rsvp.spec.ts', 'event-guest-updates.spec.ts'], timeout: 180000,
  expect: { timeout: 15000 }, fullyParallel: false, maxFailures: 1, workers: 1, retries: 0, forbidOnly: true,
  reporter: [['list'], ['json', { outputFile: 'celebration-isolated-results.json' }]],
  use: { baseURL: 'http://127.0.0.1:3000', actionTimeout: 15000, navigationTimeout: 20000, browserName: 'chromium', trace: 'off', screenshot: 'off', video: 'off', launchOptions: { env: browserProcessEnv() } },
  projects: [360, 390].map(width => ({ name: `chromium-mobile-${width}`, use: { viewport: { width, height: 844 }, isMobile: true, hasTouch: true } })),
  webServer: { command: 'npm run start -- -H 127.0.0.1', url: 'http://127.0.0.1:3000/it/anteprima/feste', reuseExistingServer: false, timeout: 120000 },
});
