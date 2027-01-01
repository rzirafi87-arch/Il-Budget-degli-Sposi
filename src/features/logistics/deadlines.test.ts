import { buildSchedule, emptyDeadlinePlan, parseDeadlinePlan, scheduleCounts, scheduleIcs, statusOf, storedDeadlinePlan, type DeadlinePlan } from './deadlines';

const base = (over: Partial<DeadlinePlan> = {}): DeadlinePlan => ({ ...emptyDeadlinePlan(), ...over });

describe('parseDeadlinePlan', () => {
  it('accepts a valid plan and removes duplicates', () => {
    expect(parseDeadlinePlan({ version: 1, rite: 'civil', flags: ['drone', 'drone'], done: ['cBook'], custom: [{ id: 'own-1', label: ' Prova abito ', due: '2027-05-01', done: false }] }))
      .toEqual({ version: 1, rite: 'civil', flags: ['drone'], done: ['cBook'], custom: [{ id: 'own-1', label: 'Prova abito', due: '2027-05-01', done: false }] });
  });
  it.each([
    ['unknown rite', { rite: 'other' }],
    ['unknown key', { done: ['nope'] }],
    ['unknown flag', { flags: ['boat'] }],
    ['bad date', { custom: [{ id: 'a', label: 'x', due: '2027-02-30', done: false }] }],
    ['duplicate id', { custom: [{ id: 'a', label: 'x', due: '2027-02-01', done: false }, { id: 'a', label: 'y', due: '2027-02-02', done: false }] }],
  ])('refuses %s', (_, change) => {
    expect(() => parseDeadlinePlan({ ...emptyDeadlinePlan(), ...change })).toThrow('INVALID_DEADLINE_PLAN');
  });
  it('treats a missing stored plan as null and a broken one as empty', () => {
    expect(storedDeadlinePlan({})).toBeNull();
    expect(storedDeadlinePlan({ rite: 3 })).toEqual(emptyDeadlinePlan());
  });
});

describe('buildSchedule', () => {
  const wedding = '2027-09-18';
  it('counts church paperwork back from the wedding, with the 180-day banns window', () => {
    const items = buildSchedule({ plan: base(), weddingDate: wedding, cardRite: 'religious', hasShuttles: false, today: '2027-01-01' });
    const byKey = new Map(items.map((i) => [i.key, i]));
    expect(byKey.get('rParish')?.due).toBe('2027-01-21');
    expect(byKey.get('rCivilBanns')).toMatchObject({ due: '2027-08-04', notBefore: '2027-04-01', status: 'notYet' });
    expect(byKey.get('rTranscript')?.due).toBe('2027-10-03');
    expect(byKey.has('cBanns')).toBe(false);
    expect(byKey.has('rCuria')).toBe(false);
    expect(byKey.has('sBook')).toBe(false);
  });
  it('the rite chosen on the page wins over the wedding card, and options add their items', () => {
    const items = buildSchedule({ plan: base({ rite: 'civil', flags: ['fireworks'] }), weddingDate: wedding, cardRite: 'religious', hasShuttles: true, today: '2027-01-01' });
    const keys = items.map((i) => i.key).filter(Boolean);
    expect(keys).toEqual(expect.arrayContaining(['cBook', 'cBanns', 'xFireworks', 'sBook', 'sDriver']));
    expect(keys).not.toContain('rParish');
    expect(keys).not.toContain('xDrone');
  });
  it('without a rite shows only the common items', () => {
    const items = buildSchedule({ plan: base(), weddingDate: wedding, cardRite: 'undecided', hasShuttles: false, today: '2027-01-01' });
    expect(items.every((i) => !i.key?.startsWith('r') && !i.key?.startsWith('c'))).toBe(true);
  });
  it('adds payments, open timeline tasks and own deadlines, overdue first', () => {
    const items = buildSchedule({
      plan: base({ custom: [{ id: 'o1', label: 'Prova abito', due: '2027-03-01', done: false }] }),
      weddingDate: wedding, cardRite: null, hasShuttles: false, today: '2027-06-01',
      payments: [{ id: 'p1', label: 'Fotografo · acconto', amount: 500, dueDate: '2027-06-10', isPaid: false }, { id: 'p2', label: 'Saldo', amount: 900, dueDate: '2027-09-01', isPaid: true }],
      tasks: [{ id: 't1', label: 'Inviti', daysBefore: 90, completed: false }, { id: 't2', label: 'Fatto', daysBefore: 30, completed: true }],
    });
    expect(items[0]).toMatchObject({ id: 'own:o1', status: 'overdue' });
    expect(items.find((i) => i.id === 'task:t1')?.due).toBe('2027-06-20');
    expect(items.some((i) => i.id === 'task:t2')).toBe(false);
    expect(items.find((i) => i.id === 'pay:p1')?.status).toBe('soon');
    expect(scheduleCounts(items)).toMatchObject({ overdue: 1, paymentsDue: 500 });
  });
  it('without a wedding date keeps only dated items', () => {
    const items = buildSchedule({ plan: base({ custom: [{ id: 'o1', label: 'x', due: '2027-03-01', done: true }] }), weddingDate: null, hasShuttles: true, today: '2027-01-01' });
    expect(items.map((i) => i.id)).toEqual(['own:o1']);
  });
  it('status follows the date', () => {
    expect(statusOf('2027-01-10', null, false, '2027-01-01')).toBe('soon');
    expect(statusOf('2027-03-10', null, false, '2027-01-01')).toBe('later');
    expect(statusOf('2026-12-10', null, false, '2027-01-01')).toBe('overdue');
    expect(statusOf('2026-12-10', null, true, '2027-01-01')).toBe('done');
  });
});

it('writes a calendar file with escaped titles and all-day events', () => {
  const ics = scheduleIcs([{ id: 'tpl:rBanns', title: 'Pubblicazioni, parrocchia; 8 giorni', due: '2027-07-05' }], '20270101T090000Z');
  expect(ics).toContain('DTSTART;VALUE=DATE:20270705');
  expect(ics).toContain('DTEND;VALUE=DATE:20270706');
  expect(ics).toContain('SUMMARY:Pubblicazioni\\, parrocchia\\; 8 giorni');
  expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
});
