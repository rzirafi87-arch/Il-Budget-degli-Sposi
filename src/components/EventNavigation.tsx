'use client';

import CurrentEventSelector from '@/components/CurrentEventSelector';
import { PrivateEventReturnLink, usePrivateEventPreview } from '@/components/PrivateEventPreview';

/**
 * The baptism planner has no app header, so its event switcher lives here: the same
 * confirmed, server-authorized selector of the wedding settings, plus the link back to
 * the list of events.
 */
export default function EventNavigation() {
  if (!usePrivateEventPreview()) return null;
  // One bar aligned with the page content: back to the list on the left, the switcher on the right.
  return <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
    <div className="event-switcher">
      <PrivateEventReturnLink inline />
      <div className="event-switcher__select"><CurrentEventSelector /></div>
    </div>
  </div>;
}
