import { isCelebrationType } from '@/features/events/celebrations/model';
import { notFound } from 'next/navigation';
import CelebrationHub from '@/features/events/celebrations/CelebrationHub';
import { privateEventPreviewEnabled } from '@/lib/privateEventPreview';
import EventThemeStyle from '@/components/EventThemeStyle';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Anteprima feste', robots: { index: false, follow: false } };

// This route never enables registration or the public event capabilities.
// The authenticated API must independently resolve and authorize the event.
export default async function CelebrationPreview({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ eventId?: string; type?: string }>;
}) {
  if (!privateEventPreviewEnabled()) notFound();
  const { locale } = await params;
  const { eventId, type } = await searchParams;
  if (eventId === undefined && (type === undefined || isCelebrationType(type))) {
    return <><EventThemeStyle initialType={type ?? null} fixed /><CelebrationHub locale={locale} initialType={type} /></>;
  }
  if (!eventId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId)
    || !isCelebrationType(type)) notFound();
  return <><EventThemeStyle initialType={type} fixed /><CelebrationHub eventId={eventId} eventType={type} locale={locale} /></>;
}
