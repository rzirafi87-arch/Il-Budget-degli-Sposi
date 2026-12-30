import { notFound } from 'next/navigation';
import RegistrationPage from '@/features/registrations/RegistrationPage';
import { eventRegistrationsEnabled, isRegistrationToken } from '@/lib/eventRegistrations';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'ILMIOBUDGET · Iscrizione', robots: { index: false, follow: false }, referrer: 'no-referrer' };

// Public sign-up page of an organised event: no account needed. The API checks the token on every request.
export default async function RegistrationSignUpPage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  if (!eventRegistrationsEnabled()) notFound();
  const { locale, token } = await params;
  if (!isRegistrationToken(token)) notFound();
  return <main className="px-4 py-8"><RegistrationPage token={token} locale={locale} /></main>;
}
