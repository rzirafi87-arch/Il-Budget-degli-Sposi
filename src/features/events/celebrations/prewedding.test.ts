import { emptyCelebrationPlan, parseCelebrationPlan, celebrationInvitation, type CelebrationType } from './model';
import { getCelebrationCopy } from './copy';

const kinds = ['bachelor-party', 'bachelorette-party'] as const;
const languages = ['it', 'en', 'fr', 'es', 'de'] as const;
describe('pre-wedding celebrations', () => {
  it.each(kinds)('%s supports the celebrant and friends/witnesses with a multi-day programme', kind => {
    for (const role of ['celebrant', 'organizer'] as const) for (const scenario of ['restaurant', 'day-out', 'weekend'] as const) {
      const input = { ...emptyCelebrationPlan(kind as CelebrationType), role, scenario, celebrantName: 'Alex',
        eventDate: '2027-06-11', startTime: '18:00', replyBy: '2027-06-01', replyContact: 'Referente', venue: 'Ritrovo',
        privateNotes: 'PRIVATE-GROUP-SECRET', programme: [{ id: 'return', title: 'Rientro', at: '2027-06-13T16:30' }] };
      expect(parseCelebrationPlan(input).ok).toBe(true);
      for (const locale of languages) {
        const invite = celebrationInvitation(input as ReturnType<typeof emptyCelebrationPlan>, locale);
        expect(invite.ready).toBe(true);
        expect(invite.text).not.toContain('PRIVATE-GROUP-SECRET');
        expect(invite.text).not.toMatch(/compleanno|birthday|Geburtstag|cumpleaños|anniversaire/i);
      }
    }
  });
  it.each(kinds)('%s rejects age and incompatible scenarios', kind => {
    const plan = emptyCelebrationPlan(kind as CelebrationType);
    expect(parseCelebrationPlan({ ...plan, age: 30 }).ok).toBe(false);
    expect(parseCelebrationPlan({ ...plan, scenario: 'hall' }).ok).toBe(false);
  });
  it('keeps birthdays on their original scenarios', () => {
    expect(parseCelebrationPlan({ ...emptyCelebrationPlan('birthday'), scenario: 'weekend' }).ok).toBe(false);
    expect(parseCelebrationPlan(emptyCelebrationPlan('birthday')).ok).toBe(true);
    expect(parseCelebrationPlan(emptyCelebrationPlan('fifty')).ok).toBe(true);
  });
  it('has labels for the two new types in every supported language', () => {
    for (const language of languages) for (const kind of kinds) {
      expect((getCelebrationCopy(language) as Record<string, string>)[kind]).toEqual(expect.any(String));
    }
  });
});
