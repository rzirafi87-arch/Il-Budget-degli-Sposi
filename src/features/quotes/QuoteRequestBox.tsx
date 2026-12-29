'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { getQuoteCopy } from './copy';
import { loadQuotes, quoteCall, quoteSession, type QuoteList, type QuoteRequest } from './api';
import QuoteSend from './QuoteSend';

type Props = { kind: 'supplier' | 'location'; targetId: string; city: string | null; locale: string };
type Form = { occasion: string; eventDate: string; city: string; guests: string; budget: string; message: string; contactName: string; contactEmail: string; contactPhone: string };

/** “Ask for a quote” box on a supplier or venue page. Hidden when the feature is off. */
export default function QuoteRequestBox({ kind, targetId, city, locale }: Props) {
  const t = getQuoteCopy(locale);
  const [state, setState] = useState<Awaited<ReturnType<typeof loadQuotes>> | undefined>(undefined);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [last, setLast] = useState<QuoteRequest | null>(null);

  const load = useCallback(async () => {
    try { setState(await loadQuotes(targetId)); } catch { setState('error'); }
  }, [targetId]);
  useEffect(() => { void load(); }, [load]);

  if (state === undefined || state === null) return null;
  const box = (children: React.ReactNode) => <section id="quote-request" className="app-card app-card--md space-y-3" aria-labelledby="quote-request-title">
    <h2 id="quote-request-title" className="text-lg font-semibold">{t.title}</h2>{children}</section>;
  if (state === 'signin') return box(<p className="text-sm text-muted-fg">{t.signIn}</p>);
  if (state === 'choose') return box(<p className="text-sm text-muted-fg">{t.chooseEvent}</p>);
  if (state === 'none') return box(<p className="text-sm text-muted-fg">{t.noEvent}</p>);
  if (state === 'error') return box(<><p role="alert" className="text-sm">{t.readError}</p><button type="button" className="app-button app-button--outline" onClick={() => void load()}>{t.retry}</button></>);
  const list = state as QuoteList;

  async function start() {
    const session = await quoteSession();
    setError(''); setLast(null);
    setForm({
      occasion: list.event.name ?? '', eventDate: list.event.date?.slice(0, 10) ?? '', city: city ?? '', guests: '', budget: '',
      message: t.messageDefault, contactName: '', contactEmail: session?.email ?? '', contactPhone: '',
    });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form) return;
    setBusy(true); setError('');
    try {
      const { request } = await quoteCall('POST', { targetKind: kind, targetId, ...form, guests: form.guests || null, budget: form.budget || null, eventDate: form.eventDate || null });
      setLast(request); setForm(null);
      setState({ ...list, requests: [request, ...list.requests] });
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      setError(code === 'QUOTE_REQUEST_LIMIT' ? t.limit : code === 'INVALID_EMAIL' ? t.invalidEmail : code === 'INVALID_PHONE' ? t.invalidPhone : t.error);
    } finally { setBusy(false); }
  }

  async function markSent(request: QuoteRequest) {
    if (request.status !== 'saved') return;
    try {
      await quoteCall('PATCH', { id: request.id, status: 'sent' });
      setState({ ...list, requests: list.requests.map((r) => r.id === request.id ? { ...r, status: 'sent' } : r) });
    } catch { /* the organiser can still change the status from the list */ }
  }

  const field = (key: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    <label className="grid gap-1 text-sm font-medium">{label}<input className="app-input min-h-11 w-full" value={form![key]} onChange={(e) => setForm({ ...form!, [key]: e.target.value })} {...props} /></label>;

  return box(<>
    <p className="text-sm text-muted-fg">{t.intro}</p>
    {last && <div role="status" className="space-y-2 rounded-xl border bg-sage-50 p-3"><p className="text-sm font-semibold">{t.saved}</p>
      <QuoteSend t={t} request={last} target={last.target} locale={locale} onSent={() => void markSent(last)} /></div>}
    {!form && <button type="button" className="app-button app-button--primary" onClick={() => void start()}>{t.open}</button>}
    {form && <form className="grid gap-3" onSubmit={(e) => void save(e)}>
      {field('occasion', t.occasion, { maxLength: 160 })}
      <div className="grid gap-3 sm:grid-cols-2">
        {field('eventDate', t.date, { type: 'date' })}
        {field('city', t.city, { maxLength: 120 })}
        {field('guests', t.guests, { type: 'number', min: 1, max: 5000, inputMode: 'numeric' })}
        {field('budget', t.budget, { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' })}
      </div>
      <label className="grid gap-1 text-sm font-medium">{t.message}<textarea className="app-input min-h-28 w-full" required maxLength={2000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        {field('contactName', t.yourName, { maxLength: 120, autoComplete: 'name' })}
        {field('contactEmail', t.yourEmail, { type: 'email', maxLength: 254, autoComplete: 'email' })}
        {field('contactPhone', t.yourPhone, { type: 'tel', maxLength: 40, autoComplete: 'tel' })}
      </div>
      <p className="text-xs text-muted-fg">{t.privacy}</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="app-button app-button--primary">{t.save}</button>
        <button type="button" disabled={busy} className="app-button app-button--outline" onClick={() => setForm(null)}>{t.cancel}</button>
      </div>
    </form>}
    {list.requests.length > 0 && <div className="space-y-2">
      <h3 className="text-sm font-semibold">{t.alreadyAsked}</h3>
      <ul className="space-y-2">{list.requests.map((r) => <li key={r.id} className="rounded-xl border p-3 text-sm">
        <span className="font-semibold">{t.statuses[r.status]}</span>{r.occasion && ` · ${r.occasion}`}
        {r.id !== last?.id && <details className="mt-2"><summary className="cursor-pointer">{t.sendAgain}</summary><div className="mt-2"><QuoteSend t={t} request={r} target={r.target} locale={locale} onSent={() => void markSent(r)} /></div></details>}
      </li>)}</ul>
    </div>}
    <Link className="inline-block text-sm underline" href={`/${locale}/preventivi`}>{t.allRequests}</Link>
  </>);
}
