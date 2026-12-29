import { notFound } from 'next/navigation';
import EventPage from '@/features/rsvp/EventPage';
import { eventRsvpEnabled, isRsvpToken } from '@/lib/eventRsvp';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'BudgetEvento · Invito', robots: { index: false, follow: false }, referrer: 'no-referrer' };

// Guest event page: no account needed. The token is checked again by the API on every request.
export default async function GuestEventPage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  if (!eventRsvpEnabled()) notFound();
  const { locale, token } = await params;
  if (!isRsvpToken(token)) notFound();
  return <main className="px-4 py-8"><EventPage token={token} locale={locale} /></main>;
}
