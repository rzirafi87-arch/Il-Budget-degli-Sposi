import { NextRequest, NextResponse } from 'next/server';
import { authErrorResponse, requireUser } from '@/lib/apiAuth';
import { CURRENT_EVENT_COOKIE, resolveCurrentEvent } from '@/lib/currentEvent';
import { getServiceClient } from '@/lib/supabaseServer';
import { generatePublicId } from '@/lib/publicId';
import { parseCelebrationPlan } from '@/features/events/celebrations/model';
import { privateEventPreviewEnabled } from '@/lib/privateEventPreview';

export const runtime = 'nodejs';
const json = (body: unknown, status: number) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Dedicated preview creation never changes the public registration capabilities.
export async function POST(req: NextRequest) {
  if (!privateEventPreviewEnabled()) return json({ error: 'NOT_FOUND' }, 404);
  try {
    const { userId } = await requireUser(req);
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 50000) return json({ error: 'PAYLOAD_TOO_LARGE' }, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return json({ error: 'INVALID_JSON' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'INVALID_REQUEST' }, 400);
    const input = body as Record<string, unknown>;
    if (Object.keys(input).sort().join(',') !== 'country,eventId,locale,plan'
      || typeof input.eventId !== 'string' || !uuid.test(input.eventId)
      || typeof input.country !== 'string' || !/^[A-Z]{2}$/.test(input.country)
      || typeof input.locale !== 'string' || !['it', 'en', 'fr', 'es', 'de'].includes(input.locale)) return json({ error: 'INVALID_REQUEST' }, 400);
    const parsed = parseCelebrationPlan(input.plan);
    if (!parsed.ok) return json({ error: parsed.error }, 400);
    const resolution = await resolveCurrentEvent(req, userId);
    if ((resolution.status === 'RESOLVED' && resolution.currentEvent.accessRole !== 'owner')
      || (resolution.status === 'SELECTION_REQUIRED' && !resolution.events.some(event => event.ownerId === userId))) return json({ error: 'EVENT_CREATE_FORBIDDEN' }, 403);
    const { data, error } = await getServiceClient().rpc('create_celebration_preview', {
      p_event_id: input.eventId, p_actor_id: userId, p_public_id: generatePublicId(),
      p_country: input.country, p_language: input.locale, p_plan: parsed.plan,
    });
    if (error) {
      if (error.code === '42501') return json({ error: 'EVENT_CREATE_FORBIDDEN' }, 403);
      if (error.message === 'CELEBRATION_CREATE_CONFLICT') return json({ error: 'CELEBRATION_CREATE_CONFLICT' }, 409);
      return json({ error: 'CELEBRATION_CREATE_FAILED' }, 503);
    }
    if (data !== input.eventId) return json({ error: 'CELEBRATION_CREATE_FAILED' }, 503);
    const response = json({ eventId: data, eventType: parsed.plan.eventType }, 200);
    response.cookies.set(CURRENT_EVENT_COOKIE, data, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 31536000 });
    return response;
  } catch (error) {
    return authErrorResponse(error) ?? json({ error: 'CELEBRATION_CREATE_FAILED' }, 503);
  }
}
