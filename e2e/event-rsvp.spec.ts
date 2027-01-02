import { openCreatedFesta } from './festaHelpers';
import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { getCelebrationCopy } from '../src/features/events/celebrations/copy';
import { workspaceCopy } from '../src/features/events/celebrations/workspaceCopy';
import { celebrationScenarios, type CelebrationType } from '../src/features/events/celebrations/model';
import { startCopy } from '../src/features/events/celebrations/CelebrationStart';
import { fill, getRsvpCopy } from '../src/features/rsvp/copy';

// Event page with online RSVP: the organiser creates the link, a guest with no account replies
// from a separate browser, the reply lands in the guest list. Italian, 390 CSS pixels.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!, service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
function admin() { expect(['127.0.0.1', 'localhost']).toContain(new URL(url).hostname); return createClient(url, service, { auth: { persistSession: false } }); }
const c = workspaceCopy('it'), s = startCopy.it, r = getRsvpCopy('it');

for (const type of ['birthday', 'communion'] as CelebrationType[]) {
  test(`${type} guest replies from the event page`, async ({ page, browser }, info) => {
    test.skip(info.project.name !== 'chromium-mobile-390', 'One viewport keeps the run proportionate.');
    const db = admin(), email = `rsvp-${randomUUID()}@example.invalid`, password = `Synthetic-${randomUUID()}!`;
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { celebration_isolated: true } }); expect(created.error).toBeNull();
    const uid = created.data.user!.id, errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    try {
      await page.goto('/it/anteprima/feste');
      await page.getByLabel(c.email, { exact: true }).fill(email); await page.getByLabel(c.password, { exact: true }).fill(password); await page.getByRole('button', { name: c.login, exact: true }).click(); await expect(page.getByRole('button', { name: c.logout, exact: true })).toBeVisible();
      const p = getCelebrationCopy('it', type);
      await page.getByRole('combobox', { name: s.type, exact: true }).selectOption(type); await page.getByRole('combobox', { name: p.role, exact: true }).selectOption('organizer');
      await page.getByRole('group', { name: p.scenario, exact: true }).getByRole('checkbox', { name: (p as unknown as Record<string, string>)[celebrationScenarios(type)[1]], exact: true }).check(); await page.getByLabel(p.name, { exact: true }).fill('Ada'); await page.getByRole('combobox', { name: s.country, exact: true }).selectOption('IT');
      const creation = page.waitForResponse(res => res.url().endsWith('/api/my/celebration-create') && res.request().method() === 'POST');
      await page.getByRole('button', { name: s.create, exact: true }).click(); const res = await creation; expect(res.status(), `celebration-create: ${await res.text()}`).toBe(200); await openCreatedFesta(page);
      const eventId = new URL(page.url()).searchParams.get('eventId')!;

      const section = page.getByRole('region', { name: r.sectionTitle, exact: true });
      await expect(section).toBeVisible();
      await section.getByRole('button', { name: r.createLink, exact: true }).click();
      const link = await section.getByRole('textbox', { name: r.copyLink, exact: true }).inputValue();
      expect(link).toMatch(/\/it\/evento\/[A-Za-z0-9_-]{40,64}$/);
      await expect(section.getByRole('link', { name: r.whatsapp, exact: true })).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=/);
      await section.scrollIntoViewIfNeeded();
      await section.screenshot({ path: `test-results/details-screenshots/rsvp-organizer-empty-${type}.png` });

      // A guest with no account, in a separate browser.
      const guestContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const guest = await guestContext.newPage();
      await guest.goto(new URL(link).pathname);
      await expect(guest.getByRole('heading', { level: 1 })).toContainText('Ada');
      await guest.getByLabel(r.name, { exact: true }).fill('Bruno Neri');
      await guest.getByRole('radio', { name: r.yes }).first().check();
      if (type === 'communion') await guest.getByRole('group', { name: r.ceremonyQuestion }).getByRole('radio', { name: r.yes }).check();
      await guest.getByLabel(r.adults, { exact: true }).fill('2'); await guest.getByLabel(r.children, { exact: true }).fill('1');
      await guest.getByLabel(r.dietary, { exact: true }).fill('Senza glutine');
      await guest.getByRole('button', { name: r.send, exact: true }).click();
      await expect(guest.getByRole('status')).toContainText(fill(r.thanksYes, { name: 'Bruno Neri', count: 3 }));
      expect(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await guest.screenshot({ path: `test-results/details-screenshots/rsvp-guest-${type}.png`, fullPage: true });
      // The same phone changes its mind: no duplicates.
      await guest.getByRole('radio', { name: r.no }).first().check();
      await guest.getByRole('button', { name: r.update, exact: true }).click();
      await expect(guest.getByRole('status')).toContainText(fill(r.thanksNo, { name: 'Bruno Neri' }));
      await guestContext.close();

      const guests = await db.from('guests').select('name,attending,rsvp_received').eq('event_id', eventId);
      expect(guests.error).toBeNull();
      expect(guests.data).toEqual([{ name: 'Bruno Neri', attending: false, rsvp_received: true }]);
      await page.reload(); await expect(section).toBeVisible();
      await expect(section.getByText(`Bruno Neri · ${r.notComing}`)).toBeVisible();
      await section.screenshot({ path: `test-results/details-screenshots/rsvp-organizer-${type}.png` });
      expect(errors).toEqual([]);
      console.info(`PASS_EVENT_RSVP ${type}`);
    } finally {
      expect((await db.from('events').delete().eq('owner_id', uid)).error).toBeNull(); expect((await db.auth.admin.deleteUser(uid)).error).toBeNull();
    }
  });
}
