import { notFound } from 'next/navigation';
import QuoteRequestsPage from '@/features/quotes/QuoteRequestsPage';
import { quoteRequestsEnabled } from '@/lib/quoteRequests';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Richieste di preventivo', robots: { index: false, follow: false } };

// Quote requests of the open event. Off in Production until QUOTE_REQUESTS_PUBLIC=1.
export default async function PreventiviPage({ params }: { params: Promise<{ locale: string }> }) {
  if (!quoteRequestsEnabled()) notFound();
  const { locale } = await params;
  return <QuoteRequestsPage locale={locale} />;
}
