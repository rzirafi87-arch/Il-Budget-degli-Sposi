'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { QUOTE_STATUSES, type QuoteStatus } from '@/lib/quoteRequests';
import { fill, getQuoteCopy } from './copy';
import { loadQuotes, quoteCall, type QuoteList, type QuoteRequest } from './api';
import QuoteSend from './QuoteSend';
import { formatDay, formatEuro } from './text';

/** List of the quote requests of the open event, to follow them and compare the prices received. */
export default function QuoteRequestsPage({ locale }: { locale: string }) {
  const t = getQuoteCopy(locale);
  const [state, setState] = useState<Awaited<ReturnType<typeof loadQuotes>> | undefined>(undefined);
  const load = useCallback(() => loadQuotes().then(setState, () => setState('error')), []);
  useEffect(() => { let live = true; loadQuotes().then((v) => { if (live) setState(v); }, () => { if (live) setState('error'); }); return () => { live = false; }; }, []);

  const header = <header className="space-y-2"><h1 className="font-serif text-3xl">{t.pageTitle}</h1><p className="text-muted-fg">{t.pageIntro}</p></header>;
  if (state === undefined) return <section className="space-y-4">{header}<p role="status">…</p></section>;
  if (state === null) return <section className="space-y-4">{header}<p>{t.readError}</p></section>;
  if (state === 'signin') return <section className="space-y-4">{header}<p>{t.signIn}</p><Link className="app-button app-button--primary" href={`/${locale}/auth`}>{t.signIn.replace(/\.$/, '')}</Link></section>;
  if (state === 'choose') return <section className="space-y-4">{header}<p>{t.chooseEvent}</p></section>;
  if (state === 'none') return <section className="space-y-4">{header}<p>{t.noEvent}</p></section>;
  if (state === 'error') return <section className="space-y-4">{header}<p role="alert">{t.readError}</p><button type="button" className="app-button app-button--outline" onClick={() => void load()}>{t.retry}</button></section>;
  const list = state as QuoteList;
  const replace = (request: QuoteRequest) => setState({ ...list, requests: list.requests.map((r) => r.id === request.id ? { ...r, ...request, target: r.target } : r) });
  const remove = (id: string) => setState({ ...list, requests: list.requests.filter((r) => r.id !== id) });
  const priced = list.requests.filter((r) => r.quoted_amount !== null && r.status !== 'declined');
  const cheapest = priced.reduce<QuoteRequest | null>((best, r) => !best || Number(r.quoted_amount) < Number(best.quoted_amount) ? r : best, null);

  return <section className="space-y-5">
    {header}
    {list.requests.length === 0 ? <div className="app-card app-card--md space-y-3"><p>{t.empty}</p><div className="flex flex-wrap gap-2">
      <Link className="app-button app-button--primary" href={`/${locale}/fornitori`}>{t.goCatalog}</Link>
      <Link className="app-button app-button--outline" href={`/${locale}/location`}>{t.goLocations}</Link></div></div> : <>
      <div className="app-card app-card--sm space-y-1">
        <p className="font-semibold">{fill(t.summary, { received: priced.length, total: list.requests.length })}</p>
        {cheapest && <p className="text-sm">{fill(t.cheapest, { name: cheapest.target_name, amount: formatEuro(Number(cheapest.quoted_amount), locale) })}</p>}
      </div>
      <ul className="space-y-3">{list.requests.map((r) => <li key={r.id}><QuoteItem request={r} locale={locale} onChange={replace} onRemove={remove} /></li>)}</ul>
    </>}
  </section>;
}

function QuoteItem({ request, locale, onChange, onRemove }: { request: QuoteRequest; locale: string; onChange: (r: QuoteRequest) => void; onRemove: (id: string) => void }) {
  const t = getQuoteCopy(locale);
  const [status, setStatus] = useState<QuoteStatus>(request.status);
  const [amount, setAmount] = useState(request.quoted_amount === null ? '' : String(request.quoted_amount));
  const [notes, setNotes] = useState(request.notes);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  const dirty = status !== request.status || amount !== (request.quoted_amount === null ? '' : String(request.quoted_amount)) || notes !== request.notes;
  const href = request.target_kind === 'supplier' ? `/${locale}/fornitori/${request.supplier_id}` : `/${locale}/location/${request.location_id}`;
  const linked = request.supplier_id || request.location_id;

  async function save(patch?: Partial<{ status: QuoteStatus }>) {
    setBusy(true); setMessage('');
    try {
      const body = patch ?? { status, quotedAmount: amount === '' ? null : amount, notes };
      const { request: updated } = await quoteCall('PATCH', { id: request.id, ...body });
      onChange(updated); setStatus(updated.status); setMessage(t.savedShort);
    } catch { setMessage(t.error); } finally { setBusy(false); }
  }
  async function remove() {
    if (!window.confirm(t.confirmRemove)) return;
    setBusy(true);
    try { await quoteCall('DELETE', undefined, `?id=${request.id}`); onRemove(request.id); } catch { setMessage(t.error); setBusy(false); }
  }

  return <article className="app-card app-card--md space-y-3">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-fg">{request.target_kind === 'supplier' ? t.supplier : t.location}</p>
        <h2 className="break-words text-lg font-semibold">{linked ? <Link className="underline" href={href}>{request.target_name}</Link> : request.target_name}</h2>
        <p className="text-sm text-muted-fg">{fill(t.sentOn, { date: formatDay(request.created_at, locale) })}{request.occasion && ` · ${request.occasion}`}</p>
      </div>
      <span className="rounded-full border px-3 py-1 text-sm font-semibold">{t.statuses[request.status]}</span>
    </div>
    {request.supplier_reply && <div className="rounded-xl border bg-sage-50 p-3 text-sm"><p className="font-semibold">{t.reply}</p><p className="whitespace-pre-wrap break-words">{request.supplier_reply}</p></div>}
    {request.status === 'saved' && <QuoteSend t={t} request={request} target={request.target} locale={locale} onSent={() => void save({ status: 'sent' })} />}
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm font-medium">{t.status}<select className="app-select min-h-11 w-full" value={status} onChange={(e) => setStatus(e.target.value as QuoteStatus)}>{QUOTE_STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}</select></label>
      <label className="grid gap-1 text-sm font-medium">{t.quoted}<input className="app-input min-h-11 w-full" type="number" min={0} step="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
    </div>
    <label className="grid gap-1 text-sm font-medium">{t.notes}<textarea className="app-input min-h-20 w-full" maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="app-button app-button--primary" disabled={busy || !dirty} onClick={() => void save()}>{t.saveChanges}</button>
      {request.status !== 'saved' && <details><summary className="app-button app-button--outline cursor-pointer list-none">{t.sendAgain}</summary><div className="mt-2"><QuoteSend t={t} request={request} target={request.target} locale={locale} /></div></details>}
      <button type="button" className="app-button app-button--ghost" disabled={busy} onClick={() => void remove()}>{t.remove}</button>
      {message && <span role="status" className="text-sm">{message}</span>}
    </div>
  </article>;
}
