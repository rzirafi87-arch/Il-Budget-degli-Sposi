import { openCreatedFesta } from './festaHelpers';
import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { getCelebrationCopy } from '../src/features/events/celebrations/copy';
import { workspaceCopy } from '../src/features/events/celebrations/workspaceCopy';
import { celebrationScenarios } from '../src/features/events/celebrations/model';
import { startCopy } from '../src/features/events/celebrations/CelebrationStart';
import { fill, getRsvpCopy } from '../src/features/rsvp/copy';
import { formatPollDate, getUpdatesCopy } from '../src/features/rsvp/updatesCopy';

// Message to all guests and date poll: the organiser posts a message and proposes two dates, a guest
// with no account reads it and votes from a separate browser, the organiser chooses the date and the
// guest sees it. Nothing is sent to anyone by the app. Italian, 390 CSS pixels.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!, service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
function admin() { expect(['127.0.0.1', 'localhost']).toContain(new URL(url).hostname); return createClient(url, service, { auth: { persistSession: false } }); }
const c = workspaceCopy('it'), s = startCopy.it, r = getRsvpCopy('it'), u = getUpdatesCopy('it');

test('organiser message and date poll reach a guest', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'chromium-mobile-390', 'One viewport keeps the run proportionate.');
  const db = admin(), email = `updates-${randomUUID()}@example.invalid`, password = `Synthetic-${randomUUID()}!`;
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { celebration_isolated: true } }); expect(created.error).toBeNull();
  const uid = created.data.user!.id, errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto('/it/anteprima/feste');
    await page.getByLabel(c.email, { exact: true }).fill(email); await page.getByLabel(c.password, { exact: true }).fill(password); await page.getByRole('button', { name: c.login, exact: true }).click(); await expect(page.getByRole('button', { name: c.logout, exact: true })).toBeVisible();
    const p = getCelebrationCopy('it', 'birthday');
    await page.getByRole('combobox', { name: s.type, exact: true }).selectOption('birthday'); await page.getByRole('combobox', { name: p.role, exact: true }).selectOption('organizer');
    await page.getByRole('group', { name: p.scenario, exact: true }).getByRole('checkbox', { name: (p as unknown as Record<string, string>)[celebrationScenarios('birthday')[1]], exact: true }).check(); await page.getByLabel(p.name, { exact: true }).fill('Ada'); await page.getByRole('combobox', { name: s.country, exact: true }).selectOption('IT');
    const creation = page.waitForResponse(res => res.url().endsWith('/api/my/celebration-create') && res.request().method() === 'POST');
    await page.getByRole('button', { name: s.create, exact: true }).click(); const res = await creation; expect(res.status(), `celebration-create: ${await res.text()}`).toBe(200); await openCreatedFesta(page);

    const rsvp = page.getByRole('region', { name: r.sectionTitle, exact: true });
    const section = page.getByRole('region', { name: u.sectionTitle, exact: true });
    await expect(section).toBeVisible();
    await expect(section.getByText(u.needLink)).toBeVisible();
    await rsvp.getByRole('button', { name: r.createLink, exact: true }).click();
    const link = await rsvp.getByRole('textbox', { name: r.copyLink, exact: true }).inputValue();
    await expect(section.getByText(u.needLink)).toHaveCount(0);

    await section.getByLabel(u.messageLabel, { exact: true }).fill('Ritrovo alle 18 davanti al bar.');
    await section.getByRole('button', { name: u.publish, exact: true }).click();
    await expect(section.getByText('Ritrovo alle 18 davanti al bar.')).toBeVisible();
    await expect(section.getByRole('link', { name: u.share, exact: true })).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=Ritrovo/);

    const first = { date: '2027-05-01', time: '18:00' }, second = { date: '2027-05-08', time: '' };
    await section.getByLabel(`${u.date} 1`, { exact: true }).fill(first.date);
    await section.getByLabel(u.time, { exact: true }).first().fill(first.time);
    await section.getByLabel(`${u.date} 2`, { exact: true }).fill(second.date);
    await section.getByRole('button', { name: u.savePoll, exact: true }).click();
    await expect(section.getByText(formatPollDate('it', first), { exact: true })).toBeVisible();
    await expect(section.getByRole('link', { name: u.sharePoll, exact: true })).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=/);
    await section.scrollIntoViewIfNeeded();
    await section.screenshot({ path: 'test-results/details-screenshots/updates-organizer-open.png' });

    // A guest with no account, in a separate browser.
    const guestContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const guest = await guestContext.newPage();
    guest.on('pageerror', e => errors.push(e.message));
    await guest.goto(new URL(link).pathname);
    await expect(guest.getByRole('region', { name: u.guestMessagesTitle })).toContainText('Ritrovo alle 18 davanti al bar.');
    const poll = guest.getByRole('region', { name: u.guestPollTitle });
    await poll.getByLabel(u.yourName, { exact: true }).fill('Bruno Neri');
    await poll.getByRole('group', { name: formatPollDate('it', first) }).getByRole('radio', { name: u.no, exact: true }).check();
    await poll.getByRole('group', { name: formatPollDate('it', second) }).getByRole('radio', { name: u.yes, exact: true }).check();
    await poll.getByRole('button', { name: u.sendVote, exact: true }).click();
    await expect(poll.getByRole('status')).toContainText(fill(u.voteThanks, { name: 'Bruno Neri' }));
    // The same phone changes its vote: still one vote.
    await poll.getByRole('group', { name: formatPollDate('it', first) }).getByRole('radio', { name: u.maybe, exact: true }).check();
    await poll.getByRole('button', { name: u.updateVote, exact: true }).click();
    await expect(poll.getByRole('status')).toContainText(fill(u.voteThanks, { name: 'Bruno Neri' }));
    expect(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await guest.screenshot({ path: 'test-results/details-screenshots/updates-guest-vote.png', fullPage: true });

    const votes = await db.from('event_date_poll_votes').select('name');
    expect(votes.error).toBeNull();
    expect((votes.data || []).filter(v => v.name === 'Bruno Neri')).toHaveLength(1);

    // The organiser sees the vote and chooses the date.
    await page.reload(); await expect(section).toBeVisible();
    await expect(section.getByText('Bruno Neri')).toBeVisible();
    await section.getByRole('listitem').filter({ hasText: formatPollDate('it', second) }).getByRole('button', { name: u.choose, exact: true }).click();
    await expect(section.getByText(fill(u.chosenOrganiser, { date: formatPollDate('it', second) }))).toBeVisible();
    await expect(section.getByRole('link', { name: u.shareChosen, exact: true })).toBeVisible();
    await section.screenshot({ path: 'test-results/details-screenshots/updates-organizer-chosen.png' });

    await guest.reload();
    await expect(guest.getByRole('region', { name: u.guestPollTitle })).toContainText(fill(u.chosenGuest, { date: formatPollDate('it', second) }));
    await guest.screenshot({ path: 'test-results/details-screenshots/updates-guest-chosen.png', fullPage: true });
    await guestContext.close();
    expect(errors).toEqual([]);
    console.info('PASS_EVENT_GUEST_UPDATES');
  } finally {
    expect((await db.from('events').delete().eq('owner_id', uid)).error).toBeNull(); expect((await db.auth.admin.deleteUser(uid)).error).toBeNull();
  }
});
