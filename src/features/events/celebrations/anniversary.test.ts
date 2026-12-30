import { editorialPlans } from './editorialPlans.generated';
import { celebrationChecklist, celebrationInvitation, celebrationScenarios, emptyCelebrationPlan, isCelebrationType, parseCelebrationPlan, type CelebrationPlan } from './model';
import { celebrationTaskCopy, getCelebrationCopy } from './copy';
import { anniversaryCopies } from './anniversaryCopy';
import { categoryLabel, expenseCategories } from './categories';
import { eventLabel } from './navigationCopy';

const locales = ['it', 'en', 'fr', 'es', 'de'] as const;
const plan = (over: Partial<CelebrationPlan>): CelebrationPlan => ({ ...emptyCelebrationPlan('anniversary'), eventDate: '2030-06-14', startTime: '20:00', venue: 'Trattoria', replyBy: '2030-06-01', replyContact: 'Marco', ...over });

it('is a celebration with the three formats of the editorial materials', () => {
  expect(isCelebrationType('anniversary')).toBe(true);
  expect(celebrationScenarios('anniversary')).toEqual(['undecided', 'dinner', 'family', 'vows']);
  expect(parseCelebrationPlan(plan({ scenario: 'vows' })).ok).toBe(true);
  expect(parseCelebrationPlan(plan({ scenario: 'weekend' }))).toEqual({ ok: false, error: 'SCENARIO_INVALID' });
  expect(parseCelebrationPlan(plan({ eventType: 'birthday', scenario: 'vows' })).ok).toBe(false);
});
it('keeps the number of years optional', () => {
  expect(emptyCelebrationPlan('anniversary').age).toBeNull();
  expect(parseCelebrationPlan(plan({ age: 25 })).ok).toBe(true);
  expect(parseCelebrationPlan(plan({ age: null })).ok).toBe(true);
  expect(parseCelebrationPlan(plan({ age: 200 })).ok).toBe(false);
});
it('labels type, roles, scenarios, tasks and categories in five languages', () => {
  for (const locale of locales) {
    const c = getCelebrationCopy(locale, 'anniversary');
    for (const key of ['anniversary', 'intro', 'scenario', 'celebrant', 'organizer', 'name', 'age', 'date', 'dateHint', 'venue', ...celebrationScenarios('anniversary')] as const) expect(c[key as keyof typeof c]).toBeTruthy();
    for (const scenario of celebrationScenarios('anniversary')) for (const id of ['prepare', 'invite', 'replies', 'final', 'party', 'close'] as const) expect(celebrationTaskCopy(locale, id, scenario, 'anniversary')).toBeTruthy();
    for (const key of expenseCategories('anniversary')) expect(categoryLabel(key, locale)).not.toBe(key);
    expect(eventLabel(locale, 'anniversary')).toBe(anniversaryCopies[locale].title);
  }
  expect(getCelebrationCopy('it', 'anniversary').dinner).toBe('Cena intima');
  // Other events keep their own labels for shared keys.
  expect(getCelebrationCopy('it', 'graduation').dinner).toBe('Cena con familiari e amici');
  expect(getCelebrationCopy('it', 'birthday').age).toBe('Età (facoltativa)');
  expect(getCelebrationCopy('it', 'anniversary').age).toBe('Anni di matrimonio (facoltativo)');
  expect(celebrationTaskCopy('it', 'prepare', 'vows', 'anniversary')).toBe('Concorda tempi e luogo del rinnovo delle promesse.');
  expect(celebrationTaskCopy('it', 'prepare', 'dinner', 'anniversary')).toBe('Concorda la formula e prenota il tavolo o lo spazio scelto.');
  expect(celebrationChecklist(plan({})).map(t => t.id)).toEqual(editorialPlans.anniversary.tasks.map(t => t.id));
});
it('uses the invitation openings of the materials without private notes', () => {
  const own = celebrationInvitation(plan({ role: 'celebrant', privateNotes: 'PRIVATE', age: 25 }), 'it');
  expect(own.text.split('\n')[0]).toBe('Festeggiamo il nostro anniversario e ci piacerebbe averti con noi.');
  expect(own.text).not.toContain('PRIVATE');
  expect(celebrationInvitation(plan({ role: 'organizer', celebrantName: '' }), 'it')).toMatchObject({ ready: false, missing: ['celebrantName'] });
  expect(celebrationInvitation(plan({ role: 'organizer', celebrantName: 'Anna e Paolo' }), 'it').text.split('\n')[0]).toBe('Ti invitiamo a festeggiare l’anniversario di Anna e Paolo.');
  expect(celebrationInvitation(plan({ role: 'organizer', celebrantName: 'Anna and Paul' }), 'en').text.split('\n')[0]).toBe('You’re invited to celebrate Anna and Paul’s wedding anniversary.');
});
