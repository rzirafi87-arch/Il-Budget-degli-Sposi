/** @jest-environment node */
const mockCookie = jest.fn(), mockUser = jest.fn(), mockResolve = jest.fn(), mockRpc = jest.fn();
jest.mock('next/server', () => ({ NextResponse: { json: (body: unknown, init?: { status?: number; headers?: HeadersInit }) => ({ status: init?.status ?? 200, json: async () => body, headers: new Headers(init?.headers), cookies: { set: mockCookie } }) } }));
jest.mock('@/lib/apiAuth', () => ({ requireUser: (...args: unknown[]) => mockUser(...args), authErrorResponse: () => ({ status: 401 }) }));
jest.mock('@/lib/currentEvent', () => ({ CURRENT_EVENT_COOKIE: 'app-current-event', resolveCurrentEvent: (...args: unknown[]) => mockResolve(...args) }));
jest.mock('@/lib/supabaseServer', () => ({ getServiceClient: () => ({ rpc: mockRpc }) }));
import { POST } from './route';
import { emptyCelebrationPlan } from '@/features/events/celebrations/model';
import type { NextRequest } from 'next/server';
const id = '11111111-1111-4111-8111-111111111111';
const priorFlag = process.env.CELEBRATION_PREVIEW, priorEnv = process.env.VERCEL_ENV;
const body = () => ({ eventId: id, country: 'IT', locale: 'it', plan: emptyCelebrationPlan('birthday') });
const req = (input: unknown = body()) => ({ text: async () => JSON.stringify(input) }) as unknown as NextRequest;
beforeEach(() => {
  jest.clearAllMocks(); process.env.CELEBRATION_PREVIEW = '1'; delete process.env.VERCEL_ENV;
  mockUser.mockResolvedValue({ userId: 'authenticated-actor' });
  mockResolve.mockResolvedValue({ status: 'NO_EVENT', events: [] });
  mockRpc.mockResolvedValue({ data: id, error: null });
});
afterAll(() => { for (const [key, value] of [['CELEBRATION_PREVIEW', priorFlag], ['VERCEL_ENV', priorEnv]]) { if (value === undefined) delete process.env[key!]; else process.env[key!] = value; } });
it.each([undefined, '0'])('keeps creation unavailable with flag %s', async flag => {
  if (flag === undefined) delete process.env.CELEBRATION_PREVIEW; else process.env.CELEBRATION_PREVIEW = flag;
  expect((await POST(req())).status).toBe(404); expect(mockUser).not.toHaveBeenCalled();
});
it('cannot enable creation on Production even with the flag set', async () => {
  process.env.VERCEL_ENV = 'production'; expect((await POST(req())).status).toBe(404); expect(mockRpc).not.toHaveBeenCalled();
});
it('requires a verified user before using the database', async () => {
  mockUser.mockRejectedValue(new Error('private session'));
  expect((await POST(req())).status).toBe(401); expect(mockRpc).not.toHaveBeenCalled();
});
it.each([null, [], { ...body(), actorId: 'foreign' }, { ...body(), eventId: '../foreign' }, { ...body(), country: 'italia' }, { ...body(), locale: 'xx' }, { ...body(), plan: { ...body().plan, eventType: 'wedding' } }])('rejects malformed or forged creation data: %p', async input => {
  expect((await POST(req(input))).status).toBe(400); expect(mockRpc).not.toHaveBeenCalled(); expect(mockCookie).not.toHaveBeenCalled();
});
it.each([
  { status: 'RESOLVED', currentEvent: { accessRole: 'partner' } },
  { status: 'SELECTION_REQUIRED', events: [{ ownerId: 'someone-else' }] },
])('does not let a partner create another event through preview', async resolution => {
  mockResolve.mockResolvedValue(resolution); expect((await POST(req())).status).toBe(403); expect(mockRpc).not.toHaveBeenCalled();
});
it.each(['birthday', 'fifty', 'bachelor-party', 'bachelorette-party'] as const)('creates %s atomically and selects it only after success', async eventType => {
  const input = { ...body(), plan: emptyCelebrationPlan(eventType) };
  const result = await POST(req(input)); expect(result.status).toBe(200);
  expect(mockRpc).toHaveBeenCalledWith('create_celebration_preview', expect.objectContaining({ p_actor_id: 'authenticated-actor', p_event_id: id, p_plan: input.plan, p_country: 'IT', p_language: 'it' }));
  expect(mockCookie).toHaveBeenCalledWith('app-current-event', id, expect.objectContaining({ httpOnly: true, sameSite: 'lax' }));
  expect(result.headers.get('Cache-Control')).toBe('no-store');
});
it.each([
  [{ code: '42501', message: 'private' }, 403],
  [{ code: '40001', message: 'CELEBRATION_CREATE_CONFLICT' }, 409],
  [{ message: 'private database details' }, 503],
] as const)('returns a sanitized error and preserves the previous selection', async (error, status) => {
  mockRpc.mockResolvedValue({ data: null, error }); const result = await POST(req());
  expect(result.status).toBe(status); expect(JSON.stringify(await result.json())).not.toContain('private'); expect(mockCookie).not.toHaveBeenCalled();
});
it('does not select an unexpected database identity', async () => {
  mockRpc.mockResolvedValue({ data: 'foreign', error: null }); expect((await POST(req())).status).toBe(503); expect(mockCookie).not.toHaveBeenCalled();
});
