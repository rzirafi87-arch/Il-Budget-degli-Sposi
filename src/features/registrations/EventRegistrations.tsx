'use client';
import { useCallback, useEffect, useState } from 'react';
import { celebrationHeaders } from '@/features/events/celebrations/CelebrationWorkspace';
import { fill, getRegistrationCopy } from './copy';
import DoorList from './DoorList';
import { dayLabel, dayTotals, registrationsCsv, SINGLE_DAY, type Day, type Registration } from './summary';

type Link = { token: string; doorToken: string; enabled: boolean; maxRegistrations: number };
type State = { link: Link | null; registrations: Registration[]; days: Day[] };

function LinkBox({ url, label, text, hint, busy, onRotate, locale }: { url: string; label: string; text: string; hint?: string; busy: boolean; onRotate: () => void; locale: string }) {
  const t = getRegistrationCopy(locale);
  const [copied, setCopied] = useState(false);
  return <div className="space-y-2 rounded-xl border bg-white p-3">
    <p className="font-semibold">{label}</p>
    {hint && <p className="text-sm">{hint}</p>}
    <input readOnly aria-label={label} className="app-input min-h-11 w-full text-sm" value={url} onFocus={(e) => e.currentTarget.select()} />
    <div className="flex flex-wrap gap-2">
      <a className="app-button app-button--primary min-h-11" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(fill(text, { url }))}`}>{t.whatsapp}</a>
      <button type="button" className="app-button app-button--outline min-h-11" onClick={() => { void navigator.clipboard?.writeText(url).then(() => setCopied(true)); }}>{copied ? t.copied : t.copyLink}</button>
      <a className="app-button app-button--outline min-h-11" target="_blank" rel="noopener noreferrer" href={url}>{t.open}</a>
      <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" title={t.rotateHint} onClick={onRotate}>{t.rotate}</button>
    </div>
  </div>;
}

/** Organiser view for concerts, fairs, re-enactments, municipal events and food festivals. Hidden when off. */
export default function EventRegistrations({ eventId, locale, refreshKey = 0 }: { eventId: string; locale: string; refreshKey?: number }) {
  const t = getRegistrationCopy(locale);
  const [state, setState] = useState<State | null | 'off'>(null);
  const [busy, setBusy] = useState(false), [busyId, setBusyId] = useState<string | null>(null), [error, setError] = useState(false), [confirm, setConfirm] = useState<string | null>(null);

  const apply = useCallback(async (response: Response) => {
    if (response.status === 404) { setState('off'); return; }
    if (!response.ok) { setError(true); return; }
    const body = await response.json();
    if (body.eventId === eventId) setState({ link: body.link, registrations: body.registrations, days: body.days });
  }, [eventId]);
  const load = useCallback(async () => apply(await fetch(`/api/my/registrations?eventId=${eventId}`, { headers: await celebrationHeaders(), cache: 'no-store' })), [apply, eventId]);
  useEffect(() => { void load().catch(() => setError(true)); }, [load, refreshKey]);

  async function post(payload: Record<string, unknown>, id: string | null = null) {
    if (id) setBusyId(id); else setBusy(true);
    setError(false);
    try { await apply(await fetch('/api/my/registrations', { method: 'POST', headers: await celebrationHeaders(), body: JSON.stringify({ eventId, ...payload }) })); }
    catch { setError(true); } finally { setBusy(false); setBusyId(null); setConfirm(null); }
  }

  if (state === 'off' || state === null) return null;
  const origin = window.location.origin;
  const regs = state.registrations, days = state.days;
  const totals = dayTotals(days, regs);
  const download = () => {
    const csv = registrationsCsv(regs, days, t.csvHeader, (k) => t.kinds[k as keyof typeof t.kinds] ?? k, locale);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'iscrizioni.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return <section id="event-registrations" aria-labelledby="event-registrations-title" className="scroll-mt-64 space-y-3 rounded-2xl border p-4">
    <h2 id="event-registrations-title" className="text-xl font-semibold">{t.sectionTitle}</h2>
    <p className="text-sm">{t.sectionIntro}</p>
    <p className="text-sm">{t.daysHint}</p>
    {!state.link && <button type="button" disabled={busy} className="app-button app-button--primary min-h-11" onClick={() => void post({ action: 'create' })}>{t.createLink}</button>}
    {state.link && (state.link.enabled ? <>
      <LinkBox locale={locale} busy={busy} url={`${origin}/${locale}/iscrizione/${state.link.token}`} label={t.signupLink} text={t.whatsappText} onRotate={() => void post({ action: 'rotate' })} />
      <LinkBox locale={locale} busy={busy} url={`${origin}/${locale}/ingresso/${state.link.doorToken}`} label={t.doorLink} hint={t.doorHint} text={t.whatsappDoorText} onRotate={() => void post({ action: 'rotate-door' })} />
      <button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => void post({ action: 'disable' })}>{t.disable}</button>
    </> : <><p role="status">{t.linkOff}</p><button type="button" disabled={busy} className="app-button app-button--outline min-h-11" onClick={() => void post({ action: 'enable' })}>{t.enable}</button></>)}
    {error && <p role="alert">{t.error}</p>}
    {state.link && <div className="space-y-3">
      <h3 className="font-semibold">{t.received}</h3>
      <p className="font-semibold">{fill(t.totals, { registrations: regs.length, people: regs.reduce((n, r) => n + r.people, 0) })}</p>
      {regs.length > 0 && totals.length > 1 && <ul className="grid gap-1 text-sm">{totals.map((x) => <li key={x.key}>{fill(t.perDay, { day: x.key === SINGLE_DAY ? t.wholeEvent : dayLabel(locale, x.date), people: x.people, entered: x.entered })}</li>)}</ul>}
      {regs.length > 0 && <div className="flex flex-wrap gap-2">
        <button type="button" className="app-button app-button--outline min-h-11" onClick={download}>{t.download}</button>
        <button type="button" className="app-button app-button--outline min-h-11" onClick={() => void load()}>{t.refresh}</button>
      </div>}
      {state.link.enabled && <details className="rounded-xl border p-3"><summary className="min-h-11 cursor-pointer font-semibold">{t.doorTitle}</summary>
        <DoorList days={days} registrations={regs} locale={locale} busyId={busyId} onToggle={(r, day, present) => void post({ action: 'checkin', registrationId: r.id, day, present }, r.id)} />
      </details>}
      {regs.length === 0 ? <p className="text-sm">{t.empty}</p> : <ul className="space-y-2">{regs.map((r) => <li key={r.id} className="min-w-0 space-y-1 rounded-xl border bg-white p-3 text-sm">
        <span className="block break-words font-semibold">{r.name} · <span className="font-mono">{r.code}</span></span>
        <span className="block">{t.kinds[r.kind as keyof typeof t.kinds] ?? r.kind} · {r.people}{r.days.length > 0 && days.length > 0 ? ` · ${r.days.map((id) => dayLabel(locale, days.find((d) => d.id === id)?.date)).filter(Boolean).join(', ')}` : ''}</span>
        {r.contact && <span className="block break-words">{r.contact}</span>}
        {r.note && <span className="block break-words italic">{r.note}</span>}
        {confirm === r.id
          ? <button type="button" disabled={busyId === r.id} className="app-button app-button--outline min-h-11" onClick={() => void post({ action: 'delete', registrationId: r.id }, r.id)}>{t.confirmRemove}</button>
          : <button type="button" className="app-button app-button--outline min-h-11" onClick={() => setConfirm(r.id)}>{t.remove}</button>}
      </li>)}</ul>}
    </div>}
  </section>;
}
