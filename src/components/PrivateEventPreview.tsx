'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useLocale } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import { workspaceCopy } from '@/features/events/celebrations/workspaceCopy';

const PrivateEventPreview = createContext(false);

export function PrivateEventPreviewProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <PrivateEventPreview.Provider value={enabled}>{children}</PrivateEventPreview.Provider>;
}

export const usePrivateEventPreview = () => useContext(PrivateEventPreview);

export function PrivateEventReturnLink({ inline = false }: { inline?: boolean }) {
  const enabled = usePrivateEventPreview(), locale = useLocale();
  if (!enabled) return null;
  // A full navigation lets each planner's existing beforeunload guard protect
  // unsaved input. No current-event mutation is made by this link.
  const link = <a className="app-button app-button--ghost app-button--sm min-h-11" href={`/${locale}/anteprima/feste`}>
    <ArrowLeft size={17} aria-hidden />{workspaceCopy(locale).events}
  </a>;
  if (inline) return <nav aria-label={workspaceCopy(locale).events}>{link}</nav>;
  return <nav aria-label={workspaceCopy(locale).events} className="mx-auto w-full max-w-7xl px-4 py-3">{link}</nav>;
}
