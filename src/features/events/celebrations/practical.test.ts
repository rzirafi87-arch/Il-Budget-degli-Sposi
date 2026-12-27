import { celebrationTypes, emptyCelebrationPlan } from './model';
import { practicalCopy, practicalReminders, practicalWarnings } from './practical';

const locales = ['it', 'en', 'fr', 'es', 'de'] as const;
it('gives every celebration type translated reminders or warnings', () => {
  for (const type of celebrationTypes) for (const locale of locales) {
    const reminders = practicalReminders(emptyCelebrationPlan(type), locale), warnings = practicalWarnings(type, locale);
    expect(reminders.length + warnings.length).toBeGreaterThan(0);
    for (const item of [...reminders, ...warnings]) expect(item.text.trim()).toBeTruthy();
    expect(new Set(reminders.map(r => r.id)).size).toBe(reminders.length);
  }
  for (const locale of locales) expect(Object.values(practicalCopy[locale]).every(Boolean)).toBe(true);
});
it('counts deadlines back from the event date, earliest first', () => {
  const plan = { ...emptyCelebrationPlan('food-festival'), eventDate: '2027-08-15' };
  const reminders = practicalReminders(plan, 'it');
  expect(reminders[0]).toMatchObject({ id: 'safety', due: '2027-07-01' });
  expect(reminders.find(r => r.id === 'scia')?.due).toBe('2027-07-31');
  expect(reminders.find(r => r.id === 'licence')?.due).toBe('2027-07-16');
  expect(reminders.map(r => r.offset)).toEqual([...reminders.map(r => r.offset)].sort((a, b) => a - b));
  expect(practicalReminders(emptyCelebrationPlan('food-festival'), 'it').every(r => r.due === null)).toBe(true);
});
it('warns about alcohol where minors take part and falls back to Italian', () => {
  for (const type of ['communion', 'confirmation', 'quinceanera', 'bar-mitzvah', 'club-night'] as const) expect(practicalWarnings(type, 'it').map(w => w.id)).toContain('alcohol');
  expect(practicalWarnings('proposal', 'xx')[0].text).toMatch(/piano B/);
});
