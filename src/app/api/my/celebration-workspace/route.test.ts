/** @jest-environment node */
jest.mock('next/server', () => ({ NextResponse: { json: (body: unknown, init?: { status?: number; headers?: unknown }) => ({ status: init?.status ?? 200, json: async () => body, headers: new Headers(init?.headers as HeadersInit) }) } }));
const mockAccess = jest.fn(), mockRpc = jest.fn(), mockFrom = jest.fn();
jest.mock('@/lib/financialAuthorization', () => ({ requireFinancialAccess: (...args: unknown[]) => mockAccess(...args), financialErrorResponse: () => ({ status: 401 }) }));
jest.mock('@/lib/supabaseServer', () => ({ getServiceClient: () => ({ rpc: mockRpc, from: (...args: unknown[]) => mockFrom(...args) }) }));
import { GET, POST } from './route';
import type { NextRequest } from 'next/server';
const id = '99160000-0000-4000-8000-000000000001', other = '99160000-0000-4000-8000-000000000002';
const body = { eventId: id, requestId: other, revision: 1, command: { kind: 'budget', totalBudget: 2000, currency: 'EUR' } };
const req = (input: unknown = body, eid = id) => ({ nextUrl: new URL(`http://localhost/api/my/celebration-workspace?eventId=${eid}`), text: async () => JSON.stringify(input) }) as NextRequest;
const flag = process.env.CELEBRATION_PREVIEW;
beforeEach(() => { jest.clearAllMocks(); process.env.CELEBRATION_PREVIEW = '1'; mockAccess.mockResolvedValue({ userId: 'server-actor', currentEvent: { eventId: id, eventType: 'birthday' } }); mockRpc.mockResolvedValue({ data: { eventId: id, requestId: other, revision: 2 }, error: null }); });
afterAll(() => { if (flag === undefined) delete process.env.CELEBRATION_PREVIEW; else process.env.CELEBRATION_PREVIEW = flag; });
it('denies access before auth when disabled or running in Vercel Production', async () => {
  delete process.env.CELEBRATION_PREVIEW; expect((await GET(req())).status).toBe(404); expect((await POST(req())).status).toBe(404);
  process.env.CELEBRATION_PREVIEW = '1'; const env = process.env.VERCEL_ENV; process.env.VERCEL_ENV = 'production';
  try { expect((await GET(req())).status).toBe(404); expect((await POST(req())).status).toBe(404); } finally { if (env === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = env; }
  expect(mockAccess).not.toHaveBeenCalled(); expect(mockRpc).not.toHaveBeenCalled();
});
it('rejects a stale displayed event on both reads and mutations before touching data', async () => {
  expect((await GET(req({}, other))).status).toBe(409); expect((await POST(req({ ...body, eventId: other }))).status).toBe(409); expect(mockRpc).not.toHaveBeenCalled();
});
it('derives actor and event from authentication and sends exactly one atomic command', async () => {
  expect((await POST(req())).status).toBe(200);
  expect(mockRpc).toHaveBeenCalledTimes(1); expect(mockRpc).toHaveBeenCalledWith('mutate_celebration_workspace', { p_event: id, p_actor: 'server-actor', p_request: other, p_revision: 1, p_command: body.command });
});
it.each(['wedding', 'baptism', 'eighteenth'])('does not route %s into the celebration transaction', async eventType => {
  mockAccess.mockResolvedValue({ userId: 'server-actor', currentEvent: { eventId: id, eventType } }); expect((await POST(req())).status).toBe(409); expect(mockRpc).not.toHaveBeenCalled();
});
it.each([{ actorId: 'spoof' }, { revision: -1 }, { requestId: 'invalid' }])('rejects invalid envelope %s', async patch => { expect((await POST(req({ ...body, ...patch }))).status).toBe(400); expect(mockRpc).not.toHaveBeenCalled(); });
it.each(['40001', '42501', 'secret'])('sanitizes backend failure %s without fallback writes', async code => {
  mockRpc.mockResolvedValue({ data: null, error: { code, message: 'PRIVATE_SENTINEL' } }); const result = await POST(req()); expect(result.status).toBe(code === '40001' ? 409 : code === '42501' ? 403 : 503); expect(JSON.stringify(await result.json())).not.toContain('PRIVATE_SENTINEL'); expect(mockRpc).toHaveBeenCalledTimes(1);
});

it('shows each catalog place once even when the old catalog holds copies', async () => {
  const rows = [
    { id: 'a', name: 'Tenuta di Fiorano', city: 'Roma', phone: '+39 06 7969343' },
    { id: 'b', name: 'Tenuta di Fiorano', city: 'Roma', phone: '+39 06 7969343' },
    { id: 'c', name: 'Tenuta di Fiorano ', city: 'roma', phone: '+39 06 7969343' },
    { id: 'd', name: 'Tenuta di Fiorano', city: 'Frascati', phone: null },
  ];
  const chain: Record<string, jest.Mock> = {};
  for (const k of ['select', 'eq', 'ilike', 'order']) chain[k] = jest.fn(() => chain);
  chain.limit = jest.fn(async () => ({ data: rows, error: null }));
  mockFrom.mockReturnValue(chain);
  const search = { nextUrl: new URL(`http://localhost/api/my/celebration-workspace?eventId=${id}&kind=location&search=Tenuta`) } as NextRequest;
  const result = await GET(search);
  expect(result.status).toBe(200);
  expect((await result.json()).results.map((r: { id: string }) => r.id)).toEqual(['a', 'd']);
});
