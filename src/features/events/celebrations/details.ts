/**
 * Event-specific details saved inside the celebration plan (optional "details" key, additive:
 * plans saved before have none). Each key belongs to one event type:
 * - graduation: proclamation with its own date, time and place (the party keeps the plan date);
 * - confirmation: sponsor (godfather or godmother);
 * - communion: who advanced supplier payments and the reimbursements between the two families;
 * - corporate: organizing team with roles and the budget approval;
 * - charity-gala: sponsorships, pledges and amounts received, kept apart from expenses;
 * - baby-shower: games to prepare and a private gift list;
 * - retirement: group gift with its cost and each contributor's share;
 * - club-night: link to the bookings page on the venue's own website (no payments in the app);
 * - organised events (concert, fair, re-enactment, municipal event, food festival): income, the days
 *   of a multi-day event with opening hours, and volunteers with the days of their shifts;
 * - gifts and group gift (any celebration): a private gift list and a collection (colletta) with
 *   each contributor's share (no payments in the app). Shown on every private party (not on
 *   public or company events), started on the baby shower and the retirement.
 * - split (any celebration): shared expenses between friends, who paid and who owes whom
 *   (split.ts; no payments in the app). Shown on trips and pre-wedding parties, and wherever the
 *   plan is organised by someone other than the celebrant (role "organizer").
 * None of these fields enters invitations except the graduation proclamation.
 * The database validator (private.valid_celebration_party_plan) applies the same rules.
 */
import type { CelebrationPlan, CelebrationType } from './model';
import type { Expense } from './workspace';
import { validSplit, type Split } from './split';
import { organizedEventTypes } from './organizedEventsCopy';

export type Family = 'family_a' | 'family_b';
export type Proclamation = { date: string | null; time: string; place: string };
export type Sponsor = { name: string; role: 'godfather' | 'godmother' };
export type Reimbursement = { id: string; from: Family; amount: number; date: string; note: string };
export type TeamMember = { id: string; name: string; role: 'lead' | 'organizer' | 'approver' | 'contributor' };
export type Approval = { status: 'draft' | 'pending' | 'approved' | 'rejected'; by: string; date: string | null; note: string };
export type Fund = { id: string; kind: 'sponsorship' | 'pledge' | 'received'; source: string; amount: number; date: string | null; note: string };
export type Game = { id: string; name: string; note: string };
export type Gift = { id: string; item: string; giver: string; status: 'wanted' | 'promised' | 'received' };
export type GroupGift = { description: string; target: number | null };
export type Contribution = { id: string; name: string; amount: number; paid: boolean };
/** Bookings stay on the venue's site: only an http(s) link and a short note are stored. */
export type Booking = { url: string; note: string };
/** Organised events: expected money in (tickets, tables, stands, sponsors, grants, takings); no payment goes through the app. */
export const incomeKinds = ['tickets', 'tables', 'stands', 'sponsor', 'grant', 'bar', 'other'] as const;
export type Income = { id: string; kind: typeof incomeKinds[number]; source: string; amount: number; received: boolean; date: string | null; note: string };
/** Multi-day organised events: one entry per day, unique dates, optional opening and closing time. */
export type EventDay = { id: string; date: string; open: string; close: string; note: string };
export const volunteerTasks = ['entrance', 'cash', 'bar', 'kitchen', 'stand', 'parking', 'security', 'cleaning', 'setup', 'info', 'other'] as const;
/** Volunteers and their shifts (days of the event they cover). Contacts stay private to the organisers. */
export type Volunteer = { id: string; name: string; contact: string; task: typeof volunteerTasks[number]; days: string[]; confirmed: boolean };
export const DAYS_LIMIT = 31;
export const validBookingUrl = (x: unknown): x is string => typeof x === 'string' && (x === '' || (x.length <= 500 && !/[\u0000-\u001F\u007F]/.test(x) && /^https?:\/\/[^\s/?#]+\.[^\s]+$/i.test(x)));
export type CelebrationDetails = {
  proclamation?: Proclamation; sponsor?: Sponsor;
  advancedBy?: Family; reimbursements?: Reimbursement[];
  team?: TeamMember[]; approval?: Approval;
  funds?: Fund[];
  games?: Game[]; gifts?: Gift[];
  groupGift?: GroupGift; contributions?: Contribution[];
  booking?: Booking;
  split?: Split;
  income?: Income[];
  days?: EventDay[]; volunteers?: Volunteer[];
};
export const detailKeys: Partial<Record<CelebrationType, readonly (keyof CelebrationDetails)[]>> = {
  graduation: ['proclamation'], confirmation: ['sponsor'], baptism: ['sponsor'], communion: ['advancedBy', 'reimbursements'],
  corporate: ['team', 'approval'], 'charity-gala': ['funds'],
  'baby-shower': ['games', 'gifts'], retirement: ['groupGift', 'contributions'],
  'club-night': ['booking', 'income'], concert: ['income', 'days', 'volunteers'], fair: ['income', 'days', 'volunteers'],
  'historical-reenactment': ['income', 'days', 'volunteers'], 'municipal-event': ['income', 'days', 'volunteers'], 'food-festival': ['income', 'days', 'volunteers'],
};
/** Shared expenses are allowed on every celebration; these types always show them. */
export const splitAlwaysTypes: readonly CelebrationType[] = ['friends-trip', 'bachelor-party', 'bachelorette-party'];
export function showsSplit(plan: Pick<CelebrationPlan, 'eventType' | 'role' | 'details'>): boolean {
  return splitAlwaysTypes.includes(plan.eventType) || plan.role === 'organizer' || !!plan.details?.split;
}
/** Gift list and collection: allowed on every celebration, shown on private parties. */
export const giftKeys = ['gifts', 'groupGift', 'contributions'] as const;
const noGiftTypes: readonly CelebrationType[] = [...organizedEventTypes, 'corporate', 'charity-gala'];
export function showsGifts(plan: Pick<CelebrationPlan, 'eventType' | 'details'>): boolean {
  const d = plan.details;
  return !noGiftTypes.includes(plan.eventType) || !!(d?.gifts?.length || d?.contributions?.length || d?.groupGift);
}
export const LIST_LIMIT = 100;

const plain = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === 'object' && !Array.isArray(x) && [Object.prototype, null].includes(Object.getPrototypeOf(x));
const exact = (x: Record<string, unknown>, keys: string[]) => Object.keys(x).sort().join(',') === [...keys].sort().join(',');
const text = (x: unknown, max: number, required = false) => typeof x === 'string' && x.length <= max && !/[\u0000-\u001F\u007F]/.test(x) && (!required || !!x.trim());
const id = (x: unknown) => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(x);
const money = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= 99_999_999.99 && Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;
export const validDay = (x: unknown): x is string => {
  if (typeof x !== 'string' || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(x)) return false;
  const d = new Date(`${x}T12:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === x;
};
const time = (x: unknown) => typeof x === 'string' && (x === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(x));
const family = (x: unknown): x is Family => x === 'family_a' || x === 'family_b';
function list(x: unknown, keys: string[], item: (v: Record<string, unknown>) => boolean) {
  if (!Array.isArray(x) || x.length > LIST_LIMIT) return false;
  const ids = new Set<string>();
  for (const v of x) {
    if (!plain(v) || !exact(v, keys) || !id(v.id) || ids.has(v.id as string) || !item(v)) return false;
    ids.add(v.id as string);
  }
  return true;
}

/** Validates details for an event type; returns a deep copy or null. */
export function parseDetails(type: CelebrationType, value: unknown): CelebrationDetails | null {
  if (!plain(value)) return null;
  const allowed: readonly string[] = [...(detailKeys[type] ?? []), 'split', ...giftKeys];
  if (Object.keys(value).some(k => !allowed.includes(k))) return null;
  const v = value as Record<string, unknown>;
  if ('proclamation' in v) { const p = v.proclamation; if (!plain(p) || !exact(p, ['date', 'time', 'place']) || (p.date !== null && !validDay(p.date)) || !time(p.time) || !text(p.place, 200)) return null; }
  if ('sponsor' in v) { const s = v.sponsor; if (!plain(s) || !exact(s, ['name', 'role']) || !text(s.name, 120) || !['godfather', 'godmother'].includes(s.role as string)) return null; }
  if ('advancedBy' in v && !family(v.advancedBy)) return null;
  if ('reimbursements' in v && !list(v.reimbursements, ['id', 'from', 'amount', 'date', 'note'], r => family(r.from) && money(r.amount) && validDay(r.date) && text(r.note, 300))) return null;
  if ('team' in v && !list(v.team, ['id', 'name', 'role'], m => text(m.name, 120, true) && ['lead', 'organizer', 'approver', 'contributor'].includes(m.role as string))) return null;
  if ('approval' in v) { const a = v.approval; if (!plain(a) || !exact(a, ['status', 'by', 'date', 'note']) || !['draft', 'pending', 'approved', 'rejected'].includes(a.status as string) || !text(a.by, 120) || (a.date !== null && !validDay(a.date)) || !text(a.note, 300)) return null; }
  if ('funds' in v && !list(v.funds, ['id', 'kind', 'source', 'amount', 'date', 'note'], f => ['sponsorship', 'pledge', 'received'].includes(f.kind as string) && text(f.source, 200, true) && money(f.amount) && (f.date === null || validDay(f.date)) && text(f.note, 300))) return null;
  if ('games' in v && !list(v.games, ['id', 'name', 'note'], g => text(g.name, 120, true) && text(g.note, 300))) return null;
  if ('gifts' in v && !list(v.gifts, ['id', 'item', 'giver', 'status'], g => text(g.item, 200, true) && text(g.giver, 120) && ['wanted', 'promised', 'received'].includes(g.status as string))) return null;
  if ('groupGift' in v) { const g = v.groupGift; if (!plain(g) || !exact(g, ['description', 'target']) || !text(g.description, 200) || (g.target !== null && !money(g.target))) return null; }
  if ('contributions' in v && !list(v.contributions, ['id', 'name', 'amount', 'paid'], c => text(c.name, 120, true) && money(c.amount) && typeof c.paid === 'boolean')) return null;
  if ('booking' in v) { const b = v.booking; if (!plain(b) || !exact(b, ['url', 'note']) || !validBookingUrl(b.url) || !text(b.note, 300)) return null; }
  if ('income' in v && !list(v.income, ['id', 'kind', 'source', 'amount', 'received', 'date', 'note'], x => (incomeKinds as readonly string[]).includes(x.kind as string) && text(x.source, 200, true) && money(x.amount) && typeof x.received === 'boolean' && (x.date === null || validDay(x.date)) && text(x.note, 300))) return null;
  if ('split' in v && !validSplit(v.split)) return null;
  const dayIds: string[] = [];
  if ('days' in v) {
    const dates = new Set<string>();
    if (!Array.isArray(v.days) || v.days.length > DAYS_LIMIT) return null;
    for (const x of v.days) {
      if (!plain(x) || !exact(x, ['id', 'date', 'open', 'close', 'note']) || !id(x.id) || dayIds.includes(x.id as string) || !validDay(x.date) || dates.has(x.date) || !time(x.open) || !time(x.close) || !text(x.note, 200)) return null;
      dayIds.push(x.id as string); dates.add(x.date);
    }
  }
  if ('volunteers' in v && !list(v.volunteers, ['id', 'name', 'contact', 'task', 'days', 'confirmed'], x => text(x.name, 120, true) && text(x.contact, 120)
    && (volunteerTasks as readonly string[]).includes(x.task as string) && typeof x.confirmed === 'boolean'
    && Array.isArray(x.days) && x.days.every(d => typeof d === 'string' && dayIds.includes(d)) && new Set(x.days).size === x.days.length)) return null;
  return JSON.parse(JSON.stringify(v)) as CelebrationDetails;
}

const cents = (n: number) => Math.round(n * 100);
/**
 * Communion: each family's share of what suppliers were already paid (shared costs split in
 * half, the odd cent on family A), and what the family that did not advance still owes after
 * the reimbursements recorded so far. Negative "owed" means it reimbursed too much.
 */
export function familyBalance(expenses: readonly Pick<Expense, 'paid' | 'share' | 'status'>[], details: CelebrationDetails) {
  let a = 0, b = 0;
  for (const e of expenses) {
    const paid = cents(e.paid);
    if (e.share === 'family_a') a += paid; else if (e.share === 'family_b') b += paid; else { const half = Math.floor(paid / 2); a += paid - half; b += half; }
  }
  const advancedBy: Family = details.advancedBy ?? 'family_a', debtor: Family = advancedBy === 'family_a' ? 'family_b' : 'family_a';
  const reimbursed = (details.reimbursements ?? []).reduce((n, r) => n + (r.from === debtor ? cents(r.amount) : -cents(r.amount)), 0);
  const due = debtor === 'family_b' ? b : a;
  return { paidShareA: a / 100, paidShareB: b / 100, advancedBy, debtor, reimbursed: reimbursed / 100, owed: (due - reimbursed) / 100 };
}
/** Gala: sponsorships and received amounts are money in; pledges are promised and not yet received. */
export function fundTotals(funds: readonly Fund[], paidExpenses: number) {
  const sum = (kind: Fund['kind']) => funds.filter(f => f.kind === kind).reduce((n, f) => n + cents(f.amount), 0);
  const sponsorship = sum('sponsorship'), pledge = sum('pledge'), received = sum('received');
  return { sponsorship: sponsorship / 100, pledge: pledge / 100, received: received / 100, net: (sponsorship + received - cents(paidExpenses)) / 100 };
}
/** Corporate: the approval no longer covers the budget once committed costs exceed it. */
export function approvalCovers(approval: Approval | undefined, totalBudget: number, committed: number) {
  return approval?.status === 'approved' && cents(committed) <= cents(totalBudget);
}

/** Retirement group gift: shares paid, shares only promised, and what is still missing for the gift cost. */
export function groupGiftTotals(gift: GroupGift | undefined, contributions: readonly Contribution[]) {
  const paid = contributions.filter(c => c.paid).reduce((n, c) => n + cents(c.amount), 0);
  const promised = contributions.filter(c => !c.paid).reduce((n, c) => n + cents(c.amount), 0);
  const missing = gift?.target ? Math.max(0, cents(gift.target) - paid - promised) : null;
  return { paid: paid / 100, promised: promised / 100, missing: missing === null ? null : missing / 100 };
}

/** Organised events: expected and collected income against committed costs, and what is missing to break even. */
export function incomeTotals(income: readonly Income[], committed: number) {
  const expected = income.reduce((n, x) => n + cents(x.amount), 0), collected = income.filter(x => x.received).reduce((n, x) => n + cents(x.amount), 0);
  const result = expected - cents(committed);
  return { expected: expected / 100, collected: collected / 100, committed: cents(committed) / 100, result: result / 100, missing: Math.max(0, -result) / 100 };
}

/** Days sorted by date; ids of removed days are dropped from every volunteer's shifts. */
export function withDays(details: CelebrationDetails, days: EventDay[]): CelebrationDetails {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date)), ids = new Set(sorted.map(d => d.id));
  return { ...details, days: sorted, ...(details.volunteers ? { volunteers: details.volunteers.map(x => ({ ...x, days: x.days.filter(d => ids.has(d)) })) } : {}) };
}
/** Volunteers per day: confirmed and still to confirm, so empty shifts stand out. Without days, one row for the whole event. */
export function volunteerCoverage(days: readonly EventDay[], volunteers: readonly Volunteer[]) {
  const rows = days.length ? days.map(d => ({ id: d.id, date: d.date as string | null, list: volunteers.filter(x => x.days.includes(d.id)) })) : [{ id: 'event', date: null, list: [...volunteers] }];
  return rows.map(r => ({ id: r.id, date: r.date, confirmed: r.list.filter(x => x.confirmed).length, pending: r.list.filter(x => !x.confirmed).length }));
}
