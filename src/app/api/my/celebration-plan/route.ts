import { NextRequest, NextResponse } from 'next/server';
import { requireFinancialAccess, financialErrorResponse } from '@/lib/financialAuthorization';
import { getServiceClient } from '@/lib/supabaseServer';
import { emptyCelebrationPlan, parseCelebrationPlan, type CelebrationType } from '@/features/events/celebrations/model';

export const runtime = 'nodejs';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const enabled = () => process.env.CELEBRATION_PREVIEW === '1' && process.env.VERCEL_ENV !== 'production';
const supported = (type: string): type is CelebrationType => type === 'birthday' || type === 'fifty';

export async function GET(req: NextRequest) {
  if (!enabled()) return json({ error: 'NOT_FOUND' }, 404);
  try {
    const { currentEvent } = await requireFinancialAccess(req, 'read');
    if (!supported(currentEvent.eventType)) return json({ error: 'EVENT_TYPE_MISMATCH' }, 409);
    if (new URL(req.url).searchParams.get('eventId') !== currentEvent.eventId) return json({ error: 'EVENT_CHANGED' }, 409);
    const { data, error } = await getServiceClient().from('celebration_party_plans')
      .select('revision,plan').eq('event_id', currentEvent.eventId).maybeSingle();
    if (error) return json({ error: 'CELEBRATION_READ_FAILED' }, 503);
    const initial = emptyCelebrationPlan(currentEvent.eventType);
    initial.eventDate = currentEvent.date;
    const parsed = parseCelebrationPlan(data?.plan ?? initial);
    if (!parsed.ok || parsed.plan.eventType !== currentEvent.eventType || (data && (!Number.isSafeInteger(data.revision) || data.revision < 1))) return json({ error: 'CELEBRATION_DATA_INVALID' }, 503);
    return json({ eventId: currentEvent.eventId, eventType: currentEvent.eventType, revision: data?.revision ?? 0, plan: parsed.plan });
  } catch (error) { return financialErrorResponse(error); }
}

export async function PATCH(req: NextRequest) {
  if (!enabled()) return json({ error: 'NOT_FOUND' }, 404);
  try {
    const { userId, currentEvent } = await requireFinancialAccess(req, 'mutate');
    if (!supported(currentEvent.eventType)) return json({ error: 'EVENT_TYPE_MISMATCH' }, 409);
    // Bound input before JSON parsing; error responses never echo the private plan.
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 50000) return json({ error: 'PAYLOAD_TOO_LARGE' }, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return json({ error: 'INVALID_JSON' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'INVALID_REQUEST' }, 400);
    const input = body as Record<string, unknown>;
    if (Object.keys(input).sort().join(',') !== 'eventId,plan,revision' || !Number.isSafeInteger(input.revision) || (input.revision as number) < 0 || (input.revision as number) >= 2147483647) return json({ error: 'INVALID_REQUEST' }, 400);
    if (input.eventId !== currentEvent.eventId) return json({ error: 'EVENT_CHANGED' }, 409);
    const parsed = parseCelebrationPlan(input.plan);
    if (!parsed.ok) return json({ error: parsed.error }, 400);
    if (parsed.plan.eventType !== currentEvent.eventType) return json({ error: 'EVENT_TYPE_MISMATCH' }, 409);
    const { data, error } = await getServiceClient().rpc('save_celebration_party_plan', {
      p_event_id: currentEvent.eventId, p_actor_id: userId, p_revision: input.revision, p_plan: parsed.plan,
    });
    if (error) {
      if (error.message === 'CELEBRATION_PLAN_CONFLICT') return json({ error: 'CELEBRATION_PLAN_CONFLICT' }, 409);
      if (error.code === '42501') return json({ error: 'EVENT_UNAVAILABLE' }, 403);
      return json({ error: 'CELEBRATION_SAVE_FAILED' }, 503);
    }
    if (!Number.isSafeInteger(data) || data < 1) return json({ error: 'CELEBRATION_SAVE_FAILED' }, 503);
    return json({ eventId: currentEvent.eventId, eventType: currentEvent.eventType, revision: data, plan: parsed.plan });
  } catch (error) { return financialErrorResponse(error); }
}
