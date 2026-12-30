'use client';
import { useEffect, useState } from 'react';
import { fill, getQuoteCopy } from './copy';
import { quoteSession } from './api';
import { formatDay, formatEuro } from './text';

type Received = {
  id: string; target_name: string; occasion: string; event_date: string | null; city: string; guests: number | null; budget: number | null;
  message: string; contact_name: string; contact_email: string; contact_phone: string; status: string; quoted_amount: number | null;
  supplier_reply: string; created_at: string;
};

async function loadReceived(): Promise<Received[] | null> {
  const session = await quoteSession();
  if (!session) return null;
  const response = await fetch('/api/my/quote-requests/received', { headers: session.headers, cache: 'no-store' });
  if (!response.ok) return null;
  const body = await response.json();
  return body.hasProfile ? body.requests : null;
}

/** Supplier dashboard: requests addressed to the profiles linked to this account. Hidden when off or without a profile. */
export default function ReceivedQuotes({ locale }: { locale: string }) {
  const t = getQuoteCopy(locale);
  const [requests, setRequests] = useState<Received[] | null>(null);
  useEffect(() => {
    let live = true;
    loadReceived().then((list) => { if (live && list) setRequests(list); }, () => undefined);
    return () => { live = false; };
  }, []);
  if (!requests) return null;
  return <section className="app-card app-card--md space-y-3" aria-labelledby="received-quotes-title">
    <h2 id="received-quotes-title" className="text-xl font-semibold">{t.receivedTitle}</h2>
    {requests.length === 0 ? <p className="text-sm text-muted-fg">{t.receivedEmpty}</p> :
      <ul className="space-y-3">{requests.map((r) => <li key={r.id}><ReceivedItem request={r} locale={locale} onSaved={(u) => setRequests(requests.map((x) => x.id === u.id ? u : x))} /></li>)}</ul>}
  </section>;
}

function ReceivedItem({ request: r, locale, onSaved }: { request: Received; locale: string; onSaved: (r: Received) => void }) {
  const t = getQuoteCopy(locale);
  const [reply, setReply] = useState(r.supplier_reply), [amount, setAmount] = useState(r.quoted_amount === null ? '' : String(r.quoted_amount));
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  async function send(declined: boolean) {
    setBusy(true); setMessage('');
    try {
      const session = await quoteSession();
      if (!session) throw new Error('AUTHENTICATION_REQUIRED');
      const response = await fetch('/api/my/quote-requests/received', { method: 'PATCH', headers: session.headers, body: JSON.stringify({ id: r.id, reply, quotedAmount: amount === '' ? null : amount, declined }) });
      if (!response.ok) throw new Error('QUOTE_SAVE_FAILED');
      onSaved((await response.json()).request); setMessage(t.replied);
    } catch { setMessage(t.error); } finally { setBusy(false); }
  }
  const facts = [r.occasion, r.event_date && formatDay(r.event_date, locale), r.city, r.guests && fill(t.textGuests, { value: r.guests }), r.budget && fill(t.textBudget, { value: formatEuro(Number(r.budget), locale) })].filter(Boolean).join(' · ');
  return <article className="space-y-2 rounded-xl border p-3 text-sm">
    <p className="font-semibold">{r.target_name} · {t.statuses[r.status as keyof typeof t.statuses] ?? r.status}</p>
    <p>{fill(t.receivedFrom, { name: r.contact_name || '—' })}{[r.contact_email, r.contact_phone].filter(Boolean).map((c) => ` · ${c}`).join('')}</p>
    {facts && <p className="text-muted-fg">{facts}</p>}
    <p className="whitespace-pre-wrap break-words">{r.message}</p>
    <label className="grid gap-1 font-medium">{t.replyLabel}<textarea className="app-input min-h-20 w-full" maxLength={2000} value={reply} onChange={(e) => setReply(e.target.value)} /></label>
    <label className="grid gap-1 font-medium">{t.replyAmount}<input className="app-input min-h-11 w-full" type="number" min={0} step="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="app-button app-button--primary" disabled={busy || (!reply.trim() && amount === '')} onClick={() => void send(false)}>{t.sendReply}</button>
      <button type="button" className="app-button app-button--outline" disabled={busy} onClick={() => void send(true)}>{t.decline}</button>
      {message && <span role="status">{message}</span>}
    </div>
  </article>;
}
