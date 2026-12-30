import { honeymoonCopy } from './copy';
import {
  budgetSubcategory, costKinds, defaultDeparture, destinations, docKeys, documentChecklist, emptyHoneymoonPlan,
  parseHoneymoonPlan, planTotals, storedHoneymoonPlan, suggestDestinations,
} from './model';
import { WEDDING_BUDGET_CATEGORIES } from '@/constants/budgetCategories';

const plan = () => ({ ...emptyHoneymoonPlan(), budget: 6000, departure: '2027-06-13', days: 12 });

it('accepts a full plan and drops unknown keys', () => {
  const parsed = parseHoneymoonPlan({
    ...plan(), hacker: true, destinationIds: ['greece', 'greece'],
    stops: [{ id: 'stop-1', place: ' Santorini ', nights: 5, note: '' }],
    costs: [{ id: 'cost-1', kind: 'flight', label: 'Voli', amount: 350.456, status: 'booked', stopId: 'stop-1', expenseId: null }],
    docsDone: ['idCard'], customDocs: [{ id: 'doc-1', label: 'Rinnovare carta', due: '2027-05-01', done: false }],
  });
  expect(parsed).not.toHaveProperty('hacker');
  expect(parsed.destinationIds).toEqual(['greece']);
  expect(parsed.stops[0].place).toBe('Santorini');
  expect(parsed.costs[0].amount).toBe(350.46);
});

it.each([
  [{ days: 0 }], [{ days: 91 }], [{ budget: -1 }], [{ departure: '2027-02-30' }], [{ style: 'luxury' }],
  [{ destinationIds: ['mars'] }],
  [{ stops: [{ id: 'a', place: '', nights: 1, note: '' }] }],
  [{ stops: [{ id: 'a', place: 'x', nights: 1, note: '' }, { id: 'a', place: 'y', nights: 1, note: '' }] }],
  [{ costs: [{ id: 'c', kind: 'flight', label: '', amount: 1, status: 'paid', stopId: 'missing', expenseId: null }] }],
  [{ costs: [{ id: 'c', kind: 'flight', label: '', amount: 1, status: 'paid', stopId: null, expenseId: 'not-a-uuid' }] }],
  [{ costs: [{ id: 'c', kind: 'casino', label: '', amount: 1, status: 'paid', stopId: null, expenseId: null }] }],
  [{ docsDone: ['tattoo'] }],
])('rejects invalid input %#', (patch) => {
  expect(() => parseHoneymoonPlan({ ...plan(), ...patch })).toThrow();
});

it('never breaks the page on a damaged stored plan', () => {
  expect(storedHoneymoonPlan({ days: 'many' })).toEqual(emptyHoneymoonPlan());
  expect(storedHoneymoonPlan(null)).toEqual(emptyHoneymoonPlan());
});

it('suggests destinations in season and within budget first', () => {
  const ideas = suggestDestinations(plan());
  expect(ideas).toHaveLength(6);
  expect(ideas[0].inSeason).toBe(true);
  expect(ideas[0].withinBudget).toBe(true);
  const winter = suggestDestinations({ ...plan(), departure: '2027-01-10', budget: 15000, style: 'relax' });
  expect(winter.map((s) => s.destination.id)).toContain('maldives');
  expect(winter.find((s) => s.destination.id === 'iceland')).toBeUndefined();
});

it('lists documents for the destinations with deadlines before departure', () => {
  const europe = documentChecklist({ ...plan(), destinationIds: ['greece'] }, '2027-01-01');
  expect(europe.map((d) => d.key)).toEqual(expect.arrayContaining(['idCard', 'ehic', 'tickets']));
  expect(europe.map((d) => d.key)).not.toContain('passport');
  const usa = documentChecklist({ ...plan(), destinationIds: ['usa'], docsDone: ['esta'] }, '2027-05-01');
  const passport = usa.find((d) => d.key === 'passport');
  expect(passport).toMatchObject({ due: '2027-03-15', overdue: true });
  expect(usa.find((d) => d.key === 'esta')).toMatchObject({ done: true, overdue: false });
  expect(usa.map((d) => d.key)).toContain('register');
  expect(usa.map((d) => d.due)).toEqual([...usa.map((d) => d.due)].sort());
  expect(documentChecklist({ ...emptyHoneymoonPlan() }, '2027-01-01').every((d) => d.due === null)).toBe(true);
});

it('adds up the plan and what is left', () => {
  const totals = planTotals({ ...plan(), costs: [
    { id: 'a', kind: 'flight', label: '', amount: 1000, status: 'paid', stopId: null, expenseId: null },
    { id: 'b', kind: 'stay', label: '', amount: 2000, status: 'booked', stopId: null, expenseId: null },
    { id: 'c', kind: 'activity', label: '', amount: 500, status: 'estimate', stopId: null, expenseId: null },
  ] });
  expect(totals).toMatchObject({ planned: 3500, booked: 3000, paid: 1000, remaining: 2500 });
});

it('maps every cost to a real subcategory of the wedding budget', () => {
  for (const kind of costKinds) expect(WEDDING_BUDGET_CATEGORIES['Viaggio di nozze']).toContain(budgetSubcategory(kind));
});

it('suggests leaving the day after the wedding', () => {
  expect(defaultDeparture('2027-06-12')).toBe('2027-06-13');
  expect(defaultDeparture('2027-06-30T10:00:00Z')).toBe('2027-07-01');
  expect(defaultDeparture(null)).toBeNull();
});

it('has every text in the five languages', () => {
  for (const copy of Object.values(honeymoonCopy)) {
    for (const key of docKeys) expect(copy.docItems[key]).toBeTruthy();
    for (const key of costKinds) expect(copy.kinds[key]).toBeTruthy();
    expect(copy.months).toHaveLength(12);
  }
  for (const d of destinations) for (const name of Object.values(d.names)) expect(name).toBeTruthy();
});

it('favours the destinations Italian couples pick most for the departure month', () => {
  const april = suggestDestinations({ ...plan(), departure: '2027-04-20', budget: 9000, days: 14, style: 'balanced' });
  expect(april.slice(0, 3).map((s) => s.destination.id)).toEqual(expect.arrayContaining(['usa', 'usa-caribbean']));
  expect(april.find((s) => s.destination.id === 'usa')).toMatchObject({ popular: true, topForMonth: true });
  const october = suggestDestinations({ ...plan(), departure: '2027-10-10', budget: 9000, days: 14, style: 'balanced' });
  expect(october.map((s) => s.destination.id)).toContain('japan');
  for (const d of destinations) for (const m of d.topMonths ?? []) expect(m >= 1 && m <= 12).toBe(true);
});
