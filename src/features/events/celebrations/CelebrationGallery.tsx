'use client';
import { useState } from 'react';
import type { CelebrationLocale, CelebrationType } from './model';
import { imagesFor } from './images';

const copy: Record<CelebrationLocale, { previous: string; next: string; goTo: string; photos: string }> = {
  it: { previous: 'Foto precedente', next: 'Foto successiva', goTo: 'Vai alla foto', photos: 'Foto' },
  en: { previous: 'Previous photo', next: 'Next photo', goTo: 'Go to photo', photos: 'Photos' },
  fr: { previous: 'Photo précédente', next: 'Photo suivante', goTo: 'Aller à la photo', photos: 'Photos' },
  es: { previous: 'Foto anterior', next: 'Foto siguiente', goTo: 'Ir a la foto', photos: 'Fotos' },
  de: { previous: 'Vorheriges Foto', next: 'Nächstes Foto', goTo: 'Zum Foto', photos: 'Fotos' },
};

/** Event photos: one image, or a carousel without autoplay that starts from the chosen format. */
export default function CelebrationGallery({ type, scenario, locale }: { type: CelebrationType | 'wedding'; scenario?: string; locale: string }) {
  const lang = (Object.hasOwn(copy, locale) ? locale : 'it') as CelebrationLocale, c = copy[lang];
  const images = imagesFor(type, scenario);
  const [index, setIndex] = useState(0);
  const key = `${type}:${scenario ?? ''}`;
  const [shownFor, setShownFor] = useState(key);
  if (shownFor !== key) { setShownFor(key); setIndex(0); }
  if (!images.length) return null;
  const current = images[Math.min(index, images.length - 1)];
  const move = (step: number) => setIndex(i => (i + step + images.length) % images.length);
  return <section aria-roledescription="carousel" aria-label={`${c.photos} ${index + 1} / ${images.length}`} className="relative overflow-hidden rounded-2xl border bg-muted"
    onKeyDown={e => { if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1); }}>
    <picture>
      <source media="(max-width: 640px)" srcSet={current.mobile} />
      <img src={current.wide} alt={current.alt[lang]} width={current.width} height={current.height} decoding="async" className="block aspect-[4/5] w-full object-cover sm:aspect-video" />
    </picture>
    {images.length > 1 && <>
      <button type="button" onClick={() => move(-1)} aria-label={c.previous} className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-2xl text-gray-800 shadow-soft"><span aria-hidden>‹</span></button>
      <button type="button" onClick={() => move(1)} aria-label={c.next} className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-2xl text-gray-800 shadow-soft"><span aria-hidden>›</span></button>
      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1">{images.map((image, i) =>
        <button key={image.wide} type="button" onClick={() => setIndex(i)} aria-label={`${c.goTo} ${i + 1}`} aria-current={i === index} className="grid h-11 w-11 place-items-center"><span aria-hidden className={`block h-2.5 w-2.5 rounded-full border border-white ${i === index ? 'bg-white' : 'bg-white/40'}`} /></button>)}
      </div>
    </>}
  </section>;
}
