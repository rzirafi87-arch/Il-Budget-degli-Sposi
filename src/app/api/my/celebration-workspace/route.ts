import { isCelebrationType } from '@/features/events/celebrations/model';
import { NextRequest, NextResponse } from 'next/server';
import { requireFinancialAccess, financialErrorResponse } from '@/lib/financialAuthorization';
import { getServiceClient } from '@/lib/supabaseServer';
import { parseWorkspaceRequest } from '@/features/events/celebrations/workspace';
import { privateEventPreviewEnabled } from '@/lib/privateEventPreview';

export const runtime = 'nodejs';
const enabled = privateEventPreviewEnabled;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export async function GET(req: NextRequest) {
  if (!enabled()) return json({ error: 'NOT_FOUND' }, 404);
  try {
    const { userId, currentEvent } = await requireFinancialAccess(req, 'read');
    if (!isCelebrationType(currentEvent.eventType) || req.nextUrl.searchParams.get('eventId') !== currentEvent.eventId) return json({ error: 'EVENT_CHANGED' }, 409);
    const db = getServiceClient();
    const kind = req.nextUrl.searchParams.get('kind');
    if (kind !== null) {
      const search = (req.nextUrl.searchParams.get('search') || '').trim();
      if (!['supplier', 'location'].includes(kind) || search.length < 2 || search.length > 100) return json({ error: 'INVALID_SEARCH' }, 400);
      const { data, error } = await db.from(kind === 'supplier' ? 'suppliers' : 'locations').select('id,name,city,address_line,phone,email')
        .eq('country_code', (currentEvent.country || 'it').toLowerCase()).ilike('name', `%${search.replace(/[%_\\]/g, '')}%`).order('name').order('id').limit(60);
      // The old catalog holds some rows loaded more than once (same name, town and phone): show each place once.
      const seen = new Set<string>();
      const results = (data || []).filter(r => { const key = [r.name, r.city, r.phone].map(v => String(v ?? '').trim().toLocaleLowerCase()).join('|'); if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, 20);
      return error ? json({ error: 'CATALOG_READ_FAILED' }, 503) : json({ eventId: currentEvent.eventId, results });
    }
    const { data, error } = await db.rpc('read_celebration_workspace', { p_event: currentEvent.eventId, p_actor: userId });
    return error || data?.eventId !== currentEvent.eventId ? json({ error: 'WORKSPACE_READ_FAILED' }, 503) : json({ ...data, country: currentEvent.country });
  } catch (error) { return financialErrorResponse(error); }
}
export async function POST(req: NextRequest) {
  if (!enabled()) return json({ error: 'NOT_FOUND' }, 404);
  try {
    const { userId, currentEvent } = await requireFinancialAccess(req, 'mutate');
    if (!isCelebrationType(currentEvent.eventType)) return json({ error: 'EVENT_TYPE_MISMATCH' }, 409);
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 12000) return json({ error: 'PAYLOAD_TOO_LARGE' }, 413);
    let body: unknown; try { body = JSON.parse(raw); } catch { return json({ error: 'INVALID_REQUEST' }, 400); }
    const input = parseWorkspaceRequest(body);
    if (!input) return json({ error: 'INVALID_REQUEST' }, 400);
    if (input.eventId !== currentEvent.eventId) return json({ error: 'EVENT_CHANGED' }, 409);
    const { data, error } = await getServiceClient().rpc('mutate_celebration_workspace', {
      p_event: currentEvent.eventId, p_actor: userId, p_request: input.requestId, p_revision: input.revision, p_command: input.command,
    });
    if (error) return json({ error: error.code === '42501' ? 'EVENT_UNAVAILABLE' : error.code === '40001' ? 'WORKSPACE_CONFLICT' : 'WORKSPACE_SAVE_FAILED' }, error.code === '42501' ? 403 : error.code === '40001' ? 409 : error.code === '22023' ? 400 : 503);
    return data?.eventId === currentEvent.eventId && Number.isSafeInteger(data.revision) ? json(data) : json({ error: 'WORKSPACE_SAVE_FAILED' }, 503);
  } catch (error) { return financialErrorResponse(error); }
}
