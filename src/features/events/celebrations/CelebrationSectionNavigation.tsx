'use client';

import { workspaceCopy } from './workspaceCopy';
import { navigationCopy } from './navigationCopy';

export default function CelebrationSectionNavigation({ locale, onDetails }: { locale: string; onDetails: () => void }) {
  const c = workspaceCopy(locale);
  return <nav aria-label={navigationCopy(locale).sections} className="sticky top-2 z-10 grid grid-cols-2 gap-2 rounded-2xl border bg-bg p-3 shadow-sm sm:grid-cols-3">
    {(['dashboard', 'expenses', 'guests', 'contacts', 'details'] as const).map(section =>
      <a key={section} className="flex min-h-11 items-center justify-center rounded-xl border bg-card px-3 py-2 text-center text-sm font-semibold focus-ring-sage" href={`#celebration-${section}`} onClick={section === 'details' ? onDetails : undefined}>{section === 'contacts' ? navigationCopy(locale).contacts : c[section]}</a>
    )}
  </nav>;
}
