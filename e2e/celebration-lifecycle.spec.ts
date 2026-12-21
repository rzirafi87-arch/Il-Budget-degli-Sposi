import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { getCelebrationCopy } from '../src/features/events/celebrations/copy';
import { workspaceCopy } from '../src/features/events/celebrations/workspaceCopy';
import { emptyCelebrationPlan, isPreweddingType, type CelebrationLocale, type CelebrationType } from '../src/features/events/celebrations/model';
import { startCopy } from '../src/features/events/celebrations/CelebrationStart';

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
  await page.getByRole('combobox', { name: s.type, exact: true }).selectOption(type); await page.getByRole('combobox', { name: p.role, exact: true }).selectOption(isPreweddingType(type) && locale === 'it' ? 'celebrant' : 'organizer'); await page.getByRole('combobox', { name: p.scenario, exact: true }).selectOption(isPreweddingType(type) ? 'weekend' : type === 'birthday' ? 'home' : 'restaurant'); await page.getByLabel(p.name, { exact: true }).fill(name); await page.getByRole('combobox', { name: s.country, exact: true }).selectOption('IT');
  console.info('CELEBRATION_STEP create celebration through browser');
  const creation = page.waitForResponse(r => r.url().endsWith('/api/my/celebration-create') && r.request().method() === 'POST');
  await page.getByRole('button', { name: s.create, exact: true }).click(); expect((await creation).status(), 'Atomic celebration-create API').toBe(200); await page.waitForURL(/eventId=/);
  await expect(page.getByRole('region', { name: workspaceCopy(locale).dashboard, exact: true })).toBeVisible();
  return new URL(page.url()).searchParams.get('eventId')!;
}
for (const locale of ['it', 'en', 'fr', 'es', 'de'] as const) for (const type of ['birthday', 'fifty', 'bachelor-party', 'bachelorette-party'] as const) {
  test(`${type} authenticated lifecycle ${locale}`, async ({ page }) => {
    const who = await identity(), c = workspaceCopy(locale), p = getCelebrationCopy(locale, type);
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    try {
      console.info('CELEBRATION_STEP open private route'); await page.goto(`/${locale}/anteprima/feste`); await login(page, who, locale);
      const eventId = await createParty(page, locale, type, `Synthetic ${type}`), partyUrl = page.url();
      console.info('CELEBRATION_STEP save budget'); await page.getByRole('button', { name: `${c.edit} · ${c.budget}`, exact: true }).click();
      await editor(page, locale).getByLabel(c.budget, { exact: true }).fill('2000'); await saveEditor(page, locale);
      await page.getByRole('button', { name: c.addExpense, exact: true }).click();
      let form = editor(page, locale); await form.getByLabel(c.description, { exact: true }).fill('Synthetic menu'); await form.getByLabel(c.amount, { exact: true }).fill('1000'); await form.getByRole('combobox', { name: c.stage, exact: true }).selectOption('quote'); await saveEditor(page, locale);
      let expense = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Synthetic menu', exact: true }) });
      await expect(expense.getByRole('button', { name: c.payment, exact: true })).toHaveCount(0);
      await expense.getByRole('button', { name: c.edit, exact: true }).click(); await editor(page, locale).getByRole('combobox', { name: c.stage, exact: true }).selectOption('committed'); await saveEditor(page, locale);
      await expense.getByRole('button', { name: c.payment, exact: true }).click(); form = editor(page, locale); await form.getByLabel(c.amount, { exact: true }).fill('250'); await form.getByLabel(c.paymentDate, { exact: true }).fill('2030-01-15'); await form.getByLabel(c.paymentNote, { exact: true }).fill('PRIVATE_PAYMENT'); await saveEditor(page, locale);
      const db = admin(); let costs = await db.from('expenses').select('id,paid_amount,payment_installments').eq('event_id', eventId); expect(costs.error).toBeNull(); expect(costs.data).toHaveLength(1); expect(Number(costs.data![0].paid_amount)).toBe(250); expect(costs.data![0].payment_installments).toHaveLength(1);
      await expense.getByRole('button', { name: c.payment, exact: true }).click(); form = editor(page, locale); await form.getByLabel(c.amount, { exact: true }).fill('750'); await form.getByLabel(c.paymentDate, { exact: true }).fill('2030-01-16'); await saveEditor(page, locale);
      await expect(expense.getByRole('button', { name: c.payment, exact: true })).toHaveCount(0);
      await page.getByRole('button', { name: c.addGuest, exact: true }).click(); form = editor(page, locale); await form.getByLabel(c.guestName, { exact: true }).fill('Synthetic guest'); await form.getByRole('combobox', { name: c.rsvp, exact: true }).selectOption('yes'); await saveEditor(page, locale);
      for (const kind of ['suppliers', 'locations'] as const) {
        await page.getByRole('button', { name: `${c.addContact} · ${c[kind]}`, exact: true }).click(); form = editor(page, locale); await form.getByLabel(c.contactName, { exact: true }).fill(`Synthetic ${kind}`); await form.getByLabel(c.address, { exact: true }).fill('Synthetic address'); await saveEditor(page, locale);
      }
      console.info('CELEBRATION_STEP save programme, checklist and private invitation'); const plan = page.getByRole('button', { name: p.save, exact: true }).locator('xpath=ancestor::form');
      await plan.getByLabel(p.date, { exact: false }).first().fill('2030-05-18'); await plan.getByLabel(p.time, { exact: true }).fill('18:00'); await plan.getByLabel(p.venue, { exact: true }).fill('Synthetic venue'); await plan.getByLabel(p.replyBy, { exact: true }).fill('2030-05-10'); await plan.getByLabel(p.replyContact, { exact: true }).fill('Synthetic organizer'); await plan.getByLabel(p.notes, { exact: true }).fill('PRIVATE_PLAN');
      await plan.getByRole('button', { name: p.add, exact: true }).click(); await plan.getByLabel(`${p.activity} 1`, { exact: true }).fill('Synthetic cake'); if (isPreweddingType(type)) await plan.getByLabel(`${p.at} 1`, { exact: true }).fill('2030-05-20T16:30'); await plan.getByRole('checkbox').first().check();
      await plan.getByRole('button', { name: p.save, exact: true }).click(); await expect(plan.getByRole('status')).toHaveText(p.saved);
      await expect(plan.locator('pre')).not.toContainText('PRIVATE_PLAN'); await expect(plan.locator('pre')).not.toContainText('PRIVATE_PAYMENT');
      await page.reload(); await expect(page.getByRole('heading', { name: 'Synthetic menu', exact: true })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Synthetic guest', exact: true })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Synthetic suppliers', exact: true })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Synthetic locations', exact: true })).toBeVisible(); await expect(page.getByLabel(`${p.activity} 1`, { exact: true })).toHaveValue('Synthetic cake');
      await expect(page.getByRole('button', { name: p.save, exact: true })).toBeDisabled(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await page.getByRole('button', { name: c.logout, exact: true }).click(); await login(page, who, locale); await expect(page.getByRole('heading', { name: 'Synthetic menu', exact: true })).toBeVisible();
      await page.getByRole('button', { name: c.newEvent, exact: true }).click(); await page.waitForURL(/anteprima\/feste$/);
      const second = await createParty(page, locale, type === 'birthday' ? 'fifty' : 'birthday', 'Synthetic second'); expect(second).not.toBe(eventId); await expect(page.getByRole('heading', { name: 'Synthetic menu', exact: true })).toHaveCount(0); await expect(page.getByRole('heading', { name: 'Synthetic guest', exact: true })).toHaveCount(0);
      await page.getByRole('navigation', { name: c.events, exact: true }).getByRole('combobox', { name: c.events, exact: true }).selectOption(eventId); await page.waitForURL(partyUrl); await expect(page.getByRole('heading', { name: 'Synthetic menu', exact: true })).toBeVisible();
      costs = await db.from('expenses').select('id,paid_amount,payment_installments').eq('event_id', eventId); expect(costs.data).toHaveLength(1); expect(Number(costs.data![0].paid_amount)).toBe(1000); expect(costs.data![0].payment_installments).toHaveLength(2); expect(errors).toEqual([]);
      console.info(`PASS_AUTHENTICATED_CELEBRATION ${type} ${locale}; creation/save/reload/logout/login/switch/isolation; Chromium viewport only`);
    } finally { await cleanup(who.id); }
  });
}
test('authenticated API isolation, catalogue selections, uncertain retry and revoked actor', async ({ page }) => {
  const owner = await identity(), stranger = await identity(), db = admin(); const supplier = randomUUID(), venue = randomUUID();
  try {
    const client = createClient(url, key); const auth = await client.auth.signInWithPassword(owner); expect(auth.error).toBeNull(); const token = auth.data.session!.access_token;
    await page.goto('/it/anteprima/feste'); await login(page, owner, 'it'); const eventId = await createParty(page, 'it', 'birthday', 'Synthetic security');
    const call = (path: string, method = 'GET', body?: unknown, jwt = token) => page.evaluate(async ({ path, method, body, jwt }) => { const r = await fetch(path, { method, headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); return { status: r.status, data: await r.json() }; }, { path, method, body, jwt });
    const endpoint = `/api/my/celebration-workspace?eventId=${eventId}`;
    let data = (await call(endpoint)).data; const expense = randomUUID(), command = { kind: 'expense', id: expense, description: 'Uncertain synthetic', category: 'Food', subcategory: 'Menu', supplier: '', amount: 100, stage: 'committed', savedSupplierId: null };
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
