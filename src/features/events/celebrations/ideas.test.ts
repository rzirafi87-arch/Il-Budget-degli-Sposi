import { celebrationTypes } from './model';
import { expenseCategories, isGuidedCategory } from './categories';
import { ideaKeys, ideasFor } from './ideas';
import { exampleBudget, type ExampleEventType } from './nationalBudgets';

const all: ExampleEventType[] = [...celebrationTypes, 'wedding', 'baptism', 'eighteenth'];

describe('ideas with a price', () => {
  it('gives every event 6 to 10 different ideas in every language', () => {
    for (const type of all) {
      const keys = ideaKeys(type);
      expect(keys.length).toBeGreaterThanOrEqual(6);
      expect(keys.length).toBeLessThanOrEqual(10);
      expect(new Set(keys).size).toBe(keys.length);
      for (const locale of ['it', 'en', 'fr', 'es', 'de']) for (const idea of ideasFor(type, 'IT', locale)) {
        expect(idea.title.trim()).not.toBe('');
        expect(idea.title.length).toBeLessThanOrEqual(120);
        expect(idea.note.trim()).not.toBe('');
      }
    }
  });
  it('files each celebration idea under one of the event’s guided categories', () => {
    for (const type of celebrationTypes) for (const idea of ideasFor(type, 'IT', 'it')) {
      expect([type, idea.key, isGuidedCategory(type, idea.category)]).toEqual([type, idea.key, true]);
      expect(expenseCategories(type)).toContain(idea.category);
    }
  });
  it('keeps prices positive and ordered, with a suggestion inside the range', () => {
    for (const type of all) for (const idea of ideasFor(type, 'IT', 'it')) {
      expect(idea.low).toBeGreaterThan(0);
      expect(idea.high).toBeGreaterThanOrEqual(idea.low);
      expect(idea.suggested).toBeGreaterThanOrEqual(idea.low);
      expect(idea.suggested).toBeLessThanOrEqual(idea.high);
    }
  });
  it('multiplies per-person prices by the people of the event, or by the example size', () => {
    const confettata = (people?: number) => ideasFor('wedding', 'IT', 'it', people).find(i => i.key === 'confettata')!;
    expect(confettata(50)).toMatchObject({ perGuest: true, people: 50, unitLow: 3, unitHigh: 6, low: 150, high: 300, suggested: 230 });
    expect(confettata().people).toBe(exampleBudget('wedding', 'IT').guests);
    expect(ideasFor('birthday', 'IT', 'it', 40).find(i => i.key === 'photoBooth')).toMatchObject({ perGuest: false, people: 1, low: 250, high: 600 });
  });
  it('uses the price level and currency of the event country, falling back to Italy', () => {
    const booth = (country: string | null) => ideasFor('birthday', country, 'it').find(i => i.key === 'photoBooth')!;
    expect(booth('US')).toMatchObject({ currency: 'USD', low: 400, high: 970 });
    expect(booth('XX')).toMatchObject({ currency: 'EUR', low: 250 });
    expect(booth(null).currency).toBe('EUR');
  });
});
