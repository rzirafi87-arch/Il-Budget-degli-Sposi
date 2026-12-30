import { editorialPlans } from './editorialPlans.generated';
import { celebrationChecklist, celebrationInvitation, celebrationScenarios, emptyCelebrationPlan, isCelebrationType, parseCelebrationPlan, type CelebrationPlan } from './model';
import { celebrationTaskCopy, getCelebrationCopy } from './copy';
import { newEventDefinitions, newEventTypes } from './newEventsCopy';
import { organizedEventTypes } from './organizedEventsCopy';
import { categoryLabel, expenseCategories, OTHER_CATEGORY } from './categories';
import { eventLabel } from './navigationCopy';

const locales = ['it', 'en', 'fr', 'es', 'de'] as const;
const taskIds = ['prepare', 'invite', 'replies', 'final', 'party', 'close'] as const;
const plan = (type: CelebrationPlan['eventType'], over: Partial<CelebrationPlan> = {}): CelebrationPlan => ({ ...emptyCelebrationPlan(type), eventDate: '2030-06-14', startTime: '18:00', venue: 'Sala', replyBy: '2030-06-01', replyContact: 'Marta', ...over });

describe.each(newEventTypes)('%s', type => {
  it('is a celebration with the three formats of the editorial materials', () => {
    expect(isCelebrationType(type)).toBe(true);
    const scenarios = celebrationScenarios(type);
    expect(scenarios).toEqual(['undecided', ...newEventDefinitions[type].scenarios]);
    expect(new Set(scenarios).size).toBe(4);
    for (const scenario of scenarios) expect(parseCelebrationPlan(plan(type, { scenario })).ok).toBe(true);
    expect(parseCelebrationPlan(plan(type, { scenario: 'vows' }))).toEqual({ ok: false, error: 'SCENARIO_INVALID' });
  });
  it('offers basic expense categories, translated, ending with a custom option', () => {
    const categories = expenseCategories(type);
    expect(categories.length).toBeGreaterThanOrEqual(8);
    expect(categories.at(-1)).toBe(OTHER_CATEGORY);
    expect(new Set(categories).size).toBe(categories.length);
    for (const key of categories) for (const locale of locales) expect(categoryLabel(key, locale)).not.toBe(key);
  });
  it('labels type, roles, formats and tasks in five languages', () => {
    for (const locale of locales) {
      const c = getCelebrationCopy(locale, type), own = newEventDefinitions[type].copy[locale];
      expect(eventLabel(locale, type)).toBe(own.title);
      for (const key of ['intro', 'scenario', 'celebrant', 'organizer', 'name'] as const) expect(c[key].trim()).toBeTruthy();
      expect(c.celebrant).toBe(own.celebrant);
      for (const scenario of celebrationScenarios(type)) expect(c[scenario].trim()).toBeTruthy();
      for (const id of taskIds) expect(celebrationTaskCopy(locale, id, 'undecided', type).trim()).toBeTruthy();
      expect(own.invite[1]).toContain('{name}');
      expect(own.invite.join(' ')).not.toMatch(/\{(?!name\})/);
    }
    // Organised events have no editorial materials yet: they use the six base tasks.
    const expected = (organizedEventTypes as readonly string[]).includes(type) ? [...taskIds] : (editorialPlans as Record<string, { tasks: { id: string }[] }>)[type].tasks.map(t => t.id);
    expect(celebrationChecklist(plan(type)).map(t => t.id)).toEqual(expected);
  });
  it('writes the invitation without private notes', () => {
    for (const locale of locales) {
      const own = celebrationInvitation(plan(type, { role: 'celebrant', privateNotes: 'PRIVATE' }), locale);
      expect(own.ready).toBe(true);
      expect(own.text.split('\n')[0]).toBe(newEventDefinitions[type].copy[locale].invite[0]);
      expect(own.text).not.toContain('PRIVATE');
      const other = celebrationInvitation(plan(type, { role: 'organizer', celebrantName: 'Anna' }), locale);
      expect(other.text.split('\n')[0]).toBe(newEventDefinitions[type].copy[locale].invite[1].replace('{name}', 'Anna'));
    }
    expect(celebrationInvitation(plan(type, { role: 'organizer', celebrantName: '' }), 'it')).toMatchObject({ ready: false, missing: ['celebrantName'] });
  });
});
it('keeps the labels of shared format keys separate between events', () => {
  expect(getCelebrationCopy('it', 'retirement').dinner).toBe('Cena con colleghi e amici');
  expect(getCelebrationCopy('it', 'anniversary').dinner).toBe('Cena intima');
  expect(getCelebrationCopy('it', 'birthday').home).toBe('A casa');
  expect(expenseCategories('proposal')[0]).toBe('ring');
  expect(categoryLabel('permits', 'it')).toBe('Permessi, SIAE e assicurazione');
});
