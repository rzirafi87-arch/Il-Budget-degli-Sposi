import {
  emptyShuttlePlan, guestTrips, parseShuttlePlan, runSummary, runText, shuttleTotals, storedShuttlePlan, suggestedRuns, withoutMissingGuests,
  type ShuttlePlan,
} from './shuttles';

const g1 = '11111111-1111-4111-8111-111111111111';
const g2 = '22222222-2222-4222-8222-222222222222';
const g3 = '33333333-3333-4333-8333-333333333333';

const plan = (): ShuttlePlan => ({
  version: 1,
  runs: [
    { id: 'run-a', label: 'Andata', leg: 'outbound', vehicle: 'minibus', seats: 2, company: 'Bus Srl', contact: '', cost: 300, expenseId: null,
      stops: [{ id: 's2', place: 'Chiesa', time: '10:30', note: '' }, { id: 's1', place: 'Piazza', time: '10:00', note: 'davanti al bar' }] },
    { id: 'run-r', label: 'Ritorno', leg: 'return', vehicle: 'minibus', seats: 19, company: '', contact: '', cost: 250, expenseId: '44444444-4444-4444-8444-444444444444',
      stops: [{ id: 'r1', place: 'Villa', time: '23:30', note: '' }, { id: 'r2', place: 'Piazza', time: '', note: '' }] },
  ],
  riders: [
    { guestId: g1, runId: 'run-a', stopId: 's1' },
    { guestId: g2, runId: 'run-a', stopId: 's1' },
    { guestId: g3, runId: 'run-a', stopId: null },
    { guestId: g1, runId: 'run-r', stopId: 'r2' },
  ],
});

describe('parseShuttlePlan', () => {
  it('accepts a valid plan and trims texts', () => {
    const p = plan();
    p.runs[0].label = '  Andata  ';
    expect(parseShuttlePlan(p).runs[0].label).toBe('Andata');
  });
  it.each([
    ['unknown leg', (p: ShuttlePlan) => { (p.runs[0] as { leg: string }).leg = 'fly'; }],
    ['seats out of range', (p: ShuttlePlan) => { p.runs[0].seats = 0; }],
    ['bad time', (p: ShuttlePlan) => { p.runs[0].stops[0].time = '25:00'; }],
    ['duplicate run id', (p: ShuttlePlan) => { p.runs[1].id = 'run-a'; }],
    ['rider on unknown run', (p: ShuttlePlan) => { p.riders[0].runId = 'nope'; }],
    ['rider on stop of another run', (p: ShuttlePlan) => { p.riders[0].stopId = 'r1'; }],
    ['rider twice on a run', (p: ShuttlePlan) => { p.riders.push({ guestId: g1, runId: 'run-a', stopId: null }); }],
    ['guest id not a uuid', (p: ShuttlePlan) => { p.riders[0].guestId = 'x'; }],
    ['control characters', (p: ShuttlePlan) => { p.runs[0].company = 'a\u0000b'; }],
    ['negative cost', (p: ShuttlePlan) => { p.runs[0].cost = -1; }],
  ])('refuses %s', (_, change) => {
    const p = plan();
    change(p);
    expect(() => parseShuttlePlan(p)).toThrow('INVALID_SHUTTLE_PLAN');
  });
  it('reads an unreadable stored plan as empty and a missing one as null', () => {
    expect(storedShuttlePlan({})).toBeNull();
    expect(storedShuttlePlan({ runs: 'x' })).toEqual(emptyShuttlePlan());
  });
});

describe('summaries', () => {
  it('counts seats, stops and over capacity', () => {
    const p = plan();
    expect(runSummary(p, p.runs[0])).toEqual({ runId: 'run-a', riders: 3, free: 0, over: 1, byStop: { s1: 2 }, noStop: 1 });
  });
  it('finds guests with a ride there but not back', () => {
    const trips = guestTrips(plan());
    expect(trips.get(g1)).toMatchObject({ outbound: true, return: true });
    expect(trips.get(g2)).toMatchObject({ outbound: true, return: false });
    const t = shuttleTotals(plan());
    expect(t).toMatchObject({ runs: 2, seats: 21, guests: 3, cost: 550, inBudget: 250, missingReturn: 2, missingOutbound: 0, overbooked: 1 });
  });
  it('drops riders whose guest was deleted', () => {
    expect(withoutMissingGuests(plan(), [g1]).riders.map((r) => r.guestId)).toEqual([g1, g1]);
  });
});

describe('suggestions and texts', () => {
  const labels = { outbound: 'A', between: 'B', return: 'R' };
  it('adds the transfer run only when ceremony and reception differ', () => {
    expect(suggestedRuns({ ceremony: 'Chiesa', reception: 'Villa', labels, meeting: 'Piazza' }).map((r) => r.leg)).toEqual(['outbound', 'between', 'return']);
    expect(suggestedRuns({ ceremony: 'Villa', reception: 'villa', labels, meeting: 'Piazza' }).map((r) => r.leg)).toEqual(['outbound', 'return']);
    expect(() => parseShuttlePlan({ version: 1, runs: suggestedRuns({ ceremony: 'C', reception: 'V', labels, meeting: 'P' }), riders: [] })).not.toThrow();
  });
  it('writes the driver list in time order with names by stop', () => {
    const p = plan();
    const names = new Map([[g1, 'Anna'], [g2, 'Bruno'], [g3, 'Carla']]);
    const text = runText(p, p.runs[0], names, { withNames: true, noTime: '--:--', noStop: 'Da decidere', seatsLine: '3 su 2' });
    expect(text).toBe('Andata\n10:00 · Piazza (davanti al bar)\n   Anna, Bruno\n10:30 · Chiesa\nDa decidere: Carla\n3 su 2');
    expect(runText(p, p.runs[0], names, { withNames: false, noTime: '--:--', noStop: '', seatsLine: '' })).toBe('Andata\n10:00 · Piazza (davanti al bar)\n10:30 · Chiesa');
  });
});
