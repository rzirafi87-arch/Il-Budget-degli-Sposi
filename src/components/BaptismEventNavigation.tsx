'use client';

import CurrentEventSelector from '@/components/CurrentEventSelector';
import { PrivateEventReturnLink, usePrivateEventPreview } from '@/components/PrivateEventPreview';

/**
 * The baptism planner has no app header, so its event switcher lives here: the same
 * confirmed, server-authorized selector of the wedding settings, plus the link back to
 * the list of events.
 */
export default function BaptismEventNavigation() {
  if (!usePrivateEventPreview()) return null;
  return <div className="mx-auto grid w-full max-w-7xl gap-1 sm:grid-cols-[auto_minmax(0,20rem)] sm:items-end sm:justify-between">
    <PrivateEventReturnLink />
    <div className="min-w-0 px-4 sm:py-3"><CurrentEventSelector /></div>
  </div>;
}
