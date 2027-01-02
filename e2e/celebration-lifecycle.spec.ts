import { test, expect, type Page } from '@playwright/test';
import { openCreatedFesta } from './festaHelpers';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { getCelebrationCopy } from '../src/features/events/celebrations/copy';
import { workspaceCopy } from '../src/features/events/celebrations/workspaceCopy';
import { celebrationScenarios, isCelebrationType, isPreweddingType, type CelebrationLocale, type CelebrationType } from '../src/features/events/celebrations/model';
import { startCopy } from '../src/features/events/celebrations/CelebrationStart';
import { navigationCopy } from '../src/features/events/celebrations/navigationCopy';
import { expenseCategories } from '../src/features/events/celebrations/categories';
import { isNewEventType, newEventTypes } from '../src/features/events/celebrations/newEventsCopy';
import { isCeremonyType } from '../src/features/events/celebrations/ceremonyCopy';
import { ceremonyWorkspaceCopy } from '../src/features/events/celebrations/ceremonyWorkspaceCopy';
import { blankPlan } from '../src/features/events/baptism/model';
import { festaLabel, festaSectionsFor } from '../src/features/events/celebrations/festaMenu';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
function admin() { expect(['127.0.0.1', 'localhost']).toContain(new URL(url).hostname); return createClient(url, service, { auth: { persistSession: false }, global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(20000) }) } }); }
async function identity() {
  console.info('CELEBRATION_STEP create synthetic Auth identity');
  const email = `celebration-${randomUUID()}@example.invalid`, password = `Synthetic-${randomUUID()}!`;
  const db = admin(), result = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { celebration_isolated: true } });
  expect(result.error).toBeNull(); expect(result.data.user).toBeTruthy();
  return { email, password, id: result.data.user!.id };
}
async function cleanup(id: string) {
  const db = admin(), who = await db.auth.admin.getUserById(id); expect(who.data.user?.user_metadata.celebration_isolated).toBe(true);
  expect((await db.from('events').delete().eq('owner_id', id)).error).toBeNull();
  expect((await db.auth.admin.deleteUser(id)).error).toBeNull();
  expect((await db.from('events').select('id', { count: 'exact', head: true }).eq('owner_id', id)).count).toBe(0);
}
async function login(page: Page, who: { email: string; password: string }, locale: CelebrationLocale) {
  console.info('CELEBRATION_STEP browser sign-in');
  const c = workspaceCopy(locale); await page.getByLabel(c.email, { exact: true }).fill(who.email); await page.getByLabel(c.password, { exact: true }).fill(who.password); await page.getByRole('button', { name: c.login, exact: true }).click(); await expect(page.getByRole('button', { name: c.logout, exact: true })).toBeVisible();
}
const editor = (page: Page, locale: string) => page.getByRole('form', { name: workspaceCopy(locale).edit, exact: true });
async function saveEditor(page: Page, locale: string) { const form = editor(page, locale); await form.getByRole('button', { name: workspaceCopy(locale).save, exact: true }).click(); await expect(form).toHaveCount(0); await expect(page.getByRole('region', { name: workspaceCopy(locale).dashboard, exact: true })).toBeVisible(); }
async function createParty(page: Page, locale: CelebrationLocale, type: CelebrationType, name: string) {
  const p = getCelebrationCopy(locale, type), s = startCopy[locale];
  await page.getByRole('combobox', { name: s.type, exact: true }).selectOption(type); await page.getByRole('combobox', { name: p.role, exact: true }).selectOption(isPreweddingType(type) && locale === 'it' ? 'celebrant' : 'organizer'); await page.getByRole('group', { name: p.scenario, exact: true }).getByRole('checkbox', { name: (p as unknown as Record<string, string>)[isPreweddingType(type) ? 'weekend' : ({ birthday: 'home', graduation: 'dinner', communion: 'restaurant', confirmation: 'lunch', anniversary: 'family' } as Record<string, string>)[type] ?? (isNewEventType(type) ? celebrationScenarios(type)[1] : 'restaurant')], exact: true }).check(); await page.getByLabel(p.name, { exact: true }).fill(name); await page.getByRole('combobox', { name: s.country, exact: true }).selectOption('IT');
  console.info('CELEBRATION_STEP create celebration through browser');
  const creation = page.waitForResponse(r => r.url().endsWith('/api/my/celebration-create') && r.request().method() === 'POST');
  await page.getByRole('button', { name: s.create, exact: true }).click(); expect((await creation).status(), 'Atomic celebration-create API').toBe(200); await openCreatedFesta(page);
  await expect(page.getByRole('region', { name: workspaceCopy(locale).dashboard, exact: true })).toBeVisible();
  return new URL(page.url()).searchParams.get('eventId')!;
}
// The nine newer event types share the anniversary code path: one locale each keeps the browser run proportionate.
const lifecycleCases = [...(['it', 'en', 'fr', 'es', 'de'] as const).flatMap(locale => (['birthday', 'fifty', 'bachelor-party', 'bachelorette-party', 'graduation', 'communion', 'confirmation', 'anniversary'] as const).map(type => [locale, type] as const)),
  ...newEventTypes.map((type, index) => [(['it', 'en', 'fr', 'es', 'de'] as const)[index % 5], type] as const),
  ['it', 'baptism'] as const];
for (const [locale, type] of lifecycleCases) {
  test(`${type} authenticated lifecycle ${locale}`, async ({ page }) => {
    const who = await identity(), c = workspaceCopy(locale), p = getCelebrationCopy(locale, type);
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    try {
      console.info('CELEBRATION_STEP open private route'); await page.goto(`/${locale}/anteprima/feste`); await login(page, who, locale);
      const eventId = await createParty(page, locale, type, `Synthetic ${type}`), partyUrl = page.url();
      console.info('CELEBRATION_STEP save budget'); await page.getByRole('button', { name: `${c.edit} · ${c.budget}`, exact: true }).click();
      await editor(page, locale).getByLabel(c.budget, { exact: true }).fill('2000');
      const sectionNav = page.getByRole('navigation', { name: navigationCopy(locale).sections, exact: true });
      await sectionNav.getByRole('link', { name: c.expenses, exact: true }).click();
      await expect(editor(page, locale).getByLabel(c.budget, { exact: true })).toHaveValue('2000');
      await saveEditor(page, locale);
      await page.getByRole('button', { name: c.addExpense, exact: true }).click();
      let form = editor(page, locale); await form.getByLabel(c.description, { exact: true }).fill('Synthetic menu'); await form.getByRole('combobox', { name: c.category, exact: true }).selectOption(expenseCategories(type)[0]); await form.getByLabel(c.amount, { exact: true }).fill('1000'); await form.getByRole('combobox', { name: c.stage, exact: true }).selectOption('quote'); await saveEditor(page, locale);
      const expense = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Synthetic menu', exact: true }) });
      await expect(expense.getByRole('button', { name: c.payment, exact: true })).toHaveCount(0);
      await expense.getByRole('button', { name: c.edit, exact: true }).click(); await editor(page, locale).getByRole('combobox', { name: c.stage, exact: true }).selectOption('committed'); await saveEditor(page, locale);
      await expense.getByRole('button', { name: c.payment, exact: true }).click(); form = editor(page, locale); await form.getByLabel(c.amount, { exact: true }).fill('250'); await form.getByLabel(c.paymentDate, { exact: true }).fill('2030-01-15'); await form.getByLabel(c.paymentNote, { exact: true }).fill('PRIVATE_PAYMENT'); await saveEditor(page, locale);
      const db = admin(); let costs = await db.from('expenses').select('id,paid_amount,payment_installments').eq('event_id', eventId); expect(costs.error).toBeNull(); expect(costs.data).toHaveLength(1); expect(Number(costs.data![0].paid_amount)).toBe(250); expect(costs.data![0].payment_installments).toHaveLength(1);
      await expense.getByRole('button', { name: c.payment, exact: true }).click(); form = editor(page, locale); await form.getByLabel(c.amount, { exact: true }).fill('750'); await form.getByLabel(c.paymentDate, { exact: true }).fill('2030-01-16'); await saveEditor(page, locale);
      await expect(expense.getByRole('button', { name: c.payment, exact: true })).toHaveCount(0);
      await page.getByRole('button', { name: c.addGuest, exact: true }).click(); form = editor(page, locale); await form.getByLabel(c.guestName, { exact: true }).fill('Synthetic guest');
      if (isCeremonyType(type)) {
        // Ceremony events reply separately for the celebration and the party, with the meal.
        const cw = ceremonyWorkspaceCopy(locale), moment = cw.moments[type];
        await form.getByRole('combobox', { name: `${cw.replyFor}: ${moment.ceremony}`, exact: true }).selectOption('yes'); await form.getByRole('combobox', { name: `${cw.replyFor}: ${moment.party}`, exact: true }).selectOption('yes'); await form.getByRole('combobox', { name: cw.menu, exact: true }).selectOption('child'); await saveEditor(page, locale);
        const stored = await admin().from('guests').select('ceremony_rsvp,menu_preferences,attending').eq('event_id', eventId); expect(stored.error).toBeNull(); expect(stored.data).toEqual([{ ceremony_rsvp: 'yes', menu_preferences: ['child'], attending: true }]);
      } else { await form.getByRole('combobox', { name: c.rsvp, exact: true }).selectOption('yes'); await saveEditor(page, locale); }
      for (const kind of ['suppliers', 'locations'] as const) {
        await page.getByRole('button', { name: `${c.addContact} · ${c[kind]}`, exact: true }).click(); form = editor(page, locale); await form.getByLabel(c.contactName, { exact: true }).fill(`Synthetic ${kind}`); await form.getByLabel(c.address, { exact: true }).fill('Synthetic address'); await saveEditor(page, locale);
      }
      console.info('CELEBRATION_STEP save programme, checklist and private invitation'); const plan = page.getByRole('button', { name: p.save, exact: true }).locator('xpath=ancestor::form');
      await plan.getByLabel(p.date, { exact: false }).first().fill('2030-05-18'); await plan.getByLabel(p.time, { exact: true }).fill('18:00'); await plan.getByLabel(p.venue, { exact: true }).fill('Synthetic venue'); await plan.getByLabel(p.replyBy, { exact: true }).fill('2030-05-10'); await plan.getByLabel(p.replyContact, { exact: true }).fill('Synthetic organizer'); await plan.getByLabel(p.notes, { exact: true }).fill('PRIVATE_PLAN');
      await plan.getByRole('button', { name: p.add, exact: true }).click(); await plan.getByLabel(`${p.activity} 1`, { exact: true }).fill('Synthetic cake'); if (isPreweddingType(type)) await plan.getByLabel(`${p.at} 1`, { exact: true }).fill('2030-05-20T16:30'); await plan.locator('section').filter({ has: page.getByRole('heading', { name: p.checklist, exact: true }) }).getByRole('checkbox').first().check();
      await plan.getByRole('button', { name: p.save, exact: true }).click(); await expect(plan.getByRole('status')).toHaveText(p.saved);
      await expect(plan.locator('pre')).not.toContainText('PRIVATE_PLAN'); await expect(plan.locator('pre')).not.toContainText('PRIVATE_PAYMENT');
      await page.reload(); await expect(page.getByRole('heading', { name: 'Synthetic menu', exact: true })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Synthetic guest', exact: true })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Synthetic suppliers', exact: true })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Synthetic locations', exact: true })).toBeVisible(); await expect(page.getByLabel(`${p.activity} 1`, { exact: true })).toHaveValue('Synthetic cake');
      await expect(page.getByRole('button', { name: p.save, exact: true })).toBeDisabled();
      await page.locator('#celebration-details > summary').click();
      await expect(page.locator('#celebration-details')).not.toHaveAttribute('open');
      await sectionNav.getByRole('link', { name: c.details, exact: true }).click();
      await expect(page.locator('#celebration-details')).toHaveAttribute('open', '');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await page.getByRole('button', { name: c.logout, exact: true }).click(); await login(page, who, locale); await expect(page.getByRole('heading', { name: 'Synthetic menu', exact: true })).toBeVisible();
      await page.getByRole('button', { name: c.newEvent, exact: true }).click(); await page.waitForURL(/anteprima\/feste$/);
      const second = await createParty(page, locale, type === 'birthday' ? 'fifty' : 'birthday', 'Synthetic second'); expect(second).not.toBe(eventId); await expect(page.getByRole('heading', { name: 'Synthetic menu', exact: true })).toHaveCount(0); await expect(page.getByRole('heading', { name: 'Synthetic guest', exact: true })).toHaveCount(0);
      await page.getByRole('navigation', { name: c.events, exact: true }).getByRole('combobox', { name: c.events, exact: true }).selectOption(eventId); await page.waitForURL(/\/festa\/dashboard$/); await page.goto(partyUrl); await expect(page.getByRole('heading', { name: 'Synthetic menu', exact: true })).toBeVisible();
      costs = await db.from('expenses').select('id,paid_amount,payment_installments').eq('event_id', eventId); expect(costs.data).toHaveLength(1); expect(Number(costs.data![0].paid_amount)).toBe(1000); expect(costs.data![0].payment_installments).toHaveLength(2); expect(errors).toEqual([]);
      console.info(`PASS_AUTHENTICATED_CELEBRATION ${type} ${locale}; creation/save/reload/logout/login/switch/isolation; Chromium viewport only`);
    } finally { await cleanup(who.id); }
  });
}
test('private ten-event selection, entry and return in all five languages', async ({ page }) => {
  test.setTimeout(600000);
  const who = await identity(), db = admin(), baptismId = randomUUID();
  const client = createClient(url, key), errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    expect((await db.from('events').insert(['wedding', 'eighteenth'].map(event_type => ({
      id: randomUUID(), owner_id: who.id, event_type, name: `Synthetic ${event_type}`, event_date: '2030-05-18', total_budget: 500, currency: 'EUR', language: 'it', country: 'IT',
    })))).error).toBeNull();
    const signedIn = await client.auth.signInWithPassword(who); expect(signedIn.error).toBeNull();
    const token = signedIn.data.session!.access_token;
    expect((await client.rpc('save_family_baptism', { p_id: baptismId, p_revision: 0, p_plan: {
      ...blankPlan(), name: 'Synthetic baptism', draft: false, ceremony: '2030-05-18T10:30', ceremonyConfirmed: true,
      community: 'Synthetic community', venue: 'Synthetic ceremony', address: 'Synthetic address', scenario: 'later',
    } })).error).toBeNull();
    await page.goto('/it/anteprima/feste'); await login(page, who, 'it');
    await createParty(page, 'it', 'birthday', 'Synthetic birthday');
    await page.getByRole('button', { name: workspaceCopy('it').newEvent, exact: true }).click();
    await page.waitForURL(/anteprima\/feste$/);
    await createParty(page, 'it', 'fifty', 'Synthetic fifty');
    for (const type of ['bachelor-party', 'bachelorette-party', 'graduation', 'communion', 'confirmation'] as const) {
      await page.getByRole('button', { name: workspaceCopy('it').newEvent, exact: true }).click();
      await page.waitForURL(/anteprima\/feste$/);
      await createParty(page, 'it', type, `Synthetic ${type}`);
    }
    const saved = await db.from('events').select('id,event_type,name').eq('owner_id', who.id);
    expect(saved.error).toBeNull(); expect(saved.data).toHaveLength(10);
    expect(saved.data!.map(e => e.event_type).sort()).toEqual(['bachelor-party', 'bachelorette-party', 'baptism', 'birthday', 'communion', 'confirmation', 'eighteenth', 'fifty', 'graduation', 'wedding']);
    for (const locale of ['it', 'en', 'fr', 'es', 'de'] as const) {
      const c = workspaceCopy(locale);
      for (const event of saved.data!) {
        await page.goto(`/${locale}/anteprima/feste`);
        await page.getByRole('button', { name: new RegExp(event.name!) }).click();
        const path = isCelebrationType(event.event_type) ? `/${locale}/festa/dashboard` : `/${locale}/dashboard`;
        const expected = new URL(path, 'http://127.0.0.1:3000').href;
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
        await expect(page).toHaveURL(expected);
        const selected = await page.evaluate(async jwt => {
          const response = await fetch('/api/my/current-event', { headers: { Authorization: `Bearer ${jwt}` }, cache: 'no-store' });
          return { status: response.status, data: await response.json() };
        }, token);
        expect(selected.status).toBe(200); expect(selected.data.currentEvent.eventId).toBe(event.id);
        // The ordinary entry point must return to the same selected planner.
        await page.goto(`/${locale}/wizard`);
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
        await expect(page).toHaveURL(expected);
        // Feste and wedding share the same frame: the same link goes back to the list of events.
        await page.getByRole('link', { name: c.events, exact: true }).click();
        await page.waitForURL(`**/${locale}/anteprima/feste`);
        await expect(page.getByRole('button', { name: new RegExp(event.name!) })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      }
    }
    expect(errors).toEqual([]);
    console.info('PASS_PRIVATE_SEVEN_EVENT_NAVIGATION; authorized selection, ordinary entry and return; five locales; Chromium viewport only');
  } finally { await cleanup(who.id); }
});

test('authenticated API isolation, catalogue selections, uncertain retry and revoked actor', async ({ page }) => {
  const owner = await identity(), stranger = await identity(), db = admin(); const supplier = randomUUID(), venue = randomUUID();
  try {
    const client = createClient(url, key); const auth = await client.auth.signInWithPassword(owner); expect(auth.error).toBeNull(); const token = auth.data.session!.access_token;
    await page.goto('/it/anteprima/feste'); await login(page, owner, 'it'); const eventId = await createParty(page, 'it', 'birthday', 'Synthetic security');
    const call = (path: string, method = 'GET', body?: unknown, jwt = token) => page.evaluate(async ({ path, method, body, jwt }) => { const r = await fetch(path, { method, headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); return { status: r.status, data: await r.json() }; }, { path, method, body, jwt });
    const endpoint = `/api/my/celebration-workspace?eventId=${eventId}`;
    let data = (await call(endpoint)).data; const expense = randomUUID(), command = { kind: 'expense', id: expense, description: 'Uncertain synthetic', category: 'Food', subcategory: 'Menu', supplier: '', amount: 100, stage: 'committed', savedSupplierId: null, share: 'common' };
    const envelope = { eventId, requestId: randomUUID(), revision: data.revision, command };
    expect((await call('/api/my/celebration-workspace', 'POST', envelope)).status).toBe(200); expect((await call('/api/my/celebration-workspace', 'POST', envelope)).status).toBe(200);
    expect((await db.from('expenses').select('id').eq('event_id', eventId)).data).toHaveLength(1);
    expect((await db.from('suppliers').insert({ id: supplier, name: 'Synthetic catalogue supplier', category: 'catering', region: 'Lazio', province: 'RM', city: 'Roma', country_code: 'it', source: 'admin_import', external_id: supplier, verification_status: 'VERIFIED' })).error).toBeNull();
    expect((await db.from('locations').insert({ id: venue, name: 'Synthetic catalogue venue', region: 'Lazio', province: 'RM', city: 'Roma', country_code: 'it', source: 'admin_import', external_id: venue, verification_status: 'VERIFIED' })).error).toBeNull();
    for (const [entityType, catalogId] of [['supplier', supplier], ['location', venue]]) { data = (await call(endpoint)).data; expect((await call('/api/my/celebration-workspace', 'POST', { eventId, requestId: randomUUID(), revision: data.revision, command: { kind: 'catalog', entityType, catalogId, quote: 50, selected: true } })).status).toBe(200); }
    data = (await call(endpoint)).data; expect(data.contacts).toHaveLength(2); expect(data.contacts.every((c: { selected: boolean }) => c.selected)).toBe(true);
    let otherEvent = '';
    for (const eventType of ['wedding', 'baptism', 'eighteenth']) {
      const other = randomUUID(); expect((await db.from('events').insert({ id: other, owner_id: owner.id, name: 'Synthetic isolation', event_type: eventType, language: 'it', country: 'IT' })).error).toBeNull();
      if (eventType === 'wedding') otherEvent = other;
      expect((await call('/api/my/current-event', 'POST', { eventId: other })).status).toBe(200); expect((await call(endpoint)).status).toBe(409); expect((await call('/api/my/celebration-workspace', 'POST', envelope)).status).toBe(409);
      expect((await db.from('expenses').select('id').eq('event_id', other)).data).toHaveLength(0);
    }
    expect((await call('/api/my/current-event', 'POST', { eventId })).status).toBe(200);
    await page.goto(`/it/anteprima/feste?eventId=${eventId}&type=birthday`);
    await page.getByRole('button', { name: 'Modifica · Budget totale', exact: true }).click();
    await editor(page, 'it').getByLabel('Budget totale', { exact: true }).fill('3456');
    const secondTab = await page.context().newPage();
    try {
      await secondTab.goto('/it/anteprima/feste'); await expect(secondTab.getByRole('button', { name: 'Esci', exact: true })).toBeVisible();
      expect(await secondTab.evaluate(async ({ id, token }) => {
        const response = await fetch('/api/my/current-event', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ eventId: id }) });
        if (response.ok) localStorage.setItem('currentEventChangedAt', String(Date.now())); return response.status;
      }, { id: otherEvent, token })).toBe(200);
      await expect(editor(page, 'it').getByLabel('Budget totale', { exact: true })).toHaveValue('3456');
      await expect(page.getByText(workspaceCopy('it').conflict, { exact: true })).toBeVisible();
      const staleResponse = page.waitForResponse(r => r.url().endsWith('/api/my/celebration-workspace') && r.request().method() === 'POST');
      await editor(page, 'it').getByRole('button', { name: 'Salva', exact: true }).click(); expect((await staleResponse).status()).toBe(409);
      await expect(editor(page, 'it').getByLabel('Budget totale', { exact: true })).toHaveValue('3456');
      await editor(page, 'it').getByRole('button', { name: 'Annulla', exact: true }).click();
    } finally { await secondTab.close(); }
    expect((await call('/api/my/current-event', 'POST', { eventId })).status).toBe(200);
    const strangerClient = createClient(url, key); const strangerAuth = await strangerClient.auth.signInWithPassword(stranger); expect(strangerAuth.error).toBeNull();
    expect((await call('/api/my/current-event', 'POST', { eventId }, strangerAuth.data.session!.access_token)).status).toBe(403);
    const denied = await strangerClient.rpc('read_celebration_workspace', { p_event: eventId, p_actor: owner.id }); expect(denied.error).toBeTruthy();
    expect((await db.from('event_members').update({ status: 'revoked' }).eq('event_id', eventId).eq('user_id', owner.id)).error).toBeNull();
    expect((await call(endpoint)).status).toBe(409);
  } finally {
    await cleanup(owner.id); await cleanup(stranger.id);
    expect((await db.from('suppliers').delete().eq('id', supplier)).error).toBeNull(); expect((await db.from('locations').delete().eq('id', venue)).error).toBeNull();
    console.info('PASS_CELEBRATION_SECURITY_CLEANUP');
  }
});
test('festa pages inside the wedding menu: every section opens and the budget saved on one shows on the others', async ({ page }) => {
  test.setTimeout(300000);
  const who = await identity(), c = workspaceCopy('it'), errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto('/it/anteprima/feste'); await login(page, who, 'it');
    await createParty(page, 'it', 'communion', 'Synthetic festa menu');
    const menu = page.getByRole('navigation', { name: 'Navigazione principale' });
    await page.goto('/it/festa/budget');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`${festaLabel('it', 'budget')} · Synthetic festa menu`);
    await page.getByRole('button', { name: `${c.edit} · ${c.budget}`, exact: true }).click();
    await editor(page, 'it').getByLabel(c.budget, { exact: true }).fill('2000'); await saveEditor(page, 'it');
    for (const section of festaSectionsFor('communion')) {
      console.info(`CELEBRATION_STEP festa page ${section}`);
      await page.goto(`/it/festa/${section}`);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(festaLabel('it', section));
      await expect(menu.first()).toBeVisible();
    }
    await page.goto('/it/festa/dashboard'); await expect(page.locator('.celebration-overview')).toContainText(/2\.000/);
    expect(errors).toEqual([]);
    console.info('PASS_FESTA_MENU communion it; ten pages, budget shared across pages');
  } finally { await cleanup(who.id); }
});
