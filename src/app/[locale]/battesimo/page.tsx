'use client';
import { useEffect } from 'react';
import { useParams } from 'next/navigation';

// The Baptism now lives on the celebration page like the other ceremonies.
// Old links (emails, bookmarks) land here and are sent on, keeping the chosen event.
export default function BaptismPage() {
  const { locale } = useParams<{ locale: string }>();
  useEffect(() => {
    const eventId = new URLSearchParams(window.location.search).get('eventId');
    const query = eventId ? `eventId=${encodeURIComponent(eventId)}&type=baptism` : 'type=baptism';
    window.location.replace(`/${locale || 'it'}/anteprima/feste?${query}`);
  }, [locale]);
  return null;
}
