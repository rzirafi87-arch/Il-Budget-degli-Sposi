import { parseWorkspaceRequest, workspaceTotals, type Workspace } from './workspace';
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
  expect(parseWorkspaceRequest(request({ kind: 'guest', id, name: 'Guest', rsvp: 'yes', notes: '', eventId: id }))).toBeNull();
  expect(parseWorkspaceRequest(request({ kind: 'guest', id: 'foreign', name: 'Guest', rsvp: 'yes', notes: '' }))).toBeNull();
});
it('does not count a quote as a commitment or count an installment twice', () => {
  const data = { totalBudget: 1000, expenses: [{ amount: 300, paid: 100, status: 'pending', installments: [{ amount: 100 }] }, { amount: 900, paid: 0, status: 'quote' }], guests: [{ rsvp: 'yes' }, { rsvp: 'no' }] } as Workspace;
  expect(workspaceTotals(data)).toEqual({ committed: 300, paid: 100, balance: 200, available: 700, confirmed: 1 });
});
