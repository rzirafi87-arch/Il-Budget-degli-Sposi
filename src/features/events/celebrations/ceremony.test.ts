import { celebrationInvitation, celebrationScenarios, emptyCelebrationPlan, parseCelebrationPlan, type CelebrationPlan } from './model';
import { celebrationTaskCopy, getCelebrationCopy } from './copy';
import { ceremonyTypes } from './ceremonyCopy';
import { expenseCategories, categoryLabel } from './categories';

const locales = ['it', 'en', 'fr', 'es', 'de'] as const;
const plan = (over: Partial<CelebrationPlan>): CelebrationPlan => ({ ...emptyCelebrationPlan('graduation'), eventDate: '2030-05-18', startTime: '11:00', venue: 'Aula Magna', replyBy: '2030-05-10', replyContact: 'Sofia', ...over });

it('offers the scenarios of the editorial materials and rejects the others', () => {
  expect(celebrationScenarios('graduation')).toEqual(['undecided', 'toast', 'dinner', 'hall']);
  expect(celebrationScenarios('communion')).toEqual(['undecided', 'home', 'restaurant']);
  expect(celebrationScenarios('confirmation')).toEqual(['undecided', 'ceremony', 'lunch', 'aperitif']);
  expect(parseCelebrationPlan(plan({ scenario: 'toast' })).ok).toBe(true);
  expect(parseCelebrationPlan(plan({ eventType: 'communion', scenario: 'toast' })).ok).toBe(false);
  expect(parseCelebrationPlan(plan({ eventType: 'confirmation', age: 30 }))).toEqual({ ok: false, error: 'AGE_NOT_APPLICABLE' });
});
it('labels every type, scenario, role, task and category in five languages', () => {
  for (const locale of locales) for (const type of ceremonyTypes) {
    const c = getCelebrationCopy(locale, type);
    for (const key of [type, 'intro', 'celebrant', 'organizer', 'name', 'date', 'venue', ...celebrationScenarios(type)] as const) expect(c[key as keyof typeof c]).toBeTruthy();
    for (const id of ['prepare', 'invite', 'replies', 'final', 'party', 'close'] as const) expect(celebrationTaskCopy(locale, id, 'undecided', type)).toBeTruthy();
    for (const key of expenseCategories(type)) expect(categoryLabel(key, locale)).not.toBe(key);
  }
  expect(getCelebrationCopy('it', 'graduation').hall).toBe('Festa in locale');
  expect(getCelebrationCopy('it', 'birthday').hall).toBe('In sala');
  expect(getCelebrationCopy('de', 'confirmation').confirmation).toBe('Firmung');
});
it('uses the approved invitation voices without private notes', () => {
  const self = celebrationInvitation(plan({ role: 'celebrant', privateNotes: 'PRIVATE' }), 'it');
  expect(self.text.split('\n')[0]).toBe('Festeggio la mia laurea e mi farebbe piacere averti con me!');
  expect(self.text).not.toContain('PRIVATE');
  expect(celebrationInvitation(plan({ eventType: 'confirmation', role: 'organizer', celebrantName: 'Giulia' }), 'en').text.split('\n')[0]).toBe('We would love you to join us for Giulia’s Confirmation.');
  // First Communion always names the person, whoever organizes.
  expect(celebrationInvitation(plan({ eventType: 'communion', role: 'celebrant', celebrantName: '' }), 'it')).toMatchObject({ ready: false, missing: ['celebrantName'] });
  expect(celebrationInvitation(plan({ eventType: 'communion', role: 'organizer', celebrantName: 'Luca' }), 'it').text.split('\n')[0]).toBe('Con gioia vi invitiamo alla Prima Comunione di Luca.');
});

import { ceremonyWorkspaceCopies } from './ceremonyWorkspaceCopy';
it.each(Object.entries(ceremonyWorkspaceCopies))('has complete ceremony workspace copy for %s', (_, copy) => {
  const flat = (o: object): string[] => Object.values(o).flatMap(v => typeof v === 'string' ? [v] : flat(v));
  const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => typeof v === 'string' ? [k] : keys(v).map(x => `${k}.${x}`));
  expect(keys(copy)).toEqual(keys(ceremonyWorkspaceCopies.it));
  expect(flat(copy).every(x => x.trim().length > 0)).toBe(true);
});
