import { notFound } from 'next/navigation';
import GuestPhotoUpload from '@/features/photos/GuestPhotoUpload';
import PublicGallery from '@/features/photos/PublicGallery';
import { guestPhotosEnabled, isPhotoToken } from '@/lib/guestPhotos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Foto della festa', robots: { index: false, follow: false }, referrer: 'no-referrer' };

// Guest upload page: no account needed. The token is checked again by the API on every request.
export default async function GuestPhotoPage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  if (!guestPhotosEnabled()) notFound();
  const { locale, token } = await params;
  if (!isPhotoToken(token)) notFound();
  return <main className="px-4 py-8"><GuestPhotoUpload token={token} locale={locale} /><PublicGallery token={token} locale={locale} /></main>;
}
