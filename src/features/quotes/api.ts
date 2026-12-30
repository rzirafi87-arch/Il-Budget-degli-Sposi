'use client';
import { getBrowserClient } from '@/lib/supabaseBrowser';
import type { QuoteStatus } from '@/lib/quoteRequests';
import type { QuoteFields, QuoteTarget } from './text';

export type QuoteRequest = QuoteFields & {
  id: string;
  target_kind: 'supplier' | 'location';
  supplier_id: string | null;
  location_id: string | null;
  status: QuoteStatus;
  quoted_amount: number | null;
  notes: string;
  supplier_reply: string;
  replied_at: string | null;
  created_at: string;
  target: QuoteTarget;
};
export type QuoteEvent = { name: string | null; date: string | null; eventType: string };
export type QuoteList = { eventId: string; event: QuoteEvent; requests: QuoteRequest[] };

export async function quoteSession() {
  const { data } = await getBrowserClient().auth.getSession();
  const session = data.session;
  return session ? { headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, email: session.user?.email ?? '' } : null;
}

/** null = feature off; 'signin' / 'choose' / 'none' = cannot load for that reason. */
export async function loadQuotes(targetId?: string): Promise<QuoteList | null | 'signin' | 'choose' | 'none' | 'error'> {
  const session = await quoteSession();
  if (!session) {
    const probe = await fetch('/api/my/quote-requests', { cache: 'no-store' });
    return probe.status === 404 ? null : 'signin';
  }
  const response = await fetch(`/api/my/quote-requests${targetId ? `?targetId=${targetId}` : ''}`, { headers: session.headers, cache: 'no-store' });
  if (response.status === 404) {
    const body = await response.json().catch(() => ({}));
    return body.error === 'EVENT_NOT_FOUND' ? 'none' : null;
  }
  if (response.status === 401) return 'signin';
  if (response.status === 409) return 'choose';
  if (!response.ok) return 'error';
  return response.json();
}

export async function quoteCall(method: 'POST' | 'PATCH' | 'DELETE', body?: unknown, query = '') {
  const session = await quoteSession();
  if (!session) throw new Error('AUTHENTICATION_REQUIRED');
  const response = await fetch(`/api/my/quote-requests${query}`, { method, headers: session.headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'QUOTE_SAVE_FAILED');
  return result;
}
