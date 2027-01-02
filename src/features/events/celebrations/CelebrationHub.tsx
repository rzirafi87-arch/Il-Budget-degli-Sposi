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
import { isCelebrationType, type CelebrationType } from './model';
import CelebrationSectionNavigation from './CelebrationSectionNavigation';
import GuestPhotos from '@/features/photos/GuestPhotos';
import EventRsvp from '@/features/rsvp/EventRsvp';
import EventRegistrations from '@/features/registrations/EventRegistrations';

// Organised events with public sign-up and entrance check-in (same list as src/lib/eventRegistrations.ts).
const registrationTypes: readonly CelebrationType[] = ['concert', 'fair', 'historical-reenactment', 'municipal-event', 'food-festival'];
import GuestUpdates from '@/features/rsvp/GuestUpdates';
import { eventLabel } from './navigationCopy';
import { PageHeader } from '@/components/ui/PageHeader';
import { BrandLogo, BrandMark } from '@/components/BrandLogo';
import { BRAND_NAME, WEDDING_SUBTITLE } from '@/config/brand';
import { EVENT_SUBTITLES_IT, eventThemeSlug } from '@/lib/eventThemes';
import { ArrowLeft, LogOut } from 'lucide-react';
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
  // Inside this page the chosen festa stays on this page (the menu pages are under /festa).
  const destination = (e?: { eventId: string; eventType: string }, lang = locale) => e && isCelebrationType(e.eventType) ? `/${lang}/anteprima/feste?eventId=${encodeURIComponent(e.eventId)}&type=${e.eventType}` : e ? eventDestination(lang, e, { celebrationPreview: true }) : `/${lang}/anteprima/feste`;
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
  const type = eventType ?? initialType;
  const current = eventId ? events?.find(e => e.id === eventId) : undefined;
  const slug = eventThemeSlug(type);
  const subtitle = slug === 'wedding' ? WEDDING_SUBTITLE : slug ? (locale === 'it' ? EVENT_SUBTITLES_IT[slug] : eventLabel(locale, slug)) : null;
  const open = Boolean(eventId && eventType && ready && authenticated);
  return <div className="celebration-app min-h-screen bg-bg text-fg">
    <EventThemeStyle initialType={type ?? null} fixed />
    <header className="sticky top-0 z-40 border-b border-border bg-bg/95 shadow-soft-sm backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <a href={`/${locale}/anteprima/feste`} onClick={e => { if (!canLeave()) e.preventDefault(); }} className="flex min-h-11 min-w-0 items-center gap-3 rounded-xl pr-2 focus-ring-sage">
            <BrandMark className="h-10 w-10 shrink-0 sm:hidden" />
            <span className="hidden min-w-0 flex-col sm:flex"><BrandLogo className="h-7 w-auto text-fg" title={BRAND_NAME} />{subtitle && <span className="mt-1 truncate text-xs font-semibold text-muted-fg">{subtitle}</span>}</span>
            <span className="sr-only sm:hidden">{BRAND_NAME}</span>
            {subtitle && <span className="min-w-0 text-sm font-semibold leading-tight text-fg line-clamp-2 sm:hidden">{subtitle}</span>}
          </a>
          <div className="flex shrink-0 items-center gap-2">
            <label className="sr-only" htmlFor="celebration-language">{c.language}</label>
            <select id="celebration-language" className="min-h-10 w-auto cursor-pointer rounded-xl border border-border bg-[var(--surface-primary)] py-1.5 pl-3 pr-2 text-sm font-semibold text-fg focus-ring-sage" value={locale} onChange={e => navigate(destination(eventId && eventType ? { eventId, eventType } : undefined, e.target.value))}>{[['it', 'Italiano'], ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['de', 'Deutsch']].map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
            {authenticated && <button className="app-button app-button--ghost app-button--sm min-h-10" disabled={busy} onClick={() => void logout()}><LogOut size={16} aria-hidden /><span className="hidden sm:inline">{c.logout}</span><span className="sr-only sm:hidden">{c.logout}</span></button>}
          </div>
        </div>
        {open && <CelebrationSectionNavigation locale={locale} onDetails={() => { if (details.current) details.current.open = true; }} />}
      </div>
    </header>
    <main className="mx-auto max-w-7xl space-y-5 px-4 pb-20 pt-4 sm:px-6 lg:px-8">
    {authenticated && <nav className="event-switcher" aria-label={c.events}>
      {eventId ? <button className="app-button app-button--ghost app-button--sm" disabled={busy} onClick={() => navigate(`/${locale}/anteprima/feste`)}><ArrowLeft size={16} aria-hidden />{c.events}</button> : <span className="text-sm font-semibold">{c.events}</span>}
      <div className="event-switcher__select"><div className="flex flex-wrap items-center gap-2"><label className="sr-only" htmlFor="celebration-event">{c.events}</label><select id="celebration-event" className="app-input min-h-10 min-w-0 flex-1 basis-full sm:min-w-[12rem] sm:basis-0" value={eventId || ''} disabled={busy} onChange={e => void choose(e.target.value)}><option value="" disabled>—</option>{events?.map(e => <option key={e.id} value={e.id}>{e.name ? `${e.name} · ${eventLabel(locale, e.eventType)}` : eventLabel(locale, e.eventType)}</option>)}</select><button className="app-button app-button--outline app-button--sm min-h-10 shrink-0" disabled={busy} onClick={() => navigate(`/${locale}/anteprima/feste`)}>{c.newEvent}</button></div></div>
    </nav>}
    <PageHeader eyebrow={type && (current?.name || eventId) ? eventLabel(locale, type) : undefined} title={current?.name || (type ? planCopy[type] : c.events)} />
    {error && <div role="alert" className="space-y-3 rounded-xl border p-4"><p>{error}</p>{authenticated && <button className="app-button app-button--outline" onClick={() => { if (canLeave()) setAttempt(n => n + 1); }}>{planCopy.retry}</button>}</div>}
    {eventId && eventType && !open && <CelebrationGallery type={eventType} locale={locale} />}
    {!authenticated && events !== null && <form className="celebration-card mx-auto grid w-full max-w-xl min-w-0 gap-4" onSubmit={e => { e.preventDefault(); void login(); }}><h2 className="text-xl font-semibold">{c.login}</h2><fieldset disabled={busy} className="grid min-w-0 gap-3"><label className="grid gap-1">{c.email}<input className="app-input min-h-11 min-w-0" type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label><label className="grid gap-1">{c.password}<input className="app-input min-h-11 min-w-0" type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label><button className="app-button app-button--primary min-h-11">{c.login}</button></fieldset></form>}
    {!eventId && <>{authenticated && !!events?.length && <section aria-label={c.events} className="space-y-3"><h2 className="text-xl font-semibold">{c.events}</h2><ul className="grid gap-3 sm:grid-cols-2">{events.map(e => <li key={e.id}><button className="w-full min-w-0 rounded-2xl border bg-card p-4 text-left focus-ring-sage disabled:opacity-60" disabled={busy} onClick={() => void choose(e.id)}><span className="block break-words font-semibold">{e.name || eventLabel(locale, e.eventType)}</span><span className="block text-sm">{eventLabel(locale, e.eventType)} · {c.open}</span></button></li>)}</ul></section>}<CelebrationStart locale={locale} initialType={initialType} onDirty={creationDirty} /></>}
    {eventId && eventType && ready && authenticated && <><CelebrationWorkspace key={eventId} eventId={eventId} eventType={eventType} locale={locale} onDirty={workspaceDirty} refreshKey={refreshKey} aside={<CelebrationGallery type={eventType} locale={locale} />} /><details ref={details} id="celebration-details" tabIndex={-1} className="celebration-card scroll-mt-40" open><summary className="min-h-11 cursor-pointer font-semibold">{c.details}</summary><CelebrationPlanner key={eventId} eventId={eventId} eventType={eventType} locale={locale} onDirty={planDirty} onSaved={planSaved} /></details>{eventType !== 'proposal' && <><EventRsvp key={`rsvp-${eventId}`} eventId={eventId} locale={locale} onReplies={planSaved} /><GuestUpdates key={`updates-${eventId}`} eventId={eventId} locale={locale} /></>}{registrationTypes.includes(eventType) && <EventRegistrations key={`registrations-${eventId}`} eventId={eventId} locale={locale} refreshKey={refreshKey} />}<GuestPhotos key={`photos-${eventId}`} eventId={eventId} locale={locale} /></>}
    {eventId && events === null && !error && <p role="status">{planCopy.loading}</p>}
    </main>
  </div>;
}
