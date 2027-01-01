import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { celebrationScenarios, celebrationTypes } from './model';
import { celebrationImages, imagesFor } from './images';
import { organizedEventTypes } from './organizedEventsCopy';

it('gives every celebration with materials three photos, with files, sizes and five-language alt text', () => {
  for (const type of celebrationTypes) {
    const images = celebrationImages[type];
    // Of the organised events, only the trip with friends has photographs so far.
    if (type !== 'friends-trip' && (organizedEventTypes as readonly string[]).includes(type)) { expect(images).toBeUndefined(); continue; }
    expect(images).toHaveLength(3);
    for (const image of images!) {
      for (const src of [image.wide, image.mobile]) expect(existsSync(join(process.cwd(), 'public', src))).toBe(true);
      expect(celebrationScenarios(type)).toContain(image.scenario);
      for (const locale of ['it', 'en', 'fr', 'es', 'de'] as const) expect(image.alt[locale].trim()).toBeTruthy();
      expect(image.width).toBeGreaterThan(image.height);
    }
  }
});
it('starts from the photo of the chosen format and keeps the others', () => {
  const all = imagesFor('retirement');
  expect(imagesFor('retirement', 'family').map(i => i.scenario)).toEqual(['family', 'aperitif', 'dinner']);
  expect(imagesFor('retirement', 'undecided')).toEqual(all);
  expect(imagesFor('birthday', 'hall').map(i => i.scenario)).toEqual(['hall', 'home', 'restaurant']);
  expect(imagesFor('friends-trip', 'weekend').map(i => i.scenario)).toEqual(['weekend', 'family', 'day-out']);
});
