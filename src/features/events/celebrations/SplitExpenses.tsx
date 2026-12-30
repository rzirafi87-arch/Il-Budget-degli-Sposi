'use client';
import { addPerson, personInUse, settleUp, sharers, splitBalances, splitTotal, SPLIT_LIST_LIMIT, SPLIT_PEOPLE_LIMIT, type Split, type SplitExpense, type SplitTransfer } from './split';
import { splitCopy } from './splitCopy';

type Props = { split: Split; locale: string; currency: string; disabled: boolean; onChange: (split: Split) => void };
const shortId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 10);
const today = () => new Date().toISOString().slice(0, 10);

/** Splitwise-style shared expenses between friends, saved with the plan (details.split). */
export default function SplitExpenses({ split, locale, currency, disabled, onChange }: Props) {
  const t = splitCopy(locale);
  const money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
  const num = (value: string) => { const n = Math.round(Number(value) * 100) / 100; return Number.isFinite(n) ? n : 0; };
  const name = (id: string) => split.people.find(p => p.id === id)?.name.trim() || '?';
  const input = 'app-input min-h-11 w-full min-w-0', row = 'grid min-w-0 gap-2 rounded-xl border bg-white p-3';
  const enough = split.people.length >= 2;
  const updateExpense = (id: string, patch: Partial<SplitExpense>) => onChange({ ...split, expenses: split.expenses.map(e => e.id === id ? { ...e, ...patch } : e) });
  const updateTransfer = (id: string, patch: Partial<SplitTransfer>) => onChange({ ...split, transfers: split.transfers.map(x => x.id === id ? { ...x, ...patch } : x) });
  const toggleSharer = (e: SplitExpense, person: string, on: boolean) => {
    const current = sharers(split, e), next = on ? [...current, person] : current.filter(p => p !== person);
    if (!next.length) return;
    updateExpense(e.id, { among: next.length === split.people.length ? [] : split.people.map(p => p.id).filter(p => next.includes(p)) });
  };
  const balances = splitBalances(split), suggestions = settleUp(split);

  return <fieldset className="grid min-w-0 gap-3" data-testid="split-expenses"><legend className="font-semibold">{t.title}</legend><p className="text-sm">{t.hint}</p>
    <h3 className="font-semibold">{t.friends}</h3>
    {split.people.map((p, i) => { const used = personInUse(split, p.id); return <div key={p.id} className="flex min-w-0 items-end gap-2">
      <label className="grid min-w-0 flex-1 gap-1">{t.friend} {i + 1}<input className={input} required maxLength={60} value={p.name} onChange={e => onChange({ ...split, people: split.people.map(x => x.id === p.id ? { ...x, name: e.target.value } : x) })} /></label>
      <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || used} title={used ? t.inUse : undefined} onClick={() => onChange({ ...split, people: split.people.filter(x => x.id !== p.id) })}>{t.remove} {i + 1}</button>
    </div>; })}
    <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || split.people.length >= SPLIT_PEOPLE_LIMIT} onClick={() => onChange(addPerson(split, { id: shortId(), name: '' }))}>{t.addFriend}</button>

    <h3 className="font-semibold">{t.expenses}</h3>
    {!enough && <p className="text-sm">{t.needFriends}</p>}
    {split.expenses.map((e, i) => { const who = sharers(split, e); return <div key={e.id} className={row}>
      <label className="grid gap-1">{t.description} {i + 1}<input className={input} required maxLength={120} value={e.description} onChange={x => updateExpense(e.id, { description: x.target.value })} /></label>
      <label className="grid gap-1">{t.amount} {i + 1}<input className={input} type="number" min="0.01" max="99999999.99" step="0.01" value={e.amount || ''} onChange={x => updateExpense(e.id, { amount: num(x.target.value) })} /></label>
      <label className="grid gap-1">{t.paidBy} {i + 1}<select className={input} value={e.paidBy} onChange={x => updateExpense(e.id, { paidBy: x.target.value })}>{split.people.map(p => <option key={p.id} value={p.id}>{name(p.id)}</option>)}</select></label>
      <label className="grid gap-1">{t.date} {i + 1}<input className={input} type="date" value={e.date ?? ''} onChange={x => updateExpense(e.id, { date: x.target.value || null })} /></label>
      <fieldset className="grid gap-1"><legend className="text-sm">{t.sharedBy} {i + 1}{!e.among.length ? ` · ${t.everyone}` : ''}</legend>
        <div className="flex flex-wrap gap-x-4">{split.people.map(p => <label key={p.id} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={who.includes(p.id)} disabled={disabled || (who.length === 1 && who[0] === p.id)} onChange={x => toggleSharer(e, p.id, x.target.checked)} />{name(p.id)}</label>)}</div>
      </fieldset>
      <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => onChange({ ...split, expenses: split.expenses.filter(x => x.id !== e.id) })}>{t.remove} {i + 1}</button>
    </div>; })}
    <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || !enough || split.expenses.length >= SPLIT_LIST_LIMIT} onClick={() => onChange({ ...split, expenses: [...split.expenses, { id: shortId(), description: '', amount: 0, paidBy: split.people[0].id, among: [], date: today() }] })}>{t.addExpense}</button>

    {enough && <>
      <h3 className="font-semibold">{t.summary}</h3>
      <p>{t.total}: <strong>{money(splitTotal(split))}</strong></p>
      <ul className="grid gap-2">{balances.map(b => <li key={b.id} className={row}>
        <span className="font-semibold">{name(b.id)}</span>
        <span className="text-sm">{t.paid} {money(b.paid)} · {t.share} {money(b.share)}</span>
        <span>{t.balance}: {b.balance > 0 ? `${t.getsBack} ${money(b.balance)}` : b.balance < 0 ? `${t.owes} ${money(-b.balance)}` : t.even}</span>
      </li>)}</ul>
      <h3 className="font-semibold">{t.settle}</h3>
      {suggestions.length ? <ul className="grid gap-2">{suggestions.map(s => <li key={`${s.from}-${s.to}`} className={`${row} sm:flex sm:items-center sm:justify-between`}>
        <span>{t.settleLine.replace('{from}', name(s.from)).replace('{to}', name(s.to)).replace('{amount}', money(s.amount))}</span>
        <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || split.transfers.length >= SPLIT_LIST_LIMIT} onClick={() => onChange({ ...split, transfers: [...split.transfers, { id: shortId(), from: s.from, to: s.to, amount: s.amount, date: today() }] })}>{t.markSettled}</button>
      </li>)}</ul> : <p role="status">{t.allSettled}</p>}

      <h3 className="font-semibold">{t.transfers}</h3>
      {split.transfers.map((x, i) => <div key={x.id} className={row}>
        <label className="grid gap-1">{t.from} {i + 1}<select className={input} value={x.from} onChange={e => updateTransfer(x.id, { from: e.target.value })}>{split.people.map(p => <option key={p.id} value={p.id}>{name(p.id)}</option>)}</select></label>
        <label className="grid gap-1">{t.to} {i + 1}<select className={input} value={x.to} onChange={e => updateTransfer(x.id, { to: e.target.value })}>{split.people.map(p => <option key={p.id} value={p.id}>{name(p.id)}</option>)}</select></label>
        <label className="grid gap-1">{t.amount} {i + 1}<input className={input} type="number" min="0.01" max="99999999.99" step="0.01" value={x.amount || ''} onChange={e => updateTransfer(x.id, { amount: num(e.target.value) })} /></label>
        <label className="grid gap-1">{t.date} {i + 1}<input className={input} type="date" value={x.date ?? ''} onChange={e => updateTransfer(x.id, { date: e.target.value || null })} /></label>
        <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled} onClick={() => onChange({ ...split, transfers: split.transfers.filter(y => y.id !== x.id) })}>{t.remove} {i + 1}</button>
      </div>)}
      <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || split.transfers.length >= SPLIT_LIST_LIMIT} onClick={() => onChange({ ...split, transfers: [...split.transfers, { id: shortId(), from: split.people[1].id, to: split.people[0].id, amount: 0, date: today() }] })}>{t.addTransfer}</button>
    </>}
  </fieldset>;
}
