import { notFound } from 'next/navigation';
import DoorPage from '@/features/registrations/DoorPage';
import { eventRegistrationsEnabled, isRegistrationToken } from '@/lib/eventRegistrations';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'ILMIOBUDGET · Ingresso', robots: { index: false, follow: false }, referrer: 'no-referrer' };

// Entrance check-in for volunteers: the door link is the key. The API checks the token on every request.
export default async function RegistrationDoorPage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  if (!eventRegistrationsEnabled()) notFound();
  const { locale, token } = await params;
  if (!isRegistrationToken(token)) notFound();
  return <main className="px-4 py-8"><DoorPage token={token} locale={locale} /></main>;
}
