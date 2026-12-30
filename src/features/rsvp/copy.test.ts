import { getRsvpCopy } from './copy';

describe('event page copy', () => {
  it('has every text in the five languages', () => {
    const keys = Object.keys(getRsvpCopy('it')).sort();
    for (const locale of ['en', 'fr', 'es', 'de']) {
      const copy = getRsvpCopy(locale);
      expect(Object.keys(copy).sort()).toEqual(keys);
      for (const value of Object.values(copy)) expect(value.trim()).not.toBe('');
    }
  });
  it('keeps the guest page distinct from the shared-expenses group link', () => {
    for (const locale of ['it', 'en', 'fr', 'es', 'de']) expect(getRsvpCopy(locale).notGroupLink.length).toBeGreaterThan(20);
  });
});
