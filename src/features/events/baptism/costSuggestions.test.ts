import { costSuggestionHint, costSuggestions, suggestedScope } from './costSuggestions';
it('offers the same guided baptism items in the five languages', () => {
  const sizes = ['it', 'en', 'fr', 'es', 'de'].map(l => costSuggestions(l).length);
  expect(new Set(sizes)).toEqual(new Set([12]));
  for (const l of ['it', 'en', 'fr', 'es', 'de']) { expect(new Set(costSuggestions(l).map(s => s.name)).size).toBe(12); expect(costSuggestionHint(l)).toBeTruthy(); }
});
it('places a suggested item in the right part of the day and leaves custom names alone', () => {
  expect(suggestedScope('it', 'menu bambini')).toBe('reception');
  expect(suggestedScope('de', 'Taufkerze')).toBe('ceremony');
  expect(suggestedScope('it', 'Regalo per i padrini')).toBeNull();
  expect(costSuggestions('xx')[0].name).toBe('Candela battesimale');
});
