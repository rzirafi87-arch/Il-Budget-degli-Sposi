import { notFound } from 'next/navigation';
import CelebrationPlanner from '@/features/events/celebrations/CelebrationPlanner';
import CelebrationStart from '@/features/events/celebrations/CelebrationStart';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Anteprima feste', robots: { index: false, follow: false } };

// This route never enables registration or the public event capabilities.
// The authenticated API must independently resolve and authorize the event.
export default async function CelebrationPreview({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ eventId?: string; type?: string }>;
}) {
  if (process.env.CELEBRATION_PREVIEW !== '1' || process.env.VERCEL_ENV === 'production') notFound();
  const { locale } = await params;
  const { eventId, type } = await searchParams;
  if (eventId === undefined && (type === undefined || type === 'birthday' || type === 'fifty')) {
    return <CelebrationStart locale={locale} initialType={type} />;
  }
  if (!eventId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId)
    || (type !== 'birthday' && type !== 'fifty')) notFound();
  return <CelebrationPlanner eventId={eventId} eventType={type} locale={locale} />;
}
