import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url || !['localhost', '127.0.0.1'].includes(new URL(url).hostname)) throw new Error('ISOLATED_STACK_REQUIRED');
const boundedFetch = (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(15000) });
const options = { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: boundedFetch } };
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, options);
const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, options);
let id;
try {
  const health = await boundedFetch(`${url}/auth/v1/health`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY } });
  assert.equal(health.status, 200, 'Isolated Auth health'); console.log('PASS_ISOLATED_AUTH_HEALTH');
  const denied = await admin.rpc('read_celebration_workspace', { p_event: randomUUID(), p_actor: randomUUID() });
  assert.equal(denied.error?.code, '42501', 'Expected service-only RPC to be visible and enforce event ownership'); console.log('PASS_ISOLATED_POSTGREST_FUNCTION_VISIBLE');
  const email = `stack-probe-${randomUUID()}@example.invalid`, password = `Synthetic-${randomUUID()}!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.equal(created.error, null, `Isolated Auth create failed: ${created.error?.name || ''}`); id = created.data.user.id;
  const login = await client.auth.signInWithPassword({ email, password });
  assert.equal(login.error, null, `Isolated Auth sign-in failed: ${login.error?.name || ''}`);
  assert.equal(login.data.user?.id, id); console.log('PASS_ISOLATED_REAL_AUTH_CREATE_AND_LOGIN');
  await client.auth.signOut({ scope: 'local' });
} finally {
  if (id) { const result = await admin.auth.admin.deleteUser(id); assert.equal(result.error, null); console.log('PASS_ISOLATED_AUTH_PROBE_CLEANUP'); }
}
