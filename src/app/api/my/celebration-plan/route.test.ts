/** @jest-environment node */
jest.mock('next/server', () => ({ NextResponse: { json: (body: unknown, init?: { status?: number; headers?: unknown }) => ({ status: init?.status ?? 200, json: async () => body, headers: new Headers(init?.headers as HeadersInit) }) } }));
const mockAccess = jest.fn();
const mockRpc = jest.fn();
const mockRead = jest.fn();
const mockEq = jest.fn();
const mockFrom = jest.fn(() => ({ select: () => ({ eq: mockEq }) }));
jest.mock('@/lib/financialAuthorization', () => ({ requireFinancialAccess: (...args: unknown[]) => mockAccess(...args), financialErrorResponse: () => ({ status: 401, json: async () => ({ error: 'AUTHENTICATION_REQUIRED' }) }) }));
jest.mock('@/lib/supabaseServer', () => ({ getServiceClient: () => ({ from: mockFrom, rpc: mockRpc }) }));
import { GET, PATCH } from './route';
import { emptyCelebrationPlan } from '@/features/events/celebrations/model';
import type { NextRequest } from 'next/server';
const originalFlag = process.env.CELEBRATION_PREVIEW;
const request = (body: unknown = {}, eventId = 'event-a') => ({ url: `http://localhost/api/my/celebration-plan?eventId=${eventId}`, text: async () => JSON.stringify(body) }) as unknown as NextRequest;
const plan = () => emptyCelebrationPlan('birthday');
beforeEach(() => {
 jest.clearAllMocks(); process.env.CELEBRATION_PREVIEW = '1';
 mockAccess.mockResolvedValue({ userId: 'actor-a', currentEvent: { eventId: 'event-a', eventType: 'birthday', date: null } });
 mockEq.mockReturnValue({ maybeSingle: mockRead }); mockRead.mockResolvedValue({ data: null, error: null });
 mockRpc.mockResolvedValue({ data: 1, error: null });
});
afterAll(() => { if (originalFlag === undefined) delete process.env.CELEBRATION_PREVIEW; else process.env.CELEBRATION_PREVIEW = originalFlag; });
it('defaults to 404 before auth or database access', async () => {
 delete process.env.CELEBRATION_PREVIEW;
 expect((await GET(request())).status).toBe(404); expect((await PATCH(request())).status).toBe(404);
 expect(mockAccess).not.toHaveBeenCalled(); expect(mockFrom).not.toHaveBeenCalled(); expect(mockRpc).not.toHaveBeenCalled();
});
it('blocks unauthenticated callers without reading private notes', async () => {
 mockAccess.mockRejectedValue(new Error('private auth context'));
 expect((await GET(request())).status).toBe(401); expect((await PATCH(request())).status).toBe(401);
 expect(mockFrom).not.toHaveBeenCalled(); expect(mockRpc).not.toHaveBeenCalled();
});
it('requires the displayed ID to match the authoritative event for GET and PATCH', async () => {
 expect((await GET(request({}, 'foreign'))).status).toBe(409);
 expect((await PATCH(request({ eventId: 'foreign', revision: 0, plan: plan() }))).status).toBe(409);
 expect(mockFrom).not.toHaveBeenCalled(); expect(mockRpc).not.toHaveBeenCalled();
});
it('rejects another event type before database access', async () => {
 mockAccess.mockResolvedValue({ userId: 'actor-a', currentEvent: { eventId: 'event-a', eventType: 'wedding' } });
 expect((await GET(request())).status).toBe(409); expect((await PATCH(request())).status).toBe(409);
 expect(mockFrom).not.toHaveBeenCalled(); expect(mockRpc).not.toHaveBeenCalled();
});
it('reads only the current event and returns a fresh empty plan with revision zero', async () => {
 const response = await GET(request());
 expect(response.status).toBe(200); expect(mockEq).toHaveBeenCalledWith('event_id', 'event-a');
 expect(await response.json()).toEqual({ eventId: 'event-a', eventType: 'birthday', revision: 0, plan: plan() });
 expect(response.headers.get('Cache-Control')).toBe('no-store');
});
it('uses the current date and fifty identity for an absent plan', async () => {
 mockAccess.mockResolvedValue({ userId: 'actor-a', currentEvent: { eventId: 'event-a', eventType: 'fifty', date: '2027-03-01' } });
 const response = await GET(request());
 expect((await response.json()).plan).toEqual({ ...emptyCelebrationPlan('fifty'), eventDate: '2027-03-01' });
});
it.each([{ revision: 1, plan: { ...plan(), eventType: 'fifty' } }, { revision: 0, plan: plan() }, { revision: 1, plan: { ...plan(), privateNotes: 3 } }])('rejects invalid persisted data rather than presenting a blank planner', async data => {
 mockRead.mockResolvedValue({ data, error: null }); expect((await GET(request())).status).toBe(503);
});
it('never returns backend details when reading fails', async () => {
 mockRead.mockResolvedValue({ data: null, error: { message: 'secret-value' } });
 expect(await (await GET(request())).json()).toEqual({ error: 'CELEBRATION_READ_FAILED' });
});
it('writes one transaction with server actor, event ID and optimistic revision', async () => {
 const p = { ...plan(), privateNotes: 'not for public invitations' };
 const response = await PATCH(request({ eventId: 'event-a', revision: 0, plan: p }));
 expect(response.status).toBe(200);
 expect(mockRpc).toHaveBeenCalledWith('save_celebration_party_plan', { p_event_id: 'event-a', p_actor_id: 'actor-a', p_revision: 0, p_plan: p });
 expect(mockFrom).not.toHaveBeenCalled();
 expect(await response.json()).toEqual({ eventId: 'event-a', eventType: 'birthday', revision: 1, plan: p });
});
it.each([-1, 0.1, '1', null, 2147483647])('rejects invalid revision %p without mutation', async revision => {
 expect((await PATCH(request({ eventId: 'event-a', revision, plan: plan() }))).status).toBe(400); expect(mockRpc).not.toHaveBeenCalled();
});
it('does not trust actor override or an event type supplied in the plan', async () => {
 expect((await PATCH(request({ eventId: 'event-a', revision: 0, plan: emptyCelebrationPlan('fifty') }))).status).toBe(409);
 expect((await PATCH(request({ eventId: 'event-a', revision: 0, plan: plan(), actorId: 'stranger' }))).status).toBe(400);
 expect(mockRpc).not.toHaveBeenCalled();
});
it('handles malformed, oversized and invalid plan input without mutation', async () => {
 expect((await PATCH({ ...request(), text: async () => '{' } as unknown as NextRequest)).status).toBe(400);
 expect((await PATCH({ ...request(), text: async () => 'x'.repeat(50001) } as unknown as NextRequest)).status).toBe(413);
 expect((await PATCH(request({ eventId: 'event-a', revision: 0, plan: { ...plan(), eventDate: '2027-02-30' } }))).status).toBe(400);
 expect(mockRpc).not.toHaveBeenCalled();
});
it.each([{ message: 'CELEBRATION_PLAN_CONFLICT', code: '40001', status: 409 }, { message: 'revoked', code: '42501', status: 403 }, { message: 'secret-value', code: 'PGRST202', status: 503 }])('fails closed on transaction failure $code with no query fallback', async ({ message, code, status }) => {
 mockRpc.mockResolvedValue({ data: null, error: { message, code } });
 const response = await PATCH(request({ eventId: 'event-a', revision: 1, plan: plan() }));
 expect(response.status).toBe(status); expect(JSON.stringify(await response.json())).not.toContain('secret-value'); expect(mockFrom).not.toHaveBeenCalled();
});
