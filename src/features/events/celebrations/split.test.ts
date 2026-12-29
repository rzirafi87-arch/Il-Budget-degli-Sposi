import { emptyCelebrationPlan, parseCelebrationPlan, type CelebrationPlan } from './model';
import { showsSplit } from './details';
import { addPerson, personInUse, settleUp, splitBalances, splitTotal, validSplit, type Split } from './split';

const group: Split = {
  people: [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Bruno' }, { id: 'c', name: 'Carla' }],
  expenses: [
    { id: 'e1', description: 'Casa', amount: 300, paidBy: 'a', among: [], date: '2027-07-01' },
    { id: 'e2', description: 'Cena', amount: 45.5, paidBy: 'b', among: ['b', 'c'], date: null },
  ],
  transfers: [],
};
const plan = (type: CelebrationPlan['eventType'], split: unknown) => ({ ...emptyCelebrationPlan(type), details: { split } });

describe('shared expenses between friends', () => {
  it('splits equally among the sharers and works out who owes whom', () => {
    expect(splitTotal(group)).toBe(345.5);
    expect(splitBalances(group).map(b => [b.id, b.paid, b.share, b.balance])).toEqual([
      ['a', 300, 100, 200], ['b', 45.5, 122.75, -77.25], ['c', 0, 122.75, -122.75],
    ]);
    expect(settleUp(group)).toEqual([{ from: 'c', to: 'a', amount: 122.75 }, { from: 'b', to: 'a', amount: 77.25 }]);
  });
  it('gives leftover cents to the first sharers so the shares add up to the expense', () => {
    const s: Split = { ...group, expenses: [{ id: 'x', description: 'Taxi', amount: 10, paidBy: 'c', among: [], date: null }] };
    const b = splitBalances(s);
    expect(b.map(x => x.share)).toEqual([3.34, 3.33, 3.33]);
    expect(b.reduce((n, x) => n + Math.round(x.balance * 100), 0)).toBe(0);
  });
  it('counts repayments already made and ends even', () => {
    const settled = { ...group, transfers: settleUp(group).map((t, i) => ({ id: `t${i}`, ...t, date: null })) };
    expect(splitBalances(settled).every(b => b.balance === 0)).toBe(true);
    expect(settleUp(settled)).toEqual([]);
  });
  it('keeps past whole-group expenses on the people who were there when someone joins', () => {
    const next = addPerson(group, { id: 'd', name: 'Dario' });
    expect(next.expenses[0].among).toEqual(['a', 'b', 'c']);
    expect(next.expenses[1].among).toEqual(['b', 'c']);
    expect(splitBalances(next).find(b => b.id === 'd')!.balance).toBe(0);
    expect(personInUse(group, 'c')).toBe(true);
    expect(personInUse(next, 'd')).toBe(false);
  });
  it('accepts the split on every celebration, with the same rules as the database', () => {
    for (const type of ['friends-trip', 'bachelor-party', 'bachelorette-party', 'birthday', 'club-night', 'concert', 'graduation', 'retirement', 'fair'] as const) expect([type, parseCelebrationPlan(plan(type, group)).ok]).toEqual([type, true]);
    expect(parseCelebrationPlan({ ...plan('fifty', group), age: 50 }).ok).toBe(true);
    for (const bad of [
      { ...group, expenses: [{ ...group.expenses[0], paidBy: 'z' }] },
      { ...group, expenses: [{ ...group.expenses[0], among: ['a', 'a'] }] },
      { ...group, expenses: [{ ...group.expenses[0], among: ['z'] }] },
      { ...group, expenses: [{ ...group.expenses[0], amount: 0 }] },
      { ...group, expenses: [{ ...group.expenses[0], description: ' ' }] },
      { ...group, expenses: [{ ...group.expenses[0], iban: 'IT00' }] },
      { ...group, people: [...group.people, { id: 'a', name: 'Altra' }] },
      { ...group, transfers: [{ id: 't', from: 'a', to: 'a', amount: 5, date: null }] },
      { people: [], expenses: [] },
    ]) expect([JSON.stringify(bad), validSplit(bad), parseCelebrationPlan(plan('friends-trip', bad)).ok]).toEqual([JSON.stringify(bad), false, false]);
  });
  it('shows the split on trips and pre-wedding parties, and when friends organise for the celebrant', () => {
    const p = (eventType: CelebrationPlan['eventType'], role: CelebrationPlan['role'], details?: CelebrationPlan['details']) => ({ eventType, role, details });
    expect(showsSplit(p('friends-trip', 'celebrant'))).toBe(true);
    expect(showsSplit(p('bachelorette-party', 'celebrant'))).toBe(true);
    expect(showsSplit(p('birthday', 'celebrant'))).toBe(false);
    expect(showsSplit(p('birthday', 'organizer'))).toBe(true);
    expect(showsSplit(p('retirement', 'organizer'))).toBe(true);
    expect(showsSplit(p('graduation', 'celebrant', { split: group }))).toBe(true);
  });
});
