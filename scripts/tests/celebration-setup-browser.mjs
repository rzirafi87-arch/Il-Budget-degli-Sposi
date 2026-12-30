/** Local UI check only: no authenticated sessions or remote databases.
 * Start Next dev with CELEBRATION_PREVIEW=1 and synthetic localhost Supabase
 * configuration, then set CELEBRATION_BROWSER_BASE_URL to its localhost origin.
 * Uses bundled Playwright browser, or PLAYWRIGHT_CHROMIUM_EXECUTABLE.
 */
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const base = new URL(process.env.CELEBRATION_BROWSER_BASE_URL || 'http://127.0.0.1:3015');
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname) && base.protocol === 'http:', 'Local test origin required');
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
let checks = 0;
try {
  for (const width of [360, 390]) {
    for (const locale of ['it', 'en', 'fr', 'es', 'de']) {
      const context = await browser.newContext({ viewport: { width, height: 844 } });
      // Local UI assets only. No external analytics or database requests.
      await context.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
      const page = await context.newPage();
      const failures = [];
      page.on('pageerror', error => failures.push(error.message));
      const response = await page.goto(`${base.origin}/${locale}/anteprima/feste?type=fifty`, { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200); checks++;
      const selects = page.locator('main form select');
      assert.equal(await selects.nth(0).inputValue(), 'fifty'); checks++;
      await selects.nth(0).selectOption('birthday');
      await selects.nth(1).selectOption('organizer');
      await page.locator('main form input').fill('Synthetic');
      await selects.nth(2).selectOption('restaurant');
      assert.equal(await selects.nth(2).inputValue(), 'restaurant'); checks++;
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)); checks++;
      await page.locator('main form button[type=submit]').click();
      const alert = page.locator('main form [role=alert]');
      await alert.waitFor();
      assert.equal(await alert.locator('a').getAttribute('href'), `/${locale}/auth`); checks++;
      assert.deepEqual(failures, []); checks++;
      await context.close();
    }
  }
  console.log(JSON.stringify({ status: 'PASS_LOCAL_ANONYMOUS_SETUP', checks, widths: [360, 390], locales: ['it', 'en', 'fr', 'es', 'de'], limits: ['not_authenticated_lifecycle', 'not_real_safari_ios', 'no_remote_database'] }));
} finally { await browser.close(); }
