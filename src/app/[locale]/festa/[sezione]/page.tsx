import { notFound } from 'next/navigation';
import FestaPage from '@/features/events/celebrations/FestaPage';
import { isFestaSection } from '@/features/events/celebrations/festaMenu';
import { privateEventPreviewEnabled } from '@/lib/privateEventPreview';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false } };

// One page of the festa menu. The page reads the event selected on the server; the APIs authorize it again.
export default async function FestaSectionPage({ params }: { params: Promise<{ locale: string; sezione: string }> }) {
  if (!privateEventPreviewEnabled()) notFound();
  const { locale, sezione } = await params;
  if (!isFestaSection(sezione)) notFound();
  return <FestaPage locale={locale} section={sezione} />;
}
