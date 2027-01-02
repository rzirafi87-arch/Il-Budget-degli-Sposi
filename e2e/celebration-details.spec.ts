import { openCreatedFesta } from './festaHelpers';
import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { getCelebrationCopy } from '../src/features/events/celebrations/copy';
import { workspaceCopy } from '../src/features/events/celebrations/workspaceCopy';
import { celebrationScenarios, type CelebrationType } from '../src/features/events/celebrations/model';
import { startCopy } from '../src/features/events/celebrations/CelebrationStart';
import { detailsCopy } from '../src/features/events/celebrations/detailsCopy';

// Event-specific details (PR 116): fill, save, reload and read back for each event type that has them,
// in Italian at 390 CSS pixels, with a screenshot of the section kept as a CI artifact for review.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!, service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
function admin() { expect(['127.0.0.1', 'localhost']).toContain(new URL(url).hostname); return createClient(url, service, { auth: { persistSession: false } }); }
const t = detailsCopy('it'), c = workspaceCopy('it'), s = startCopy.it;

type Case = { type: CelebrationType; fill: (d: ReturnType<Page['locator']>) => Promise<void>; expected: Record<string, unknown> };
const cases: Case[] = [
  { type: 'graduation', expected: { proclamation: { date: '2030-07-10', time: '11:00', place: 'Aula Magna' } }, fill: async d => {
    await d.getByLabel(t.procDate, { exact: true }).fill('2030-07-10'); await d.getByLabel(t.procTime, { exact: true }).fill('11:00'); await d.getByLabel(t.procPlace, { exact: true }).fill('Aula Magna');
  } },
  { type: 'confirmation', expected: { sponsor: { name: 'Zia Anna', role: 'godmother' } }, fill: async d => {
    await d.getByLabel(t.sponsorName, { exact: true }).fill('Zia Anna');
  } },
  { type: 'communion', expected: { advancedBy: 'family_a', reimbursements: [{ from: 'family_b', amount: 150, note: 'Fiori' }] }, fill: async d => {
    await d.getByLabel(t.advancedBy, { exact: false }).selectOption('family_a');
    await d.getByRole('button', { name: t.addReimbursement, exact: true }).click(); await d.getByLabel(`${t.amount} 1`, { exact: true }).fill('150'); await d.getByLabel(`${t.note} 1`, { exact: true }).fill('Fiori');
  } },
  { type: 'baby-shower', expected: { games: [{ name: 'Indovina la data', note: '' }], gifts: [{ item: 'Passeggino', giver: 'Nonni', status: 'promised' }] }, fill: async d => {
    await d.getByRole('button', { name: t.addGame, exact: true }).click(); await d.getByLabel(`${t.game} 1`, { exact: true }).fill('Indovina la data');
    await d.getByRole('button', { name: t.addGift, exact: true }).click(); await d.getByLabel(`${t.giftItem} 1`, { exact: true }).fill('Passeggino'); await d.getByLabel(`${t.giver} 1`, { exact: true }).fill('Nonni'); await d.getByLabel(`${t.giftStatus} 1`, { exact: false }).selectOption('promised');
  } },
  { type: 'retirement', expected: { groupGift: { description: 'Bicicletta', target: 300 }, contributions: [{ name: 'Ufficio', amount: 120, paid: true }, { name: 'Amici', amount: 80, paid: false }] }, fill: async d => {
    await d.getByLabel(t.giftDescription, { exact: true }).fill('Bicicletta'); await d.getByLabel(t.target, { exact: true }).fill('300');
    for (const [i, name, amount, paid] of [[1, 'Ufficio', '120', true], [2, 'Amici', '80', false]] as const) {
      await d.getByRole('button', { name: t.addContribution, exact: true }).click(); await d.getByLabel(`${t.contributor} ${i}`, { exact: true }).fill(name); await d.getByLabel(`${t.amount} ${i}`, { exact: true }).fill(amount);
      if (paid) await d.getByLabel(`${t.paidQuota} ${i}`, { exact: true }).check();
    }
    await expect(d.getByText(t.missing)).toBeVisible();
  } },
  { type: 'corporate', expected: { team: [{ name: 'Ada', role: 'approver' }], approval: { status: 'approved', by: 'Ada', note: '' } }, fill: async d => {
    await d.getByRole('button', { name: t.addMember, exact: true }).click(); await d.getByLabel(`${t.member} 1`, { exact: true }).fill('Ada'); await d.getByLabel(`${t.role} 1`, { exact: false }).selectOption('approver');
    await d.getByLabel(t.status, { exact: false }).selectOption('approved'); await d.getByLabel(t.approvedBy, { exact: true }).fill('Ada');
  } },
  { type: 'charity-gala', expected: { funds: [{ kind: 'pledge', source: 'Banca', amount: 1000, note: '' }] }, fill: async d => {
    await d.getByRole('button', { name: t.addFund, exact: true }).click(); await d.getByLabel(`${t.kind} 1`, { exact: false }).selectOption('pledge'); await d.getByLabel(`${t.source} 1`, { exact: true }).fill('Banca'); await d.getByLabel(`${t.amount} 1`, { exact: true }).fill('1000');
  } },
];

for (const { type, fill, expected } of cases) {
  test(`${type} event details save and reload`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium-mobile-390', 'One viewport keeps the run proportionate.');
    const db = admin(), email = `details-${randomUUID()}@example.invalid`, password = `Synthetic-${randomUUID()}!`;
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { celebration_isolated: true } }); expect(created.error).toBeNull();
    const uid = created.data.user!.id, errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    try {
      await page.goto('/it/anteprima/feste');
      await page.getByLabel(c.email, { exact: true }).fill(email); await page.getByLabel(c.password, { exact: true }).fill(password); await page.getByRole('button', { name: c.login, exact: true }).click(); await expect(page.getByRole('button', { name: c.logout, exact: true })).toBeVisible();
      const p = getCelebrationCopy('it', type);
      await page.getByRole('combobox', { name: s.type, exact: true }).selectOption(type); await page.getByRole('combobox', { name: p.role, exact: true }).selectOption('organizer');
      await page.getByRole('group', { name: p.scenario, exact: true }).getByRole('checkbox', { name: (p as unknown as Record<string, string>)[celebrationScenarios(type)[1]], exact: true }).check(); await page.getByLabel(p.name, { exact: true }).fill(`Prova ${type}`); await page.getByRole('combobox', { name: s.country, exact: true }).selectOption('IT');
      const creation = page.waitForResponse(r => r.url().endsWith('/api/my/celebration-create') && r.request().method() === 'POST');
      await page.getByRole('button', { name: s.create, exact: true }).click(); const res = await creation; expect(res.status(), `celebration-create: ${await res.text()}`).toBe(200); await openCreatedFesta(page);
      const eventId = new URL(page.url()).searchParams.get('eventId')!;
      const section = page.getByRole('region', { name: t.title, exact: true });
      await expect(section).toBeVisible(); await fill(section);
      const plan = page.getByRole('button', { name: p.save, exact: true }).locator('xpath=ancestor::form');
      await plan.getByRole('button', { name: p.save, exact: true }).click(); await expect(plan.getByRole('status')).toHaveText(p.saved);
      await page.reload(); await expect(section).toBeVisible();
      const stored = await db.from('celebration_party_plans').select('plan').eq('event_id', eventId).single(); expect(stored.error).toBeNull();
      expect(stored.data!.plan.details).toMatchObject(expected);
      await section.scrollIntoViewIfNeeded();
      await section.screenshot({ path: `test-results/details-screenshots/${type}.png` });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      expect(errors).toEqual([]);
      console.info(`PASS_EVENT_DETAILS ${type}`);
    } finally {
      expect((await db.from('events').delete().eq('owner_id', uid)).error).toBeNull(); expect((await db.auth.admin.deleteUser(uid)).error).toBeNull();
    }
  });
}
