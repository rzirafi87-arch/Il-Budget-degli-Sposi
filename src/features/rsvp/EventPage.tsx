'use client';
import { useEffect, useState } from 'react';
import { getCelebrationCopy } from '@/features/events/celebrations/copy';
import { isCelebrationType } from '@/features/events/celebrations/model';
import { fill, getRsvpCopy } from './copy';
import EventUpdates from './EventUpdates';
import { getWaitlistCopy } from './waitlistCopy';

type Info = { eventType: string; eventName: string | null; celebrantName: string; eventDate: string | null; startTime: string; venue: string; address: string; replyBy: string | null; replyContact: string; theme: string; programme: { title: string; at: string }[]; ceremony: boolean; waitlistOpen?: boolean };
type Reply = { name: string; attending: boolean; ceremonyAttending?: boolean | null; adults: number; children: number; dietary: string; message: string };
type Saved = { responseId: string; editKey: string; reply: Reply; waitlisted?: boolean; position?: number | null; wasWaiting?: boolean };

const storageKey = (token: string) => `budgetevento:rsvp:${token}`;
function newKey() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
function readSaved(token: string): Saved | null {
  try { const raw = window.localStorage.getItem(storageKey(token)); return raw ? JSON.parse(raw) as Saved : null; } catch { return null; }
}

/** What a guest sees when opening the link: event details and the RSVP form. No account needed. */
export default function EventPage({ token, locale }: { token: string; locale: string }) {
  const t = getRsvpCopy(locale), w = getWaitlistCopy(locale);
  const [info, setInfo] = useState<Info | null>(null), [state, setState] = useState<'loading' | 'closed' | 'error' | 'ready'>('loading');
  const [reply, setReply] = useState<Reply>({ name: '', attending: true, ceremonyAttending: null, adults: 1, children: 0, dietary: '', message: '' });
  const [saved, setSaved] = useState<Saved | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(false);

  useEffect(() => {
    const previous = readSaved(token);
    if (previous) {
      setSaved(previous); setReply(previous.reply); setDone(true);
      // The organiser may have let this guest in from the waiting list since the last visit.
      if (previous.reply.attending) fetch(`/api/rsvp/${token}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ responseId: previous.responseId, editKey: previous.editKey }) })
        .then(async (response) => {
          if (!response.ok) return;
          const status = await response.json() as { waitlisted: boolean; position: number | null };
          const next = { ...previous, waitlisted: status.waitlisted, position: status.position, wasWaiting: Boolean(previous.waitlisted || previous.wasWaiting) && !status.waitlisted };
          try { window.localStorage.setItem(storageKey(token), JSON.stringify({ ...next, wasWaiting: false })); } catch { /* private mode */ }
          setSaved(next);
        }).catch(() => undefined);
    }
    fetch(`/api/rsvp/${token}`, { cache: 'no-store' }).then(async (response) => {
      if (response.status === 404) { setState('closed'); return; }
      if (!response.ok) { setState('error'); return; }
      const body = await response.json() as { event: Info };
      setInfo(body.event); setState('ready');
    }).catch(() => setState('error'));
  }, [token]);

  if (state === 'loading') return <p role="status" className="mx-auto max-w-xl">{t.loading}</p>;
  if (state === 'closed') return <p role="alert" className="mx-auto max-w-xl">{t.closed}</p>;
  if (state === 'error' || !info) return <p role="alert" className="mx-auto max-w-xl">{t.readError}</p>;

  const typeLabel = isCelebrationType(info.eventType) ? getCelebrationCopy(locale, info.eventType)[info.eventType] : (info.eventName || '');
  const title = info.celebrantName ? `${typeLabel} · ${info.celebrantName}` : (info.eventName || typeLabel);
  const dateText = info.eventDate ? new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${info.eventDate}T12:00:00Z`)) : '';
  const replyByText = info.replyBy ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${info.replyBy}T12:00:00Z`)) : '';
  const place = [info.venue, info.address].filter(Boolean).join(', ');
  const set = <K extends keyof Reply>(key: K, value: Reply[K]) => { setReply((r) => ({ ...r, [key]: value })); setDone(false); };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    const body: Reply = { ...reply, name: reply.name.trim(), adults: reply.attending ? reply.adults : 0, children: reply.attending ? reply.children : 0, dietary: reply.attending ? reply.dietary.trim() : '' };
    if (!info?.ceremony) delete body.ceremonyAttending;
    if (!body.name || (body.attending && body.adults < 1) || (info?.ceremony && typeof body.ceremonyAttending !== 'boolean')) { setError(t.invalid); return; }
    setBusy(true);
    try {
      const editKey = saved?.editKey || newKey();
      const response = await fetch(`/api/rsvp/${token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ responseId: saved?.responseId || null, editKey, reply: body }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setError(result.error === 'RSVP_LIMIT_REACHED' ? t.limit : result.error === 'INVALID_RSVP' ? t.invalid : result.error === 'LINK_CLOSED' ? t.closed : t.saveError); return; }
      const next: Saved = { responseId: result.reply.responseId as string, editKey, reply: body, waitlisted: Boolean(result.reply.waitlisted), position: typeof result.reply.position === 'number' ? result.reply.position : null };
      try { window.localStorage.setItem(storageKey(token), JSON.stringify(next)); } catch { /* private mode: reply is saved anyway */ }
      setSaved(next); setDone(true);
    } catch { setError(t.saveError); } finally { setBusy(false); }
  }

  const count = reply.adults + reply.children;
  return <article className="mx-auto max-w-xl space-y-5">
    <header className="space-y-2 rounded-2xl bg-sage-50 p-5">
      <p className="text-sm font-semibold uppercase tracking-wide">{t.youAreInvited}</p>
      <h1 className="break-words text-3xl font-serif">{title}</h1>
      {dateText && <p><span className="font-semibold">{t.when}:</span> {dateText}{info.startTime ? `, ${info.startTime}` : ''}</p>}
      {place && <p className="break-words"><span className="font-semibold">{t.where}:</span> {place} · <a className="underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`}>{t.map}</a></p>}
      {info.theme && <p className="break-words"><span className="font-semibold">{t.theme}:</span> {info.theme}</p>}
    </header>
    <EventUpdates token={token} locale={locale} defaultName={saved?.reply.name} />
    {info.programme.length > 0 && <section aria-labelledby="rsvp-programme" className="space-y-2">
      <h2 id="rsvp-programme" className="text-xl font-semibold">{t.programme}</h2>
      <ol className="space-y-1">{info.programme.map((item, i) => <li key={i} className="break-words rounded-xl border p-3">{item.at ? <span className="font-semibold">{item.at.slice(11, 16) || item.at} · </span> : null}{item.title}</li>)}</ol>
    </section>}
    <form onSubmit={submit} className="space-y-3 rounded-2xl border p-5" aria-labelledby="rsvp-form-title" noValidate>
      <h2 id="rsvp-form-title" className="text-xl font-semibold">{t.formTitle}</h2>
      {replyByText && <p className="text-sm">{fill(t.replyBy, { date: replyByText })}</p>}
      <label className="grid gap-1">{t.name}<input className="app-input min-h-11" required maxLength={120} autoComplete="name" value={reply.name} onChange={(e) => set('name', e.target.value)} /></label>
      <fieldset className="grid gap-2"><legend className="mb-1">{t.coming}</legend>
        <label className="flex min-h-11 items-center gap-2"><input type="radio" name="attending" checked={reply.attending} onChange={() => { set('attending', true); if (reply.adults < 1) set('adults', 1); }} />{t.yes}</label>
        <label className="flex min-h-11 items-center gap-2"><input type="radio" name="attending" checked={!reply.attending} onChange={() => set('attending', false)} />{t.no}</label>
      </fieldset>
      {info.ceremony && <fieldset className="grid gap-2"><legend className="mb-1">{t.ceremonyQuestion}</legend>
        <label className="flex min-h-11 items-center gap-2"><input type="radio" name="ceremony" checked={reply.ceremonyAttending === true} onChange={() => set('ceremonyAttending', true)} />{t.yes}</label>
        <label className="flex min-h-11 items-center gap-2"><input type="radio" name="ceremony" checked={reply.ceremonyAttending === false} onChange={() => set('ceremonyAttending', false)} />{t.no}</label>
      </fieldset>}
      {reply.attending && <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1">{t.adults}<input className="app-input min-h-11" type="number" inputMode="numeric" min={1} max={20} value={reply.adults} onChange={(e) => set('adults', Math.max(0, Math.min(20, Math.trunc(Number(e.target.value) || 0))))} /></label>
        <label className="grid gap-1">{t.children}<input className="app-input min-h-11" type="number" inputMode="numeric" min={0} max={20} value={reply.children} onChange={(e) => set('children', Math.max(0, Math.min(20, Math.trunc(Number(e.target.value) || 0))))} /></label>
      </div>}
      {reply.attending && <label className="grid gap-1">{t.dietary}<input className="app-input min-h-11" maxLength={300} value={reply.dietary} onChange={(e) => set('dietary', e.target.value)} /></label>}
      <label className="grid gap-1">{t.message}<textarea className="app-input min-h-20" maxLength={500} value={reply.message} onChange={(e) => set('message', e.target.value)} /></label>
      <p className="text-sm">{t.privacy}</p>
      {info.waitlistOpen && reply.attending && !(saved?.reply.attending && !saved.waitlisted) && <p role="note" className="rounded-xl border p-3 text-sm font-semibold">{w.fullNotice}</p>}
      {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
      {done && saved && <p role="status" className="rounded-xl bg-sage-50 p-3 font-semibold">{saved.reply.attending && saved.waitlisted ? fill(w.thanksWait, { name: saved.reply.name, position: saved.position ?? '' }) : saved.reply.attending ? `${saved.wasWaiting ? `${w.nowConfirmed} ` : ''}${fill(t.thanksYes, { name: saved.reply.name, count })}` : fill(t.thanksNo, { name: saved.reply.name })} {t.changeHint}</p>}
      <button type="submit" disabled={busy} className="app-button app-button--primary min-h-11 w-full">{busy ? t.sending : saved ? t.update : t.send}</button>
    </form>
    {info.replyContact && <p className="break-words text-sm">{fill(t.contact, { contact: info.replyContact })}</p>}
    <p className="text-center text-xs"><a className="underline" href={`/${locale}`}>{t.poweredBy}</a></p>
  </article>;
}
