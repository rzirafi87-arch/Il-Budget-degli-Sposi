'use client';
import { useCallback, useEffect, useState } from 'react';
import { celebrationHeaders } from '@/features/events/celebrations/CelebrationWorkspace';
import { fill, getRsvpCopy } from './copy';
import { getWaitlistCopy } from './waitlistCopy';

type Link = { token: string; enabled: boolean; maxResponses: number; capacity: number | null };
type Reply = { id: string; name: string; attending: boolean; ceremonyAttending: boolean | null; adults: number; children: number; dietary: string; message: string; updatedAt: string; waitlisted?: boolean; position?: number | null };
type State = { link: Link | null; replies: Reply[] };

/** Confirmed replies only: people on the waiting list are counted apart. */
export function rsvpTotals(replies: Reply[]) {
  const yes = replies.filter((r) => r.attending && !r.waitlisted);
  const waiting = replies.filter((r) => r.attending && r.waitlisted);
  return {
    yes: yes.length, no: replies.filter((r) => !r.attending).length,
    people: yes.reduce((n, r) => n + r.adults + r.children, 0), children: yes.reduce((n, r) => n + r.children, 0),
    waiting: waiting.length, waitingPeople: waiting.reduce((n, r) => n + r.adults + r.children, 0),
  };
}

/** Organiser view: the guest page link, sharing on WhatsApp and the replies received. Hidden when off. */
export default function EventRsvp({ eventId, locale, onReplies }: { eventId: string; locale: string; onReplies?: () => void }) {
  const t = getRsvpCopy(locale), w = getWaitlistCopy(locale);
  const [capacityInput, setCapacityInput] = useState(''), [admitted, setAdmitted] = useState<string | null>(null);
  const [state, setState] = useState<State | null | 'off'>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(false), [copied, setCopied] = useState(false);

  const apply = useCallback(async (response: Response) => {
    if (response.status === 404) { setState('off'); return; }
    if (!response.ok) { setError(true); return; }
    const body = await response.json();
    if (body.eventId === eventId) { setState({ link: body.link, replies: body.replies }); setCapacityInput(body.link?.capacity ? String(body.link.capacity) : ''); }
  }, [eventId]);
  const load = useCallback(async () => apply(await fetch(`/api/my/rsvp?eventId=${eventId}`, { headers: await celebrationHeaders(), cache: 'no-store' })), [apply, eventId]);
  useEffect(() => { void load().catch(() => setError(true)); }, [load]);

  async function action(name: 'create' | 'rotate' | 'disable' | 'enable' | 'capacity' | 'admit', extra: Record<string, unknown> = {}) {
    setBusy(true); setError(false); setCopied(false);
    try {
      await apply(await fetch('/api/my/rsvp', { method: 'POST', headers: await celebrationHeaders(), body: JSON.stringify({ eventId, action: name, ...extra }) }));
      if (name === 'admit') onReplies?.(); else window.dispatchEvent(new Event('event-rsvp-link-changed'));
    }
    catch { setError(true); } finally { setBusy(false); }
  }
  function saveCapacity(event: React.FormEvent) {
    event.preventDefault();
    const value = capacityInput.trim() ? Math.trunc(Number(capacityInput)) : null;
    if (value !== null && !(value >= 1 && value <= 5000)) { setError(true); return; }
    void action('capacity', { capacity: value });
  }

  if (state === 'off' || state === null) return null;
  const url = state.link ? `${window.location.origin}/${locale}/evento/${state.link.token}` : '';
  const totals = rsvpTotals(state.replies);
  const capacity = state.link?.capacity ?? null;
  const free = capacity === null ? null : capacity - totals.people;
  const waiting = state.replies.filter((r) => r.attending && r.waitlisted).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  return <section id="event-rsvp" aria-labelledby="event-rsvp-title" className="scroll-mt-64 space-y-3 rounded-2xl border p-4">
    <h2 id="event-rsvp-title" className="text-xl font-semibold">{t.sectionTitle}</h2>
    <p className="text-sm">{t.sectionIntro}</p>
    <p className="text-sm">{t.notGroupLink}</p>
    {!state.link && <button type="button" disabled={busy} className="app-button app-button--primary min-h-11" onClick={() => void action('create')}>{t.createLink}</button>}
    {state.link && <div className="space-y-2">
      {state.link.enabled
        ? <><input readOnly aria-label={t.copyLink} className="app-input min-h-11 w-full text-sm" value={url} onFocus={(e) => e.currentTarget.select()} />
          <div className="flex flex-wrap gap-2">
            <a className="app-button app-button--primary min-h-11" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(fill(t.whatsappText, { url }))}`}>{t.whatsapp}</a>
            <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => { void navigator.clipboard?.writeText(url).then(() => setCopied(true)); }}>{copied ? t.copied : t.copyLink}</button>
            <a className="app-button app-button--outline min-h-11" target="_blank" rel="noopener noreferrer" href={url}>{t.open}</a>
            <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" title={t.rotateHint} onClick={() => void action('rotate')}>{t.rotate}</button>
            <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => void action('disable')}>{t.disable}</button>
          </div>
          <p className="text-sm">{t.detailsHint}</p></>
        : <><p role="status">{t.linkOff}</p><button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => void action('enable')}>{t.enable}</button></>}
    </div>}
    {state.link && <form onSubmit={saveCapacity} className="space-y-2 rounded-xl border bg-white p-3" aria-labelledby="event-rsvp-capacity">
      <h3 id="event-rsvp-capacity" className="font-semibold">{w.capacityTitle}</h3>
      <p className="text-sm">{w.capacityHint}</p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm">{w.capacityLabel}<input className="app-input min-h-11 w-40" type="number" inputMode="numeric" min={1} max={5000} value={capacityInput} onChange={(e) => setCapacityInput(e.target.value)} /></label>
        <button type="submit" disabled={busy} className="app-button app-button--primary min-h-11">{w.capacitySave}</button>
        {capacity !== null && <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => void action('capacity', { capacity: null })}>{w.capacityRemove}</button>}
      </div>
      <p role="status" className="text-sm font-semibold">{capacity === null ? w.capacityNone : free !== null && free >= 0 ? fill(w.seats, { taken: totals.people, capacity, free }) : fill(w.seatsOver, { taken: totals.people, capacity, over: -(free ?? 0) })}</p>
    </form>}
    {error && <p role="alert">{t.error}</p>}
    {admitted && !error && !busy && <p role="status" className="flex flex-wrap items-center gap-2 text-sm">
      <a className="app-button app-button--outline min-h-11" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(fill(w.tellText, { name: admitted }))}`}>{w.tellWhatsapp}: {admitted}</a>
    </p>}
    {waiting.length > 0 && <div className="space-y-2" aria-labelledby="event-rsvp-waitlist">
      <h3 id="event-rsvp-waitlist" className="font-semibold">{w.waitlistTitle}</h3>
      <p className="text-sm">{w.waitlistIntro}</p>
      <p className="font-semibold">{fill(w.waitingTotals, { count: totals.waiting, people: totals.waitingPeople })}</p>
      <ol className="space-y-2">{waiting.map((r) => {
        const size = r.adults + r.children;
        const fits = free === null || size <= free;
        return <li key={r.id} className="min-w-0 space-y-2 rounded-xl border bg-white p-3 text-sm">
          <span className="block break-words font-semibold">{fill(w.waitingBadge, { position: r.position ?? '' })} · {r.name}</span>
          <span className="block">{fill(t.people, { adults: r.adults, children: r.children })}</span>
          {!fits && <span className="block">{w.noRoom}</span>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} className={`app-button min-h-11 ${fits ? 'app-button--primary' : 'app-button--outline'}`} onClick={() => { setAdmitted(r.name); void action('admit', { responseId: r.id }); }}>{w.admit}</button>
          </div>
        </li>;
      })}</ol>
    </div>}
    {state.link && <div className="space-y-2">
      <h3 className="font-semibold">{t.replied}</h3>
      {state.replies.length === 0 ? <p className="text-sm">{t.empty}</p> : <>
        <p className="font-semibold">{fill(t.totals, totals)}</p>
        <ul className="space-y-2">{state.replies.map((r) => <li key={r.id} className="min-w-0 rounded-xl border bg-white p-3 text-sm">
          <span className="block break-words font-semibold">{r.name} · {r.attending ? (r.waitlisted ? fill(w.waitingBadge, { position: r.position ?? '' }) : t.coming1) : t.notComing}</span>
          {r.attending && <span className="block">{fill(t.people, { adults: r.adults, children: r.children })}{r.ceremonyAttending === true ? ` · ${t.ceremonyYes}` : r.ceremonyAttending === false ? ` · ${t.ceremonyNo}` : ''}</span>}
          {r.dietary && <span className="block break-words">{r.dietary}</span>}
          {r.message && <span className="block break-words italic">“{r.message}”</span>}
        </li>)}</ul>
        {onReplies && <button type="button" className="app-button app-button--outline min-h-11" onClick={() => { void load(); onReplies(); }}>{t.refresh}</button>}
      </>}
    </div>}
  </section>;
}
