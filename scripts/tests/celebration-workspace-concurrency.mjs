import pg from 'pg';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const url = process.env.LOCAL_DATABASE_URL;
if (!url || !['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('ISOLATED_DATABASE_REQUIRED');
const clients = Array.from({ length: 3 }, () => new pg.Client({ connectionString: url }));
const [admin, a, b] = clients;
const actor = randomUUID(), event = randomUUID(), expense = randomUUID(), payment = randomUUID();
const plan = { version: 1, eventType: 'birthday', role: 'celebrant', scenario: 'home', celebrantName: 'Synthetic race', age: null, eventDate: null, startTime: '', venue: '', address: '', replyBy: null, replyContact: '', theme: '', privateNotes: '', programme: [], completed: {} };
const snapshot = async () => (await admin.query('select public.read_celebration_workspace($1,$2) data', [event, actor])).rows[0].data;
async function mutate(client, request, revision, command) {
  await client.query('begin');
  try {
    const result = await client.query('select public.mutate_celebration_workspace($1,$2,$3,$4,$5::jsonb) data', [event, actor, request, revision, JSON.stringify(command)]);
    await client.query('commit'); return result.rows[0].data;
  } catch (error) { await client.query('rollback'); throw error; }
}
try {
  await Promise.all(clients.map(c => c.connect()));
  await admin.query('insert into auth.users(id,email) values($1,$2)', [actor, `race-${actor}@example.invalid`]);
  await admin.query('select public.create_celebration_preview($1,$2,$3,$4,$5,$6)', [event, actor, `synthetic_${event.replaceAll('-', '')}`, 'IT', 'it', JSON.stringify(plan)]);
  let state = await snapshot();
  const command = { kind: 'expense', id: expense, description: 'Synthetic race', category: 'Food', subcategory: 'Menu', supplier: '', amount: 100, stage: 'committed', savedSupplierId: null };
  await mutate(a, randomUUID(), state.revision, command);
  state = await snapshot();
  const request = randomUUID(), installment = { kind: 'payment', expenseId: expense, id: payment, amount: 25, date: '2030-01-15', note: '' };
  const replay = await Promise.all([mutate(a, request, state.revision, installment), mutate(b, request, state.revision, installment)]);
  assert.deepEqual(replay[0], replay[1]);
  state = await snapshot(); assert.equal(state.expenses[0].paid, 25); assert.equal(state.expenses[0].installments.length, 1);
  const race = await Promise.allSettled([mutate(a, randomUUID(), state.revision, { ...installment, id: randomUUID(), amount: 50 }), mutate(b, randomUUID(), state.revision, { ...installment, id: randomUUID(), amount: 50 })]);
  assert.equal(race.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(race.filter(r => r.status === 'rejected' && r.reason.code === '40001').length, 1);
  state = await snapshot(); assert.equal(state.expenses[0].paid, 75); assert.equal(state.expenses[0].installments.length, 2);
  await assert.rejects(() => mutate(a, randomUUID(), state.revision, { ...installment, id: randomUUID(), amount: 26 }), e => e.code === '22023');
  await mutate(a, randomUUID(), state.revision, { ...installment, id: randomUUID(), amount: 25 });
  state = await snapshot(); assert.equal(state.expenses[0].paid, 100); assert.equal(state.expenses.length, 1);
  console.log('PASS_CELEBRATION_MULTICONNECTION: identical replay once; competing deposits one commit/one conflict; overpayment rejected; exact settlement');
} finally {
  if (admin._connected) {
    await admin.query('delete from public.events where id=$1 and owner_id=$2', [event, actor]);
    await admin.query('delete from auth.users where id=$1', [actor]);
    assert.equal(Number((await admin.query('select count(*) n from public.events where id=$1', [event])).rows[0].n), 0);
    console.log('PASS_CELEBRATION_CONCURRENCY_CLEANUP');
  }
  await Promise.allSettled(clients.map(c => c.end()));
}
