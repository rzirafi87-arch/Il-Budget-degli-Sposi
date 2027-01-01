import type { CelebrationType } from './model';

export type Expense = { id: string; category: string; subcategory: string; description: string; supplier: string; amount: number; paid: number; status: string; share: Share; savedSupplierId: string | null; installments: { id: string; amount: number; date: string; note: string }[] };
export type Reply = 'pending' | 'yes' | 'no';
export type Menu = 'pending' | 'adult' | 'child' | 'none';
/** Who pays an expense when two families celebrate a First Communion together. */
export type Share = 'common' | 'family_a' | 'family_b';
/** `rsvp` is the party or meal; `ceremonyRsvp` the celebration itself (ceremony events only). */
export type Guest = { id: string; name: string; rsvp: Reply; notes: string; ceremonyRsvp: Reply; menu: Menu };
export type Contact = { id: string; kind: 'supplier' | 'location'; name: string; address: string; phone: string; email: string; quote: number | null; selected: boolean; private: boolean; catalogId?: string };
/** Currencies the celebration budget can store (mutate_celebration_workspace): one for every country the app offers. */
export const storableCurrencies = ['EUR', 'GBP', 'USD', 'MXN', 'JPY', 'CNY', 'INR', 'AED', 'BRL'] as const;
export type Workspace = { eventId: string; eventType: CelebrationType; revision: number; totalBudget: number; currency: string; expenses: Expense[]; guests: Guest[]; contacts: Contact[]; country?: string | null };
export type Command =
  | { kind: 'budget'; totalBudget: number; currency: string }
  | { kind: 'expense'; id: string; category: string; subcategory: string; description: string; supplier: string; amount: number; stage: 'quote' | 'committed'; savedSupplierId: string | null; share: Share }
  | { kind: 'payment'; expenseId: string; id: string; amount: number; date: string; note: string }
  | { kind: 'guest'; id: string; name: string; rsvp: Reply; notes: string; ceremonyRsvp: Reply; menu: Menu }
  | { kind: 'contact'; id: string; entityType: 'supplier' | 'location'; name: string; address: string; phone: string; email: string }
  | { kind: 'catalog'; entityType: 'supplier' | 'location'; catalogId: string; quote: number | null; selected: boolean };

const uuid = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(x);
const validDate = (x: string) => { const date = new Date(x); return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === x; };
const money = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 99_999_999.99 && Math.abs(x * 100 - Math.round(x * 100)) < 0.000001;
const text = (x: unknown, max: number, required = false): x is string => typeof x === 'string' && x.length <= max && (!required || !!x.trim());
export function parseWorkspaceRequest(value: unknown): { eventId: string; requestId: string; revision: number; command: Command } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const b = value as Record<string, unknown>;
  if (Object.keys(b).sort().join(',') !== 'command,eventId,requestId,revision' || !uuid(b.eventId) || !uuid(b.requestId) || !Number.isSafeInteger(b.revision) || (b.revision as number) < 0 || (b.revision as number) >= 2147483647 || !b.command || typeof b.command !== 'object' || Array.isArray(b.command)) return null;
  const c = b.command as Record<string, unknown>;
  const fields: Record<string, string[]> = {
    budget: ['kind', 'totalBudget', 'currency'], expense: ['kind', 'id', 'category', 'subcategory', 'description', 'supplier', 'amount', 'stage', 'savedSupplierId', 'share'],
    payment: ['kind', 'expenseId', 'id', 'amount', 'date', 'note'], guest: ['kind', 'id', 'name', 'rsvp', 'notes', 'ceremonyRsvp', 'menu'],
    contact: ['kind', 'id', 'entityType', 'name', 'address', 'phone', 'email'], catalog: ['kind', 'entityType', 'catalogId', 'quote', 'selected'],
  };
  if (typeof c.kind !== 'string' || !Object.hasOwn(fields, c.kind) || Object.keys(c).sort().join(',') !== [...fields[c.kind]].sort().join(',')) return null;
  switch (c.kind) {
    case 'budget': if (!money(c.totalBudget) || typeof c.currency !== 'string' || !(storableCurrencies as readonly string[]).includes(c.currency)) return null; break;
    case 'expense': if (!uuid(c.id) || !text(c.category, 120, true) || !text(c.subcategory, 120, true) || !text(c.description, 200, true) || !text(c.supplier, 200) || !money(c.amount) || !['quote', 'committed'].includes(c.stage as string) || (c.savedSupplierId !== null && !uuid(c.savedSupplierId)) || !['common', 'family_a', 'family_b'].includes(c.share as string)) return null; break;
    case 'payment': if (!uuid(c.id) || !uuid(c.expenseId) || !money(c.amount) || !c.amount || typeof c.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(c.date) || c.date < '1900-01-01' || c.date > '2200-12-31' || !validDate(c.date) || !text(c.note, 500)) return null; break;
    case 'guest': if (!uuid(c.id) || !text(c.name, 200, true) || !['pending', 'yes', 'no'].includes(c.rsvp as string) || !text(c.notes, 1000) || !['pending', 'yes', 'no'].includes(c.ceremonyRsvp as string) || !['pending', 'adult', 'child', 'none'].includes(c.menu as string)) return null; break;
    case 'contact': if (!uuid(c.id) || !['supplier', 'location'].includes(c.entityType as string) || !text(c.name, 200, true) || !text(c.address, 300) || !text(c.phone, 100) || !text(c.email, 200)) return null; break;
    case 'catalog': if (!uuid(c.catalogId) || !['supplier', 'location'].includes(c.entityType as string) || (c.quote !== null && !money(c.quote)) || typeof c.selected !== 'boolean') return null; break;
  }
  return b as unknown as NonNullable<ReturnType<typeof parseWorkspaceRequest>>;
}
export function workspaceTotals(data: Workspace) {
  const cents = (n: number) => Math.round(n * 100);
  const committed = data.expenses.filter(e => e.status !== 'quote' && e.status !== 'rejected').reduce((n, e) => n + cents(e.amount), 0);
  const paid = data.expenses.reduce((n, e) => n + cents(e.paid), 0);
  return { committed: committed / 100, paid: paid / 100, balance: (committed - paid) / 100, available: (cents(data.totalBudget) - committed) / 100, confirmed: data.guests.filter(g => g.rsvp === 'yes').length };
}

/** Ceremony attendance and meals: meals count only guests who confirmed the party or meal. */
export function guestCounts(guests: Guest[]) {
  const party = guests.filter(g => g.rsvp === 'yes');
  return { ceremony: guests.filter(g => g.ceremonyRsvp === 'yes').length, party: party.length,
    adult: party.filter(g => g.menu === 'adult').length, child: party.filter(g => g.menu === 'child').length,
    noMeal: party.filter(g => g.menu === 'none').length, menuPending: party.filter(g => g.menu === 'pending').length };
}
/** Committed expenses per family: shared costs are split in half, rounded to the cent with the odd cent on the first family. */
export function familyShares(expenses: Expense[]) {
  let a = 0, b = 0;
  for (const e of expenses) {
    if (e.status === 'quote' || e.status === 'rejected') continue;
    const cents = Math.round(e.amount * 100);
    if (e.share === 'family_a') a += cents; else if (e.share === 'family_b') b += cents; else { const half = Math.floor(cents / 2); a += cents - half; b += half; }
  }
  return { familyA: a / 100, familyB: b / 100 };
}

/** Events whose cost is usually split among participants: pre-wedding parties and the retirement collective gift. */
export function sharedCost(type: CelebrationType): boolean {
  return type === 'bachelor-party' || type === 'bachelorette-party' || type === 'retirement';
}
/** Committed cost per confirmed participant, rounded up to the cent so the quotas cover the total. */
export function perPersonShare(committed: number, confirmed: number): number {
  if (!(confirmed > 0)) return 0;
  return Math.ceil(Math.round(committed * 100) / confirmed) / 100;
}
