'use client';
import type { CelebrationType } from './model';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getBrowserClient } from '@/lib/supabaseBrowser';
import { familyShares, guestCounts, parseWorkspaceRequest, perPersonShare, sharedCost, storableCurrencies, workspaceTotals, type Command, type Workspace, type Expense, type Contact, type Guest } from './workspace';
import { isCeremonyType } from './ceremonyCopy';
import { ceremonyWorkspaceCopy } from './ceremonyWorkspaceCopy';
import { workspaceCopy } from './workspaceCopy';
import { getCelebrationCopy } from './copy';
import { OTHER_CATEGORY, categoryLabel, categoryTotals, expenseCategories, isGuidedCategory } from './categories';
import { guidanceCopy } from './workspaceGuidanceCopy';
import BudgetTemplates from './BudgetTemplates';
import ExampleBudget from './ExampleBudget';
import BudgetIdeas from './BudgetIdeas';
import { editorialCopy, fill } from './editorialCopy';
import BudgetOverview from './BudgetOverview';
import type { ReactNode } from 'react';

export async function celebrationHeaders() {
  const { data, error } = await getBrowserClient().auth.getSession();
  if (error || !data.session?.access_token) throw new Error('AUTHENTICATION_REQUIRED');
  return { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' };
}
type Props = { eventId: string; eventType: CelebrationType; locale: string; onDirty: (dirty: boolean) => void; refreshKey: number; aside?: ReactNode; view?: WorkspaceView };
/** 'all' is the single festa page; the others are the pages of the festa menu. */
export type WorkspaceView = 'all' | 'dashboard' | 'budget' | 'payments' | 'ideas' | 'guests' | 'suppliers' | 'locations';
type Envelope = NonNullable<ReturnType<typeof parseWorkspaceRequest>>;
type SearchResult = { id: string; name: string; city?: string | null };
export default function CelebrationWorkspace({ eventId, eventType, locale, onDirty, refreshKey, aside, view = 'all' }: Props) {
  const all = view === 'all', only: 'supplier' | 'location' | null = view === 'suppliers' ? 'supplier' : view === 'locations' ? 'location' : null;
  const c = workspaceCopy(locale), planCopy = getCelebrationCopy(locale), g = guidanceCopy(locale), cw = ceremonyWorkspaceCopy(locale);
  const ceremony = isCeremonyType(eventType) ? cw.moments[eventType] : null, families = eventType === 'communion';
  const [data, setData] = useState<Workspace | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState<Command | null>(null), [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [uncertain, setUncertain] = useState(false);
  const [search, setSearch] = useState(''), [searchType, setSearchType] = useState<'supplier' | 'location'>(view === 'locations' ? 'location' : 'supplier'), [results, setResults] = useState<SearchResult[] | null>(null);
  const [otherCategory, setOtherCategory] = useState(false), [anchor, setAnchor] = useState(''), formRef = useRef<HTMLFormElement | null>(null);
  // After saving an expense opened from «Idee con il prezzo», bring the person back to that idea.
  const returnTo = useRef(''), [ideasOpen, setIdeasOpen] = useState(false);
  const request = useRef<Envelope | null>(null), saving = useRef(false), alive = useRef(true), searchTicket = useRef(0);
  const endpoint = `/api/my/celebration-workspace?eventId=${encodeURIComponent(eventId)}`;
  const read = useCallback(async () => {
    const response = await fetch(endpoint, { headers: await celebrationHeaders(), cache: 'no-store' });
    if (!response.ok) throw new Error();
    const next = await response.json() as Workspace;
    if (next.eventId !== eventId || next.eventType !== eventType || !Number.isSafeInteger(next.revision) || !Array.isArray(next.expenses) || !Array.isArray(next.guests) || !Array.isArray(next.contacts)) throw new Error();
    // Rows saved before the ceremony details exist carry no reply, meal or family share yet.
    next.guests = next.guests.map(x => ({ ...x, ceremonyRsvp: x.ceremonyRsvp ?? 'pending', menu: x.menu ?? 'pending' }));
    next.expenses = next.expenses.map(x => ({ ...x, share: x.share ?? 'common' }));
    if (alive.current) { setData(next); setFailed(false); }
  }, [endpoint, eventId, eventType]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { let active = true; void read().catch(() => { if (active) setFailed(true); }); return () => { active = false; }; }, [read, attempt, refreshKey]);
  useEffect(() => { onDirty(Boolean(draft || uncertain)); return () => onDirty(false); }, [draft, uncertain, onDirty]);
  useEffect(() => { if (!draft) return; const guard = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', guard); return () => window.removeEventListener('beforeunload', guard); }, [draft]);
  const draftKey = draft ? `${draft.kind}:${'id' in draft ? draft.id : ''}` : '';
  useEffect(() => { if (draftKey) formRef.current?.focus(); }, [draftKey]);
  useEffect(() => { if (!data || draft || !returnTo.current) return; const id = returnTo.current; returnTo.current = ''; requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'center' })); }, [data, draft]);
  // `at` names the button area that opened the editor, so the form renders next to it instead of at the top of a long page.
  function edit(command: Command, at = '', back = '') { if (busy || uncertain || (draft && !window.confirm(c.discard))) return; returnTo.current = back; setAnchor(at); setOtherCategory(command.kind === 'expense' && command.category !== '' && !isGuidedCategory(eventType, command.category)); setDraft(command); setMessage(''); request.current = null; }
  function reload() { if ((draft || uncertain) && !window.confirm(c.discard)) return; request.current = null; setUncertain(false); setDraft(null); setData(null); setFailed(false); setMessage(''); setAttempt(n => n + 1); }
  async function save(command: Command) {
    if (!data || saving.current) return;
    const body = request.current ?? { eventId, revision: data.revision, requestId: crypto.randomUUID(), command };
    if (!parseWorkspaceRequest(body)) { setMessage(planCopy.invalid); return; }
    request.current = body; saving.current = true; setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/my/celebration-workspace', { method: 'POST', headers: await celebrationHeaders(), body: JSON.stringify(body) });
      if ([400, 401, 403, 409].includes(response.status)) { request.current = null; setUncertain(false); setMessage(response.status === 409 ? c.conflict : c.saveError); return; }
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (result.eventId !== eventId || result.requestId !== body.requestId || !Number.isSafeInteger(result.revision)) throw new Error();
      request.current = null; setUncertain(false); setDraft(null); if (returnTo.current) setIdeasOpen(true); setData(null); setMessage(c.saved);
      try { await read(); } catch { setFailed(true); }
    } catch { setUncertain(true); setMessage(c.uncertain); }
    finally { saving.current = false; if (alive.current) setBusy(false); }
  }
  /** Template rows: one request each, every one with the revision returned by the previous save. */
  async function applyMany(commands: Command[]) {
    if (!data || saving.current || draft || uncertain) return;
    saving.current = true; setBusy(true); setMessage('');
    let revision = data.revision, done = 0;
    try {
      for (const command of commands) {
        const body = { eventId, revision, requestId: crypto.randomUUID(), command };
        if (!parseWorkspaceRequest(body)) throw new Error();
        const response = await fetch('/api/my/celebration-workspace', { method: 'POST', headers: await celebrationHeaders(), body: JSON.stringify(body) });
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (result.eventId !== eventId || result.requestId !== body.requestId || !Number.isSafeInteger(result.revision)) throw new Error();
        revision = result.revision; done++;
      }
      setMessage(fill(editorialCopy(locale).added, { count: done }));
    } catch { setMessage(done ? `${fill(editorialCopy(locale).added, { count: done })} ${c.saveError}` : c.saveError); }
    finally {
      saving.current = false;
      // Re-read even after a failure: rows already saved show up and are not offered again.
      try { await read(); } catch { setFailed(true); }
      if (alive.current) setBusy(false);
    }
  }
  async function find() {
    const ticket = ++searchTicket.current; setMessage(''); setResults(null);
    try {
      const response = await fetch(`${endpoint}&kind=${searchType}&search=${encodeURIComponent(search)}`, { headers: await celebrationHeaders(), cache: 'no-store' });
      if (!response.ok) throw new Error(); const result = await response.json();
      if (ticket === searchTicket.current && result.eventId === eventId) setResults(result.results);
    } catch { if (ticket === searchTicket.current) setMessage(c.loadError); }
  }
  if (!data) return <section className="space-y-3 rounded-2xl border p-4">{failed ? <><p role="alert">{c.loadError}</p><button className="app-button app-button--outline" onClick={reload}>{planCopy.retry}</button></> : <p role="status">{planCopy.loading}</p>}</section>;
  const totals = workspaceTotals(data), byCategory = categoryTotals(data.expenses), shares = familyShares(data.expenses), money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: data.currency }).format(value);
  const newExpense = (): Command => ({ kind: 'expense', id: crypto.randomUUID(), description: '', category: '', subcategory: '', supplier: '', amount: 0, stage: 'committed', savedSupplierId: null, share: 'common' });
  const editExpense = (e: Expense): Command => ({ kind: 'expense', id: e.id, category: e.category, subcategory: e.subcategory, description: e.description, supplier: e.supplier, amount: e.amount, stage: e.status === 'quote' ? 'quote' : 'committed', savedSupplierId: e.savedSupplierId, share: e.share });
  const change = (key: string, value: unknown) => setDraft(previous => previous ? { ...previous, [key]: value } as Command : null);
  const input = (key: string, label: string, type = 'text', required = false, maxLength = 200) => <label className="grid min-w-0 gap-1">{label}<input className="app-input min-h-11 w-full min-w-0" type={type} required={required} maxLength={maxLength} {...(type === 'number' ? { min: 0, max: 99999999.99, step: '0.01' } : {})} value={String((draft as unknown as Record<string, unknown>)[key] ?? '')} onChange={e => change(key, type === 'number' ? Number(e.target.value) : e.target.value)} /></label>;
  const attendance = (guests: Guest[]) => { const n = guestCounts(guests); return <div className="mt-4"><h3 className="font-semibold">{cw.attendance}</h3><dl className="mt-2 grid grid-cols-2 gap-3">{([[ceremony!.ceremony, n.ceremony], [ceremony!.party, n.party], [cw.adultMeals, n.adult], [cw.childMeals, n.child], [cw.noMeal, n.noMeal], [cw.mealPending, n.menuPending]] as const).map(([label, value]) => <div key={label} className="min-w-0 rounded-xl border bg-white p-3"><dt className="text-sm">{label}</dt><dd className="font-semibold">{value}</dd></div>)}</dl></div>; };
  const reply = (key: 'rsvp' | 'ceremonyRsvp', label: string) => <label className="grid gap-1">{label}<select className="app-input min-h-11" value={(draft as Extract<Command, { kind: 'guest' }>)[key]} onChange={e => change(key, e.target.value)}>{(['pending', 'yes', 'no'] as const).map(v => <option key={v} value={v}>{c[v]}</option>)}</select></label>;
  const disabled = busy || uncertain || failed;
  const prepare = (command: Command): Command => command.kind === 'expense' ? { ...command, category: command.category.trim(), subcategory: command.subcategory.trim() || command.description.trim().slice(0, 120) } : command;
  function contactEditor(kind: 'supplier' | 'location', contact?: Contact) { edit({ kind: 'contact', entityType: kind, id: contact?.id || crypto.randomUUID(), name: contact?.name || '', address: contact?.address || '', phone: contact?.phone || '', email: contact?.email || '' }, contact ? `contact:${contact.id}` : 'contact-new'); }
  const editor = draft && <form ref={formRef} tabIndex={-1} className="scroll-mt-64 grid min-w-0 gap-4 rounded-2xl border-2 border-sage-600 p-4" onSubmit={e => { e.preventDefault(); void save(prepare(draft)); }} aria-label={c.edit}>
      <fieldset disabled={disabled} className="grid min-w-0 gap-3"><legend className="mb-3 text-lg font-semibold">{draft.kind === 'budget' ? c.budget : draft.kind === 'expense' ? c.addExpense : draft.kind === 'payment' ? c.payment : draft.kind === 'guest' ? c.guests : draft.kind === 'contact' ? c.addContact : c.catalog}</legend>
      {draft.kind === 'budget' && <>{input('totalBudget', c.budget, 'number', true)}<label className="grid gap-1">{c.currency}<select className="app-input min-h-11" disabled={data.expenses.length > 0} value={draft.currency} onChange={e => change('currency', e.target.value)}>{storableCurrencies.map(v => <option key={v}>{v}</option>)}</select></label><small>{c.currencyHint}</small></>}
      {draft.kind === 'expense' && <>{input('description', c.description, 'text', true)}<label className="grid min-w-0 gap-1">{c.category}<select className="app-input min-h-11 w-full min-w-0" required value={otherCategory ? OTHER_CATEGORY : draft.category} onChange={e => { const value = e.target.value; setOtherCategory(value === OTHER_CATEGORY); change('category', value === OTHER_CATEGORY ? '' : value); }}><option value="" disabled>{g.pickCategory}</option>{expenseCategories(eventType).map(key => <option key={key} value={key}>{categoryLabel(key, locale)}</option>)}</select></label>{otherCategory && input('category', g.customCategory, 'text', true, 120)}<label className="grid min-w-0 gap-1">{g.itemOptional}<input className="app-input min-h-11 w-full min-w-0" maxLength={120} aria-describedby="celebration-item-hint" value={draft.subcategory} onChange={e => change('subcategory', e.target.value)} /><small id="celebration-item-hint">{g.itemHint}</small></label>{input('amount', c.amount, 'number', true)}<label className="grid gap-1">{c.stage}<select className="app-input min-h-11" value={draft.stage} onChange={e => change('stage', e.target.value)}><option value="quote">{c.quote}</option><option value="committed">{c.commitment}</option></select></label>{families && <div className="grid gap-1"><label className="grid gap-1">{cw.share}<select className="app-input min-h-11" aria-describedby="celebration-share-hint" value={draft.share} onChange={e => change('share', e.target.value)}>{(['common', 'family_a', 'family_b'] as const).map(v => <option key={v} value={v}>{cw.shares[v]}</option>)}</select></label><small id="celebration-share-hint">{cw.shareHint}</small></div>}{input('supplier', c.supplier)}<label className="grid gap-1">{c.catalog}<select className="app-input min-h-11" value={draft.savedSupplierId || ''} onChange={e => { const contact = data.contacts.find(x => x.id === e.target.value); setDraft({ ...draft, savedSupplierId: contact?.id || null, supplier: contact?.name || draft.supplier }); }}><option value="">—</option>{data.contacts.filter(x => x.kind === 'supplier' && !x.private).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label></>}
      {draft.kind === 'payment' && <>{input('amount', c.amount, 'number', true)}{input('date', c.paymentDate, 'date', true)}{input('note', c.paymentNote, 'text', false, 500)}</>}
      {draft.kind === 'guest' && <>{input('name', c.guestName, 'text', true)}{ceremony && reply('ceremonyRsvp', `${cw.replyFor}: ${ceremony.ceremony}`)}{reply('rsvp', ceremony ? `${cw.replyFor}: ${ceremony.party}` : c.rsvp)}{ceremony && <label className="grid gap-1">{cw.menu}<select className="app-input min-h-11" value={draft.menu} onChange={e => change('menu', e.target.value)}>{(['pending', 'adult', 'child', 'none'] as const).map(v => <option key={v} value={v}>{cw.menus[v]}</option>)}</select></label>}{input('notes', c.notes, 'text', false, 1000)}</>}
      {draft.kind === 'contact' && <>{input('name', c.contactName, 'text', true)}{input('address', c.address, 'text', false, 300)}{input('phone', c.phone, 'tel', false, 100)}{input('email', c.email, 'email')}</>}
      {draft.kind === 'catalog' && <><label className="grid gap-1">{c.quote}<input className="app-input min-h-11" type="number" min="0" max="99999999.99" step="0.01" value={draft.quote ?? ''} onChange={e => change('quote', e.target.value === '' ? null : Number(e.target.value))} /></label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={draft.selected} onChange={e => change('selected', e.target.checked)} />{c.selected}</label></>}
      <button className="app-button app-button--primary min-h-11" type="submit">{c.save}</button><button className="app-button app-button--outline min-h-11" type="button" onClick={() => { setDraft(null); setMessage(''); }}>{c.cancel}</button></fieldset>
      {uncertain && <button className="app-button app-button--primary" type="button" disabled={busy} onClick={() => void save(request.current!.command)}>{c.retry}</button>}
</form>;
  const anchors = new Set(['budget', 'expense-new', 'guest-new', 'contact-new', ...data.expenses.map(e => `expense:${e.id}`), ...data.guests.map(x => `guest:${x.id}`), ...data.contacts.map(x => `contact:${x.id}`), ...(results || []).map(r => `result:${r.id}`)]);
  const place = (at: string) => draft && anchor === at ? editor : null;
  return <section className="min-w-0 space-y-5" aria-label={c.dashboard}>
    {(all || view === 'dashboard' || view === 'budget' || view === 'ideas') && <header id="celebration-dashboard" tabIndex={-1} className="celebration-overview scroll-mt-40"><h2 className="sr-only">{c.dashboard}</h2><div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]"><BudgetOverview locale={locale} currency={data.currency} data={{ budget: data.totalBudget, approved: totals.committed, paid: totals.paid, quoted: byCategory.reduce((n, r) => n + r.quoted, 0), payments: data.expenses.flatMap(e => e.installments), categories: byCategory.map(r => ({ key: r.category, label: categoryLabel(r.category, locale), approved: r.committed, paid: r.paid, quoted: r.quoted })) }} /><div className="grid min-w-0 content-start gap-4">{aside}<div className="budget-overview__card"><h3 className="budget-overview__title">{c.guests}</h3><p className="mt-3 flex items-baseline gap-2"><strong className="text-3xl font-bold text-fg">{totals.confirmed}</strong><span className="text-muted-fg">{c.confirmed.toLowerCase()} / {data.guests.length}</span></p>{data.guests.length > 0 && <div className="budget-overview__bar !my-3 !h-2.5" aria-hidden>{([['yes', 'var(--event-primary, var(--accent-sage-600))'], ['pending', 'color-mix(in srgb, var(--event-primary, var(--accent-sage-600)) 42%, var(--surface-primary))'], ['no', 'color-mix(in srgb, var(--text-primary) 9%, var(--surface-primary))']] as const).map(([rsvp, color]) => { const n = data.guests.filter(x => x.rsvp === rsvp).length; return n ? <span key={rsvp} style={{ flexGrow: n, background: color }} /> : null; })}</div>}{data.guests.length > 0 && <p className="text-sm text-muted-fg">{c.pending}: {data.guests.filter(x => x.rsvp === 'pending').length} · {c.no}: {data.guests.filter(x => x.rsvp === 'no').length}</p>}</div>{sharedCost(eventType) && totals.confirmed > 0 && <div className="budget-overview__card"><p className="text-sm text-muted-fg">{editorialCopy(locale).perPerson}</p><p className="mt-1 text-2xl font-bold text-fg">{money(perPersonShare(totals.committed, totals.confirmed))}</p></div>}</div></div><div className="budget-overview__card mt-4"><button className="app-button app-button--outline" disabled={disabled} onClick={() => edit({ kind: 'budget', totalBudget: data.totalBudget, currency: data.currency }, 'budget')}>{c.edit} · {c.budget}</button>{place('budget')}{data.totalBudget === 0 && <p className="mt-3 text-sm">{g.setBudget}</p>}<ExampleBudget eventType={eventType} country={data.country} locale={locale} currency={data.currency} expenses={data.expenses} disabled={disabled || Boolean(draft)} onUse={command => edit(command, 'budget')} />{data.totalBudget > 0 && totals.available < 0 && <p role="alert" className="mt-3 font-semibold text-red-700">{g.overBudget} {money(-totals.available)}</p>}{ceremony && attendance(data.guests)}{families && <div className="mt-4"><h3 className="font-semibold">{cw.shareTitle}</h3><dl className="mt-2 grid grid-cols-2 gap-3">{([[cw.shares.family_a, shares.familyA], [cw.shares.family_b, shares.familyB]] as const).map(([label, value]) => <div key={label} className="min-w-0 rounded-xl border bg-white p-3"><dt className="text-sm">{label}</dt><dd className="break-words font-semibold">{money(value)}</dd></div>)}</dl><p className="mt-2 text-sm">{cw.shareHint}</p></div>}</div></header>}
    {failed && <p role="alert">{c.loadError}</p>}
    {message && <p role={message === c.saved ? 'status' : 'alert'}>{message}</p>}
    <button className="app-button app-button--outline" disabled={busy} onClick={reload}>{planCopy.retry}</button>
    {draft && !anchors.has(anchor) && editor}
    {(all || view === 'budget' || view === 'ideas' || view === 'payments') && <section id="celebration-expenses" tabIndex={-1} className="celebration-section scroll-mt-40" aria-label={c.expenses}>{view === 'payments' && <h2 className="text-xl font-semibold">{c.paid} · {c.balance}</h2>}{(all || view === 'budget') && <><h2 className="text-xl font-semibold">{c.expenses}</h2><button className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => edit(newExpense(), 'expense-new')}>{c.addExpense}</button>{place('expense-new')}</>}{(all || view === 'ideas') && <><BudgetTemplates eventType={eventType} locale={locale} expenses={data.expenses} disabled={disabled || Boolean(draft)} onApply={applyMany} /><BudgetIdeas eventType={eventType} country={data.country} locale={locale} people={totals.confirmed || data.guests.length} currency={data.currency} expenses={data.expenses} disabled={disabled || Boolean(draft)} initiallyOpen={ideasOpen} onAdd={(command, key) => edit(command, 'ideas', `budget-idea-${key}`)} />{place('ideas')}</>}{view !== 'ideas' && <>{data.expenses.filter(e => view !== 'payments' || e.status !== 'quote').length === 0 && <p className="text-sm">{g.noExpenses}</p>}
      {data.expenses.filter(e => view !== 'payments' || e.status !== 'quote').map(e => <article key={e.id} className="min-w-0 space-y-2 rounded-2xl border p-4"><h3 className="break-words font-semibold">{e.description}</h3><p className="break-words text-sm">{[categoryLabel(e.category, locale), e.subcategory !== e.description ? e.subcategory : '', e.supplier, families ? cw.shares[e.share] : ''].filter(Boolean).join(' · ')}</p><p>{e.status === 'quote' ? c.quote : c.commitment}: {e.status === 'quote' && e.amount === 0 ? editorialCopy(locale).toQuote : money(e.amount)}</p><p>{c.paid}: {money(e.paid)} · {c.balance}: {money(e.amount - e.paid)}</p><div className="flex flex-wrap gap-2"><button className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => edit(editExpense(e), `expense:${e.id}`)}>{c.edit}</button>{e.status !== 'quote' && e.amount > e.paid && <button className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => edit({ kind: 'payment', id: crypto.randomUUID(), expenseId: e.id, amount: Number((e.amount - e.paid).toFixed(2)), date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()), note: '' }, `expense:${e.id}`)}>{c.payment}</button>}</div>{place(`expense:${e.id}`)}{e.installments.length > 0 && <details><summary className="min-h-11 cursor-pointer">{c.history}</summary><ul className="space-y-2">{e.installments.map(p => <li className="break-words" key={p.id}>{p.date} · {money(p.amount)}{p.note && ` · ${p.note}`}</li>)}</ul></details>}</article>)}</>}
    </section>}
    {(all || view === 'guests') && <section id="celebration-guests" tabIndex={-1} className="celebration-section scroll-mt-40" aria-label={c.guests}><h2 className="text-xl font-semibold">{c.guests}</h2><button className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => edit({ kind: 'guest', id: crypto.randomUUID(), name: '', rsvp: 'pending', notes: '', ceremonyRsvp: 'pending', menu: 'pending' }, 'guest-new')}>{c.addGuest}</button>{place('guest-new')}{data.guests.length === 0 && <p className="text-sm">{g.noGuests}</p>}{data.guests.map(g => <article key={g.id} className="min-w-0 space-y-2 rounded-2xl border p-4"><h3 className="break-words font-semibold">{g.name}</h3>{ceremony ? <p>{ceremony.ceremony}: {c[g.ceremonyRsvp]} · {ceremony.party}: {c[g.rsvp]} · {cw.menu}: {cw.menus[g.menu]}</p> : <p>{c[g.rsvp]}</p>}<p className="break-words">{g.notes}</p><button className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => edit({ kind: 'guest', ...g }, `guest:${g.id}`)}>{c.edit}</button>{place(`guest:${g.id}`)}</article>)}</section>}
    {(all || only) && <section id="celebration-contacts" tabIndex={-1} className="celebration-section scroll-mt-40" aria-label={c.catalog}><h2 className="text-xl font-semibold">{only === 'supplier' ? c.suppliers : only === 'location' ? c.locations : `${c.suppliers} / ${c.locations}`}</h2><div className="flex flex-wrap gap-2">{(only ? [only] : ['supplier', 'location'] as const).map((kind: 'supplier' | 'location') => <button key={kind} className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => contactEditor(kind)}>{c.addContact} · {kind === 'supplier' ? c.suppliers : c.locations}</button>)}</div>{place('contact-new')}
      <form className="grid min-w-0 gap-3" onSubmit={e => { e.preventDefault(); void find(); }}>{!only && <label className="grid gap-1">{c.stage}<select className="app-input min-h-11" value={searchType} onChange={e => { searchTicket.current++; setSearchType(e.target.value as typeof searchType); setResults(null); }}><option value="supplier">{c.suppliers}</option><option value="location">{c.locations}</option></select></label>}<label className="grid gap-1">{c.searchHint}<input className="app-input min-h-11 min-w-0" required minLength={2} maxLength={100} value={search} onChange={e => { searchTicket.current++; setSearch(e.target.value); setResults(null); }} /></label><button className="app-button app-button--outline min-h-11" disabled={disabled}>{c.search}</button></form>
      {results?.length === 0 && <p>{c.noResults}</p>}{results?.map(r => <div className="min-w-0 rounded-xl border p-3" key={r.id}><p className="break-words">{r.name}{r.city ? <span className="text-sm text-gray-600"> · {r.city}</span> : null}</p><button className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => { const existing = data.contacts.find(x => !x.private && x.kind === searchType && x.catalogId === r.id); edit({ kind: 'catalog', entityType: searchType, catalogId: r.id, quote: existing?.quote ?? null, selected: existing?.selected ?? false }, `result:${r.id}`); }}>{c.save}</button>{place(`result:${r.id}`)}</div>)}
      {data.contacts.filter(x => !only || x.kind === only).length === 0 && <p className="text-sm">{g.noContacts}</p>}{data.contacts.filter(x => !only || x.kind === only).map(contact => <article key={contact.id} className="min-w-0 space-y-2 rounded-2xl border p-4"><h3 className="break-words font-semibold">{contact.name}</h3><p className="text-sm">{contact.kind === 'supplier' ? c.suppliers : c.locations} · {contact.private ? c.privateContact : c.catalog}{contact.selected && ` · ${c.selected}`}</p><p className="break-words">{contact.address}</p><p className="break-words">{contact.phone} {contact.email}</p>{contact.quote !== null && <p>{c.quote}: {money(contact.quote)}</p>}<button className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => contact.private ? contactEditor(contact.kind, contact) : edit({ kind: 'catalog', entityType: contact.kind, catalogId: contact.catalogId!, quote: contact.quote, selected: contact.selected }, `contact:${contact.id}`)}>{c.edit}</button>{place(`contact:${contact.id}`)}</article>)}
    </section>}
  </section>;
}
