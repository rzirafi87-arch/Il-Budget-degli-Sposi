'use client';
import CelebrationGallery from './CelebrationGallery';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getBrowserClient } from '@/lib/supabaseBrowser';
import { eventDestination } from '@/lib/eventDestination';
import CelebrationStart from './CelebrationStart';
import CelebrationPlanner from './CelebrationPlanner';
import CelebrationWorkspace, { celebrationHeaders } from './CelebrationWorkspace';
import { getCelebrationCopy } from './copy';
import { workspaceCopy } from './workspaceCopy';
import type { CelebrationType } from './model';
import CelebrationSectionNavigation from './CelebrationSectionNavigation';
import GuestPhotos from '@/features/photos/GuestPhotos';
import EventRsvp from '@/features/rsvp/EventRsvp';
import EventRegistrations from '@/features/registrations/EventRegistrations';

// Organised events with public sign-up and entrance check-in (same list as src/lib/eventRegistrations.ts).
const registrationTypes: readonly CelebrationType[] = ['concert', 'fair', 'historical-reenactment', 'municipal-event', 'food-festival'];
import GuestUpdates from '@/features/rsvp/GuestUpdates';
import { eventLabel } from './navigationCopy';
import EventHero from '@/components/EventHero';
import EventThemeStyle from '@/components/EventThemeStyle';

type Props = { locale: string; eventId?: string; eventType?: CelebrationType; initialType?: CelebrationType };
type Event = { id: string; eventType: string; name: string | null };
export default function CelebrationHub({ locale, eventId, eventType, initialType }: Props) {
  const c = workspaceCopy(locale), planCopy = getCelebrationCopy(locale);
  const [events, setEvents] = useState<Event[] | null>(null), [authenticated, setAuthenticated] = useState(false), [ready, setReady] = useState(false), [error, setError] = useState('');
  const [busy, setBusy] = useState(false), [attempt, setAttempt] = useState(0), [refreshKey, setRefreshKey] = useState(0);
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const dirty = useRef({ plan: false, workspace: false, create: false }), lock = useRef(false);
  const details = useRef<HTMLDetailsElement>(null);
  const planDirty = useCallback((value: boolean) => { dirty.current.plan = value; }, []);
  const workspaceDirty = useCallback((value: boolean) => { dirty.current.workspace = value; }, []);
  const creationDirty = useCallback((value: boolean) => { dirty.current.create = value; }, []);
  const planSaved = useCallback(() => setRefreshKey(n => n + 1), []);
  const canLeave = () => !(dirty.current.plan || dirty.current.workspace || dirty.current.create) || window.confirm(c.discard);
  const destination = (e?: { eventId: string; eventType: string }, lang = locale) => e ? eventDestination(lang, e, { celebrationPreview: true }) : `/${lang}/anteprima/feste`;
  useEffect(() => {
    let active = true; setReady(false); setError('');
    void (async () => {
      const { data, error: authError } = await getBrowserClient().auth.getSession();
      if (authError) throw new Error();
      if (!data.session) { if (active) { setAuthenticated(false); setEvents([]); } return; }
      if (active) setAuthenticated(true);
      const headers = { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' };
      const response = await fetch('/api/my/current-event', { headers, cache: 'no-store' });
      if (!response.ok) throw new Error();
      const resolution = await response.json();
      if (!Array.isArray(resolution.events)) throw new Error();
      if (active) setEvents(resolution.events);
      if (!eventId) return;
      if (!resolution.events.some((e: Event) => e.id === eventId && e.eventType === eventType)) throw new Error();
      if (resolution.currentEvent?.eventId !== eventId) {
        const selected = await fetch('/api/my/current-event', { method: 'POST', headers, body: JSON.stringify({ eventId }) });
        if (!selected.ok || (await selected.json()).currentEvent?.eventId !== eventId) throw new Error();
      }
      if (active) setReady(true);
    })().catch(() => { if (active) setError(c.loadError); });
    return () => { active = false; };
  }, [eventId, eventType, attempt, c.loadError]);
  useEffect(() => {
    // Keep local drafts visible after another tab changes the shared cookie.
    // Every write still checks the displayed ID against the server selection.
    const change = (e: StorageEvent) => { if (e.key === 'currentEventChangedAt') setError(c.conflict); };
    const { data } = getBrowserClient().auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) { setReady(false); setAuthenticated(false); setEvents([]); }
    });
    window.addEventListener('storage', change);
    return () => { data.subscription.unsubscribe(); window.removeEventListener('storage', change); };
  }, [c.conflict]);
  async function login() {
    if (lock.current) return; lock.current = true; setBusy(true); setError('');
    try { const { error } = await getBrowserClient().auth.signInWithPassword({ email, password }); if (error) throw error; setPassword(''); setAttempt(n => n + 1); }
    catch { setError(c.authError); } finally { lock.current = false; setBusy(false); }
  }
  async function choose(id: string) {
    if (lock.current || !canLeave()) return; lock.current = true; setBusy(true); setError('');
    try {
      const response = await fetch('/api/my/current-event', { method: 'POST', headers: await celebrationHeaders(), body: JSON.stringify({ eventId: id }) });
      const result = await response.json();
      if (!response.ok || result.currentEvent?.eventId !== id) throw new Error();
      try { localStorage.setItem('currentEventChangedAt', String(Date.now())); localStorage.setItem('eventType', result.currentEvent.eventType); } catch { /* Optional cache. */ }
      window.location.assign(destination(result.currentEvent));
    } catch { setError(c.loadError); lock.current = false; setBusy(false); }
  }
  async function logout() {
    if (lock.current || !canLeave()) return; lock.current = true; setBusy(true); setError('');
    try {
      const response = await fetch('/api/my/current-event', { method: 'DELETE', headers: await celebrationHeaders() });
      if (!response.ok) throw new Error();
      const { error } = await getBrowserClient().auth.signOut({ scope: 'local' }); if (error) throw error;
      setReady(false); setAuthenticated(false); setEvents([]);
    } catch { setError(c.saveError); } finally { lock.current = false; setBusy(false); }
  }
  function navigate(url: string) { if (canLeave()) window.location.assign(url); }
  return <div className="mx-auto w-full max-w-3xl space-y-6 p-4 pb-20">
    <EventThemeStyle initialType={eventType ?? initialType ?? null} fixed /><nav className="grid min-w-0 gap-4 rounded-2xl border p-4" aria-label={c.events}><EventHero title={eventType ? planCopy[eventType] : initialType ? planCopy[initialType] : c.events} eventType={eventType ?? initialType} />
      <label className="grid min-w-0 gap-1">{c.language}<select className="app-input min-h-11 w-full min-w-0" value={locale} onChange={e => navigate(destination(eventId && eventType ? { eventId, eventType } : undefined, e.target.value))}>{[['it', 'Italiano'], ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['de', 'Deutsch']].map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
      {authenticated && <>{eventId && events?.find(e => e.id === eventId)?.name && <p className="break-words font-semibold">{events.find(e => e.id === eventId)!.name}</p>}<label className="grid min-w-0 gap-1">{c.events}<select className="app-input min-h-11 w-full min-w-0" value={eventId || ''} disabled={busy} onChange={e => void choose(e.target.value)}><option value="" disabled>—</option>{events?.map(e => <option key={e.id} value={e.id}>{e.name ? `${e.name} · ${eventLabel(locale, e.eventType)}` : eventLabel(locale, e.eventType)}</option>)}</select></label><div className="flex flex-wrap gap-2">{eventId && <button className="app-button app-button--outline min-h-11" disabled={busy} onClick={() => navigate(`/${locale}/anteprima/feste`)}>{c.events}</button>}<button className="app-button app-button--outline min-h-11" disabled={busy} onClick={() => navigate(`/${locale}/anteprima/feste`)}>{c.newEvent}</button><button className="app-button app-button--outline min-h-11" disabled={busy} onClick={() => void logout()}>{c.logout}</button></div></>}
    </nav>
    {error && <div role="alert" className="space-y-3 rounded-xl border p-4"><p>{error}</p>{authenticated && <button className="app-button app-button--outline" onClick={() => { if (canLeave()) setAttempt(n => n + 1); }}>{planCopy.retry}</button>}</div>}
    {eventId && eventType && <CelebrationGallery type={eventType} locale={locale} />}
    {!authenticated && events !== null && <form className="grid min-w-0 gap-4 rounded-2xl border p-4" onSubmit={e => { e.preventDefault(); void login(); }}><h2 className="text-xl font-semibold">{c.login}</h2><fieldset disabled={busy} className="grid min-w-0 gap-3"><label className="grid gap-1">{c.email}<input className="app-input min-h-11 min-w-0" type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label><label className="grid gap-1">{c.password}<input className="app-input min-h-11 min-w-0" type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label><button className="app-button app-button--primary min-h-11">{c.login}</button></fieldset></form>}
    {!eventId && <>{authenticated && !!events?.length && <section aria-label={c.events} className="space-y-3"><h2 className="text-xl font-semibold">{c.events}</h2><ul className="grid gap-3 sm:grid-cols-2">{events.map(e => <li key={e.id}><button className="w-full min-w-0 rounded-2xl border bg-card p-4 text-left focus-ring-sage disabled:opacity-60" disabled={busy} onClick={() => void choose(e.id)}><span className="block break-words font-semibold">{e.name || eventLabel(locale, e.eventType)}</span><span className="block text-sm">{eventLabel(locale, e.eventType)} · {c.open}</span></button></li>)}</ul></section>}<CelebrationStart locale={locale} initialType={initialType} onDirty={creationDirty} /></>}
    {eventId && eventType && ready && authenticated && <><CelebrationSectionNavigation locale={locale} onDetails={() => { if (details.current) details.current.open = true; }} /><CelebrationWorkspace key={eventId} eventId={eventId} eventType={eventType} locale={locale} onDirty={workspaceDirty} refreshKey={refreshKey} /><details ref={details} id="celebration-details" tabIndex={-1} className="scroll-mt-64 rounded-2xl border p-3" open><summary className="min-h-11 cursor-pointer font-semibold">{c.details}</summary><CelebrationPlanner key={eventId} eventId={eventId} eventType={eventType} locale={locale} onDirty={planDirty} onSaved={planSaved} /></details>{eventType !== 'proposal' && <><EventRsvp key={`rsvp-${eventId}`} eventId={eventId} locale={locale} onReplies={planSaved} /><GuestUpdates key={`updates-${eventId}`} eventId={eventId} locale={locale} /></>}{registrationTypes.includes(eventType) && <EventRegistrations key={`registrations-${eventId}`} eventId={eventId} locale={locale} refreshKey={refreshKey} />}<GuestPhotos key={`photos-${eventId}`} eventId={eventId} locale={locale} /></>}
    {eventId && events === null && !error && <p role="status">{planCopy.loading}</p>}
  </div>;
}
