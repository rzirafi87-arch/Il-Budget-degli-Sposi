/**
 * Shared expenses between friends (28 December 2026 request), saved in the plan details as
 * "split". Each expense records who paid it and who shares it (split equally); transfers record
 * money given back between friends. Balances and the suggested transfers are computed here and
 * never stored. The app does not collect or send payments.
 * The database validator (private.valid_celebration_details) applies the same rules.
 */
export type SplitPerson = { id: string; name: string };
/** "among" lists who shares the expense; empty means the whole group. */
export type SplitExpense = { id: string; description: string; amount: number; paidBy: string; among: string[]; date: string | null };
export type SplitTransfer = { id: string; from: string; to: string; amount: number; date: string | null };
export type Split = { people: SplitPerson[]; expenses: SplitExpense[]; transfers: SplitTransfer[] };

export const SPLIT_PEOPLE_LIMIT = 30;
export const SPLIT_LIST_LIMIT = 100;
export const emptySplit = (): Split => ({ people: [], expenses: [], transfers: [] });

const plain = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === 'object' && !Array.isArray(x) && [Object.prototype, null].includes(Object.getPrototypeOf(x));
const exact = (x: Record<string, unknown>, keys: string[]) => Object.keys(x).sort().join(',') === [...keys].sort().join(',');
const text = (x: unknown, max: number) => typeof x === 'string' && x.length <= max && !/[\u0000-\u001F\u007F]/.test(x) && !!x.trim();
const id = (x: unknown): x is string => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(x);
const money = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= 99_999_999.99 && Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;
const day = (x: unknown) => {
  if (x === null) return true;
  if (typeof x !== 'string' || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(x)) return false;
  const d = new Date(`${x}T12:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === x;
};
function uniqueIds(list: Record<string, unknown>[]) {
  const ids = new Set<string>();
  for (const v of list) { if (!id(v.id) || ids.has(v.id)) return false; ids.add(v.id); }
  return true;
}

export function validSplit(x: unknown): x is Split {
  if (!plain(x) || !exact(x, ['people', 'expenses', 'transfers'])) return false;
  const { people, expenses, transfers } = x;
  if (!Array.isArray(people) || people.length > SPLIT_PEOPLE_LIMIT || !Array.isArray(expenses) || expenses.length > SPLIT_LIST_LIMIT || !Array.isArray(transfers) || transfers.length > SPLIT_LIST_LIMIT) return false;
  if (!people.every(p => plain(p) && exact(p, ['id', 'name']) && text(p.name, 60)) || !uniqueIds(people)) return false;
  const known = new Set((people as SplitPerson[]).map(p => p.id));
  if (!expenses.every(e => plain(e) && exact(e, ['id', 'description', 'amount', 'paidBy', 'among', 'date']) && text(e.description, 120) && money(e.amount)
    && known.has(e.paidBy as string) && Array.isArray(e.among) && e.among.every(a => known.has(a as string)) && new Set(e.among).size === e.among.length && day(e.date)) || !uniqueIds(expenses)) return false;
  if (!transfers.every(t => plain(t) && exact(t, ['id', 'from', 'to', 'amount', 'date']) && known.has(t.from as string) && known.has(t.to as string) && t.from !== t.to
    && money(t.amount) && day(t.date)) || !uniqueIds(transfers)) return false;
  return true;
}

const cents = (n: number) => Math.round(n * 100);
/** Who shares an expense, in the group's order; empty "among" is the whole group. */
export function sharers(split: Split, expense: SplitExpense): string[] {
  return split.people.map(p => p.id).filter(p => !expense.among.length || expense.among.includes(p));
}
/**
 * Balance of each friend in cents turned back to money: positive = should receive, negative = owes.
 * An expense is split equally; leftover cents go to the first sharers in the group's order.
 */
export function splitBalances(split: Split): { id: string; name: string; paid: number; share: number; balance: number }[] {
  const rows = new Map(split.people.map(p => [p.id, { paid: 0, share: 0, balance: 0 }]));
  for (const e of split.expenses) {
    const who = sharers(split, e), total = cents(e.amount);
    const payer = rows.get(e.paidBy);
    if (!payer || !who.length) continue;
    payer.paid += total; payer.balance += total;
    const base = Math.floor(total / who.length), rest = total - base * who.length;
    who.forEach((p, i) => { const r = rows.get(p)!, part = base + (i < rest ? 1 : 0); r.share += part; r.balance -= part; });
  }
  for (const t of split.transfers) {
    const from = rows.get(t.from), to = rows.get(t.to);
    if (!from || !to) continue;
    from.balance += cents(t.amount); to.balance -= cents(t.amount);
  }
  return split.people.map(p => { const r = rows.get(p.id)!; return { id: p.id, name: p.name, paid: r.paid / 100, share: r.share / 100, balance: r.balance / 100 }; });
}
/** Fewest simple transfers that settle everyone: the largest debtor pays the largest creditor first. */
export function settleUp(split: Split): { from: string; to: string; amount: number }[] {
  const order = new Map(split.people.map((p, i) => [p.id, i]));
  const sort = (list: { id: string; c: number }[]) => list.sort((a, b) => b.c - a.c || order.get(a.id)! - order.get(b.id)!);
  const balances = splitBalances(split).map(b => ({ id: b.id, c: cents(b.balance) }));
  const creditors = sort(balances.filter(b => b.c > 0)), debtors = sort(balances.filter(b => b.c < 0).map(b => ({ id: b.id, c: -b.c })));
  const result: { from: string; to: string; amount: number }[] = [];
  while (creditors.length && debtors.length) {
    const cr = creditors[0], de = debtors[0], amount = Math.min(cr.c, de.c);
    result.push({ from: de.id, to: cr.id, amount: amount / 100 });
    cr.c -= amount; de.c -= amount;
    if (!cr.c) creditors.shift(); else sort(creditors);
    if (!de.c) debtors.shift(); else sort(debtors);
  }
  return result;
}
export function splitTotal(split: Split): number {
  return split.expenses.reduce((n, e) => n + cents(e.amount), 0) / 100;
}
/** A friend can be removed only when no expense or transfer mentions them. */
export function personInUse(split: Split, personId: string): boolean {
  return split.expenses.some(e => e.paidBy === personId || e.among.includes(personId)) || split.transfers.some(t => t.from === personId || t.to === personId);
}
/** Adding a friend keeps past "whole group" expenses on the people who were there. */
export function addPerson(split: Split, person: SplitPerson): Split {
  const before = split.people.map(p => p.id);
  return { ...split, people: [...split.people, person], expenses: split.expenses.map(e => e.among.length || !before.length ? e : { ...e, among: before }) };
}
