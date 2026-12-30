'use client';

import { useEffect, useRef, useState } from 'react';
import { workspaceCopy } from './workspaceCopy';
import { navigationCopy } from './navigationCopy';

const SECTIONS = ['dashboard', 'expenses', 'guests', 'contacts', 'details'] as const;

/** Section tabs in the page header, like the wedding menu. The tab of the section in view is highlighted. */
export default function CelebrationSectionNavigation({ locale, onDetails }: { locale: string; onDetails: () => void }) {
  const c = workspaceCopy(locale);
  const [active, setActive] = useState<(typeof SECTIONS)[number]>('dashboard');
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    // The section in view is the last one whose top has passed under the sticky header.
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = (bar.current?.closest('header')?.getBoundingClientRect().bottom ?? 0) + 48;
      let current: (typeof SECTIONS)[number] = 'dashboard';
      for (const s of SECTIONS) { const n = document.getElementById(`celebration-${s}`); if (n && n.getBoundingClientRect().top <= line) current = s; }
      setActive(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => { window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); if (frame) cancelAnimationFrame(frame); };
  }, []);
  useEffect(() => {
    // Keep the highlighted tab visible in the scrolling row on phones.
    const tab = bar.current?.querySelector<HTMLElement>('[aria-current]');
    if (tab && bar.current) bar.current.scrollTo({ left: Math.max(0, tab.offsetLeft - 16), behavior: 'smooth' });
  }, [active]);
  return <nav ref={bar} aria-label={navigationCopy(locale).sections} className="celebration-tabs">
    {SECTIONS.map(section =>
      <a key={section} aria-current={active === section ? 'location' : undefined} className="celebration-tabs__tab focus-ring-sage" href={`#celebration-${section}`} onClick={() => { setActive(section); if (section === 'details') onDetails(); }}>{section === 'contacts' ? navigationCopy(locale).contacts : c[section]}</a>
    )}
  </nav>;
}
