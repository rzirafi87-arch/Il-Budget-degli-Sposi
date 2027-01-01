import { familyShares, guestCounts, parseWorkspaceRequest, perPersonShare, sharedCost, workspaceTotals, type Expense, type Guest, type Workspace } from './workspace';
import { workspaceCopies } from './workspaceCopy';
const id = '99160000-0000-4000-8000-000000000001';
const request = (command: unknown) => ({ eventId: id, requestId: id, revision: 1, command });
it.each(Object.entries(workspaceCopies))('has complete, nonempty workspace copy for %s', (_, copy) => {
  expect(Object.keys(copy)).toEqual(Object.keys(workspaceCopies.it));
  expect(Object.values(copy).every(x => typeof x === 'string' && x.length > 0)).toBe(true);
});
it.each(['2030-99-99', '2030-02-30', 'not-a-date', '1899-12-31'])('rejects invalid payment date %s without throwing', date => {
  expect(parseWorkspaceRequest(request({ kind: 'payment', id, expenseId: id, amount: 1, date, note: '' }))).toBeNull();
});
it.each([NaN, Infinity, -1, 0.001, 100000000])('rejects invalid money %s', amount => {
  expect(parseWorkspaceRequest(request({ kind: 'budget', totalBudget: amount, currency: 'EUR' }))).toBeNull();
});
it('rejects actor injection, unknown keys and malformed references', () => {
  expect(parseWorkspaceRequest({ ...request({ kind: 'budget', totalBudget: 10, currency: 'EUR' }), actorId: id })).toBeNull();
  expect(parseWorkspaceRequest(request({ kind: 'guest', id, name: 'Guest', rsvp: 'yes', notes: '', ceremonyRsvp: 'yes', menu: 'adult', eventId: id }))).toBeNull();
  expect(parseWorkspaceRequest(request({ kind: 'guest', id: 'foreign', name: 'Guest', rsvp: 'yes', notes: '', ceremonyRsvp: 'yes', menu: 'adult' }))).toBeNull();
});
it('does not count a quote as a commitment or count an installment twice', () => {
  const data = { totalBudget: 1000, expenses: [{ amount: 300, paid: 100, status: 'pending', installments: [{ amount: 100 }] }, { amount: 900, paid: 0, status: 'quote' }], guests: [{ rsvp: 'yes' }, { rsvp: 'no' }] } as Workspace;
  expect(workspaceTotals(data)).toEqual({ committed: 300, paid: 100, balance: 200, available: 700, confirmed: 1 });
});

it('requires the ceremony reply, meal and family share with known values', () => {
  const guest = { kind: 'guest', id, name: 'Guest', rsvp: 'yes', notes: '', ceremonyRsvp: 'no', menu: 'child' };
  expect(parseWorkspaceRequest(request(guest))).not.toBeNull();
  expect(parseWorkspaceRequest(request({ ...guest, menu: 'vegan' }))).toBeNull();
  expect(parseWorkspaceRequest(request({ ...guest, ceremonyRsvp: 'maybe' }))).toBeNull();
  const legacy: Record<string, unknown> = { ...guest }; delete legacy.ceremonyRsvp; delete legacy.menu; expect(parseWorkspaceRequest(request(legacy))).toBeNull();
  const expense = { kind: 'expense', id, category: 'venue', subcategory: 'Sala', description: 'Sala', supplier: '', amount: 10, stage: 'committed', savedSupplierId: null, share: 'family_b' };
  expect(parseWorkspaceRequest(request(expense))).not.toBeNull();
  expect(parseWorkspaceRequest(request({ ...expense, share: 'bride' }))).toBeNull();
});
it('counts ceremony replies and meals only for guests coming to the party', () => {
  const guests = [
    { rsvp: 'yes', ceremonyRsvp: 'yes', menu: 'adult' }, { rsvp: 'yes', ceremonyRsvp: 'no', menu: 'child' }, { rsvp: 'yes', ceremonyRsvp: 'yes', menu: 'pending' },
    { rsvp: 'no', ceremonyRsvp: 'yes', menu: 'adult' }, { rsvp: 'yes', ceremonyRsvp: 'pending', menu: 'none' },
  ] as Guest[];
  expect(guestCounts(guests)).toEqual({ ceremony: 3, party: 4, adult: 1, child: 1, noMeal: 1, menuPending: 1 });
});
it('splits shared committed costs in half between the two families, cent exact', () => {
  const expenses = [{ amount: 100.01, status: 'pending', share: 'common' }, { amount: 50, status: 'approved', share: 'family_a' }, { amount: 30, status: 'pending', share: 'family_b' }, { amount: 999, status: 'quote', share: 'family_a' }] as Expense[];
  expect(familyShares(expenses)).toEqual({ familyA: 100.01, familyB: 80 });
});

describe('per-person share', () => {
  it('splits the committed cost among confirmed participants, rounding up to the cent', () => {
    expect(perPersonShare(100, 3)).toBe(33.34);
    expect(perPersonShare(120, 4)).toBe(30);
    expect(perPersonShare(100, 0)).toBe(0);
  });
  it('applies to pre-wedding parties and retirement only', () => {
    expect(sharedCost('bachelor-party')).toBe(true);
    expect(sharedCost('retirement')).toBe(true);
    expect(sharedCost('communion')).toBe(false);
  });
});
it('accepts the currency of every country the app offers, including AED and BRL', () => {
  for (const currency of ['EUR', 'GBP', 'USD', 'MXN', 'JPY', 'INR', 'AED', 'BRL']) expect(parseWorkspaceRequest(request({ kind: 'budget', totalBudget: 10, currency }))).not.toBeNull();
  expect(parseWorkspaceRequest(request({ kind: 'budget', totalBudget: 10, currency: 'XYZ' }))).toBeNull();
});
