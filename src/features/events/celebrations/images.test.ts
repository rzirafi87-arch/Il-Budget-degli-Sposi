import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { celebrationScenarios, celebrationTypes } from './model';
import { celebrationImages, eventPhotos, imagesFor, weddingImages } from './images';
import { organizedEventTypes } from './organizedEventsCopy';

it('gives every celebration with materials three photos, with files, sizes and five-language alt text', () => {
  for (const type of celebrationTypes) {
    const images = celebrationImages[type];
    // Organised events get their photographs a few at a time: none yet, or up to three.
    const organized = type !== 'friends-trip' && (organizedEventTypes as readonly string[]).includes(type);
    if (organized && !images) continue;
    if (organized) expect(images!.length).toBeLessThanOrEqual(3); else expect(images).toHaveLength(3);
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
it('shows the new photographs of the organised events from the chosen format', () => {
  expect(imagesFor('municipal-event', 'hall').map(i => i.scenario)).toEqual(['hall', 'ceremony', 'day-out']);
  expect(imagesFor('historical-reenactment').map(i => i.scenario)).toEqual(['day-out', 'weekend', 'dinner']);
  expect(imagesFor('fair', 'weekend').map(i => i.scenario)).toEqual(['weekend', 'hall', 'day-out']);
  expect(imagesFor('club-night', 'aperitif').map(i => i.scenario)).toEqual(['aperitif', 'day-out', 'hall']);
  expect(imagesFor('concert', 'hall').map(i => i.scenario)).toEqual(['hall', 'aperitif', 'day-out']);
  expect(imagesFor('food-festival', 'dinner').map(i => i.scenario)).toEqual(['dinner', 'day-out', 'weekend']);
});
it('gives the Diciottesimo and the wedding their own three photos', () => {
  expect(celebrationImages.eighteenth).not.toBe(celebrationImages.birthday);
  expect(imagesFor('eighteenth', 'home').map(i => i.scenario)).toEqual(['home', 'restaurant', 'hall']);
  expect(eventPhotos('wedding')).toBe(weddingImages);
  expect(weddingImages).toHaveLength(3);
  for (const image of weddingImages) for (const src of [image.wide, image.mobile]) expect(existsSync(join(process.cwd(), 'public', src))).toBe(true);
  expect(imagesFor('wedding', 'dinner').map(i => i.scenario)).toEqual(['dinner', 'home', 'ceremony']);
  expect(eventPhotos('unknown')).toEqual([]);
});
