import { categoryLabel, categoryTotals, expenseCategories, isGuidedCategory, OTHER_CATEGORY } from './categories';
import { celebrationTypes } from './model';

const locales = ['it', 'en', 'fr', 'es', 'de'] as const;
it('offers event-specific categories that end with a custom option', () => {
  expect(expenseCategories('birthday')).toContain('cake');
  expect(expenseCategories('bachelor-party')).toEqual(['meal', 'activity', 'transport', 'accommodation', 'materials', 'extras', OTHER_CATEGORY]);
  for (const type of celebrationTypes) expect(expenseCategories(type).at(-1)).toBe(OTHER_CATEGORY);
});
it('translates every guided category in the five languages', () => {
  for (const type of celebrationTypes) for (const key of expenseCategories(type)) for (const locale of locales) {
    const label = categoryLabel(key, locale);
    expect(label).toBeTruthy(); expect(label).not.toBe(key);
  }
  expect(categoryLabel('venue', 'xx')).toBe('Location');
});
it('keeps free-text categories saved before the guided list unchanged', () => {
  expect(categoryLabel('Spese e preventivi', 'en')).toBe('Spese e preventivi');
  expect(categoryLabel('toString', 'it')).toBe('toString');
  expect(isGuidedCategory('birthday', 'Spese e preventivi')).toBe(false);
  expect(isGuidedCategory('birthday', OTHER_CATEGORY)).toBe(false);
  expect(isGuidedCategory('fifty', 'venue')).toBe(true);
  expect(isGuidedCategory('bachelorette-party', 'venue')).toBe(false);
});
it('totals committed, quoted and paid amounts by category in cents', () => {
  expect(categoryTotals([
    { category: 'food', amount: 100.1, paid: 50.05, status: 'committed' },
    { category: 'food', amount: 0.2, paid: 0, status: 'quote' },
    { category: 'venue', amount: 300, paid: 0, status: 'rejected' },
    { category: 'food', amount: 0.2, paid: 0.1, status: 'paid' },
  ])).toEqual([{ category: 'food', committed: 100.3, quoted: 0.2, paid: 50.15 }]);
});
