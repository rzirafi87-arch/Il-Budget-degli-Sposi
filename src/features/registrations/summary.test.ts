import { dayTotals, matches, registeredFor, registrationsCsv, type Registration } from './summary';

const days = [{ id: 'd1', date: '2030-08-14', open: '18:00', close: '', note: '' }, { id: 'd2', date: '2030-08-15', open: '', close: '', note: '' }];
const reg = (over: Partial<Registration>): Registration => ({ id: 'x', code: 'ABC234', name: 'Pro Loco', kind: 'group', people: 3, days: [], checkedIn: [], ...over });

describe('registration summaries', () => {
  it('counts people per day; registrations without days count everywhere', () => {
    const list = [reg({ id: 'a', days: ['d1'], people: 2, checkedIn: ['d1'] }), reg({ id: 'b', people: 4 })];
    expect(registeredFor(list[0], 'd2')).toBe(false);
    expect(dayTotals(days, list)).toEqual([
      { key: 'd1', date: '2030-08-14', registrations: 2, people: 6, entered: 2 },
      { key: 'd2', date: '2030-08-15', registrations: 1, people: 4, entered: 0 },
    ]);
    expect(dayTotals([], list)).toEqual([{ key: 'event', date: null, registrations: 2, people: 6, entered: 0 }]);
  });
  it('finds by name without accents and by exact code', () => {
    expect(matches(reg({ name: 'Nicolò Bianchi' }), 'nicolo')).toBe(true);
    expect(matches(reg({}), 'abc 234')).toBe(true);
    expect(matches(reg({}), 'abc')).toBe(false);
  });
  it('writes a CSV that spreadsheets cannot run as formulas', () => {
    const csv = registrationsCsv([reg({ name: '=HYPERLINK("x")', contact: '+39 333', days: ['d1'] })], days, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], k => k, 'it');
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain("'+39 333");
    expect(csv.startsWith('\uFEFFA;B')).toBe(true);
  });
});
