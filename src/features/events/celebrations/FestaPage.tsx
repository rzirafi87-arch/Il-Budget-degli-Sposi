'use client';
import { useCallback, useEffect, useState } from 'react';
import { getBrowserClient } from '@/lib/supabaseBrowser';
import { PageHeader } from '@/components/ui/PageHeader';
import GuestPhotos from '@/features/photos/GuestPhotos';
import EventRsvp from '@/features/rsvp/EventRsvp';
import GuestUpdates from '@/features/rsvp/GuestUpdates';
import EventRegistrations from '@/features/registrations/EventRegistrations';
import CelebrationGallery from './CelebrationGallery';
import CelebrationPlanner from './CelebrationPlanner';
import CelebrationWorkspace from './CelebrationWorkspace';
import { isCelebrationType, type CelebrationType } from './model';
import { eventLabel } from './navigationCopy';
import { workspaceCopy } from './workspaceCopy';
import { getCelebrationCopy } from './copy';
import { festaLabel, festaPath, festaSectionsFor, type FestaSection } from './festaMenu';

// Organised events with public sign-up and entrance check-in (same list as src/lib/eventRegistrations.ts).
const registrationTypes: readonly CelebrationType[] = ['concert', 'fair', 'historical-reenactment', 'municipal-event', 'food-festival'];
type Selected = { id: string; type: CelebrationType; name: string | null };

/** One page of a festa inside the wedding frame: same header and menu, the festa's own data and colours. */
export default function FestaPage({ locale, section }: { locale: string; section: FestaSection }) {
  const c = workspaceCopy(locale), planCopy = getCelebrationCopy(locale);
  const [event, setEvent] = useState<Selected | null>(null), [error, setError] = useState(''), [attempt, setAttempt] = useState(0), [refreshKey, setRefreshKey] = useState(0);
  const noop = useCallback(() => {}, []);
  const planSaved = useCallback(() => setRefreshKey(n => n + 1), []);
  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await getBrowserClient().auth.getSession();
      if (!data.session) { window.location.replace(`/${locale}/auth`); return; }
      const response = await fetch('/api/my/current-event', { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: 'no-store' });
      if (!response.ok) throw new Error();
      const resolution = await response.json();
      const current = resolution?.currentEvent as { eventId?: string; eventType?: string } | undefined;
      if (!current?.eventId) { window.location.replace(`/${locale}/anteprima/feste`); return; }
      if (!isCelebrationType(current.eventType)) { window.location.replace(`/${locale}/dashboard`); return; }
      if (!festaSectionsFor(current.eventType).includes(section)) { window.location.replace(festaPath(locale, 'dashboard')); return; }
      const name = Array.isArray(resolution.events) ? resolution.events.find((e: { id: string }) => e.id === current.eventId)?.name ?? null : null;
      try {
        // The header and the colours follow the event chosen here.
        localStorage.setItem('eventType', current.eventType);
        document.cookie = `eventType=${current.eventType}; Path=/; Max-Age=15552000; SameSite=Lax`;
        window.dispatchEvent(new StorageEvent('storage', { key: 'eventType', newValue: current.eventType }));
        window.dispatchEvent(new CustomEvent('event-type-resolved', { detail: current.eventType }));
      } catch { /* Optional cache: the server selection stays authoritative. */ }
      if (active) setEvent({ id: current.eventId, type: current.eventType, name });
    })().catch(() => { if (active) setError(c.loadError); });
    return () => { active = false; };
  }, [locale, section, attempt, c.loadError]);

  const title = festaLabel(locale, section);
  if (!event) return <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
    <PageHeader title={title} />
    {error ? <div role="alert" className="space-y-3"><p>{error}</p><button className="app-button app-button--outline" onClick={() => { setError(''); setAttempt(n => n + 1); }}>{planCopy.retry}</button></div> : <p role="status">{planCopy.loading}</p>}
  </div>;
  const { id, type } = event;
  const gallery = <CelebrationGallery type={type} locale={locale} />;
  const workspace = (view: 'dashboard' | 'budget' | 'payments' | 'ideas' | 'guests' | 'suppliers' | 'locations', aside = false) =>
    <CelebrationWorkspace key={`${id}-${view}`} eventId={id} eventType={type} locale={locale} onDirty={noop} refreshKey={refreshKey} view={view} aside={aside ? gallery : undefined} />;
  const planner = (view: 'checklist' | 'accounting' | 'gifts' | 'invite') =>
    <CelebrationPlanner key={`${id}-${view}`} eventId={id} eventType={type} locale={locale} onSaved={planSaved} view={view} />;
  return <div className="celebration-app mx-auto w-full max-w-7xl space-y-5 px-4 pb-20 pt-4 sm:px-6 lg:px-8">
    <PageHeader eyebrow={event.name ? eventLabel(locale, type) : undefined} title={event.name ? `${title} · ${event.name}` : title} />
    {section === 'dashboard' && workspace('dashboard', true)}
    {section === 'budget' && workspace('budget', true)}
    {section === 'idee' && workspace('ideas', true)}
    {section === 'contabilita' && <>{workspace('dashboard', true)}{planner('accounting')}{workspace('payments')}</>}
    {!['dashboard', 'budget', 'idee', 'contabilita'].includes(section) && <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-5">
        {section === 'checklist' && planner('checklist')}
        {section === 'invitati' && <>{workspace('guests')}{registrationTypes.includes(type) && <EventRegistrations key={`registrations-${id}`} eventId={id} locale={locale} refreshKey={refreshKey} />}<GuestPhotos key={`photos-${id}`} eventId={id} locale={locale} /></>}
        {section === 'pagina-evento' && <>{planner('invite')}<EventRsvp key={`rsvp-${id}`} eventId={id} locale={locale} onReplies={planSaved} /><GuestUpdates key={`updates-${id}`} eventId={id} locale={locale} /></>}
        {section === 'fornitori' && workspace('suppliers')}
        {section === 'location' && workspace('locations')}
        {section === 'regali' && planner('gifts')}
      </div>
      {/* The festa's photos beside every other page, like the carousels of the wedding pages. */}
      <aside className="min-w-0 lg:sticky lg:top-44">{gallery}</aside>
    </div>}
  </div>;
}
