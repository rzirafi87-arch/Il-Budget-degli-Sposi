import { notFound } from 'next/navigation';
import GroupSplitPage from '@/features/split/GroupSplitPage';
import { privateEventPreviewEnabled } from '@/lib/privateEventPreview';
import { isSplitToken } from '@/lib/splitLink';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Spese divise', robots: { index: false, follow: false }, referrer: 'no-referrer' };

// Group link for shared expenses: no account needed. The token is checked again by the API on every request.
export default async function GroupSplitRoute({ params }: { params: Promise<{ locale: string; token: string }> }) {
  if (!privateEventPreviewEnabled()) notFound();
  const { locale, token } = await params;
  if (!isSplitToken(token)) notFound();
  return <main className="px-4 py-8"><GroupSplitPage token={token} locale={locale} /></main>;
}
