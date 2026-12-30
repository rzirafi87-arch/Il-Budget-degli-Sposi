'use client';
import { useEffect, useState } from 'react';
import { getCelebrationCopy } from '@/features/events/celebrations/copy';
import { isCelebrationType } from '@/features/events/celebrations/model';
import { fill, getRegistrationCopy } from './copy';
import { dayLabel, type Day } from './summary';

type Info = { eventType: string; eventName: string | null; celebrantName: string; eventDate: string | null; startTime: string; venue: string; address: string; replyContact: string; days: Day[] };
type Form = { name: string; kind: 'visitor' | 'exhibitor' | 'performer' | 'group' | 'other'; people: number; days: string[]; contact: string; note: string };
const empty = (): Form => ({ name: '', kind: 'visitor', people: 1, days: [], contact: '', note: '' });

/** Public sign-up page of an organised event. No account needed; the answer is a code to show at the entrance. */
export default function RegistrationPage({ token, locale }: { token: string; locale: string }) {
  const t = getRegistrationCopy(locale);
  const [info, setInfo] = useState<Info | null>(null), [state, setState] = useState<'loading' | 'closed' | 'error' | 'ready'>('loading');
  const [form, setForm] = useState<Form>(empty), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [done, setDone] = useState<{ name: string; code: string } | null>(null);

  useEffect(() => {
    fetch(`/api/registrations/${token}`, { cache: 'no-store' }).then(async (response) => {
      if (response.status === 404) { setState('closed'); return; }
      if (!response.ok) { setState('error'); return; }
      const body = await response.json() as { event: Info };
      setInfo(body.event); setState('ready');
      if (body.event.days.length === 1) setForm((f) => ({ ...f, days: [body.event.days[0].id] }));
    }).catch(() => setState('error'));
  }, [token]);

  if (state === 'loading') return <p role="status" className="mx-auto max-w-xl">{t.loading}</p>;
  if (state === 'closed') return <p role="alert" className="mx-auto max-w-xl">{t.closed}</p>;
  if (state === 'error' || !info) return <p role="alert" className="mx-auto max-w-xl">{t.readError}</p>;

  const typeLabel = isCelebrationType(info.eventType) ? getCelebrationCopy(locale, info.eventType)[info.eventType] : (info.eventName || '');
  const title = info.celebrantName || info.eventName || typeLabel;
  const longDate = (d: string) => new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
  const place = [info.venue, info.address].filter(Boolean).join(', ');
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    const body = { ...form, name: form.name.trim(), contact: form.contact.trim(), note: form.note.trim() };
    if (!body.name || body.people < 1) { setError(t.invalid); return; }
    if (info!.days.length > 1 && body.days.length === 0) { setError(t.chooseDay); return; }
    setBusy(true);
    try {
      const response = await fetch(`/api/registrations/${token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ registration: body }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setError(result.error === 'REGISTRATION_LIMIT_REACHED' ? t.limit : result.error === 'INVALID_REGISTRATION' ? t.invalid : result.error === 'LINK_CLOSED' ? t.closed : t.saveError); return; }
      setDone({ name: body.name, code: result.registration.code as string });
      setForm(empty());
    } catch { setError(t.saveError); } finally { setBusy(false); }
  }

  return <article className="mx-auto max-w-xl space-y-5">
    <header className="space-y-2 rounded-2xl bg-sage-50 p-5">
      <p className="text-sm font-semibold uppercase tracking-wide">{t.signUpFor} · {typeLabel}</p>
      <h1 className="break-words text-3xl font-serif">{title}</h1>
      {info.days.length === 0 && info.eventDate && <p><span className="font-semibold">{t.when}:</span> {longDate(info.eventDate)}{info.startTime ? `, ${info.startTime}` : ''}</p>}
      {info.days.length > 0 && <div><p className="font-semibold">{t.days}:</p><ul>{info.days.map((d) => <li key={d.id}>{longDate(d.date)}{d.open ? `, ${d.open}${d.close ? `–${d.close}` : ''}` : ''}</li>)}</ul></div>}
      {place && <p className="break-words"><span className="font-semibold">{t.where}:</span> {place} · <a className="underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`}>{t.map}</a></p>}
    </header>
    {done && <div role="status" className="space-y-2 rounded-2xl border-2 bg-white p-5 text-center">
      <p className="font-semibold">{fill(t.thanks, { name: done.name, code: done.code })}</p>
      <p className="font-mono text-4xl font-bold tracking-widest">{done.code}</p>
      <p className="text-sm">{t.screenshot}</p>
      <button type="button" className="app-button app-button--outline min-h-11" onClick={() => setDone(null)}>{t.another}</button>
    </div>}
    {!done && <form onSubmit={submit} className="space-y-3 rounded-2xl border p-5" aria-labelledby="registration-form-title" noValidate>
      <h2 id="registration-form-title" className="text-xl font-semibold">{t.formTitle}</h2>
      <label className="grid gap-1">{t.name}<input className="app-input min-h-11" required maxLength={120} autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
      <label className="grid gap-1">{t.kind}<select className="app-input min-h-11" value={form.kind} onChange={(e) => set('kind', e.target.value as Form['kind'])}>{(Object.keys(t.kinds) as Form['kind'][]).map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}</select></label>
      <label className="grid gap-1">{t.people}<input className="app-input min-h-11" type="number" inputMode="numeric" min={1} max={50} value={form.people} onChange={(e) => set('people', Math.max(1, Math.min(50, Math.trunc(Number(e.target.value) || 1))))} /></label>
      {info.days.length > 1 && <fieldset className="grid gap-2"><legend className="mb-1">{t.chooseDays}</legend>
        {info.days.map((d) => <label key={d.id} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={form.days.includes(d.id)} onChange={(e) => set('days', e.target.checked ? [...form.days, d.id] : form.days.filter((x) => x !== d.id))} />{dayLabel(locale, d.date)}</label>)}
      </fieldset>}
      <label className="grid gap-1">{t.contactField}<input className="app-input min-h-11" maxLength={120} autoComplete="tel" value={form.contact} onChange={(e) => set('contact', e.target.value)} /></label>
      <label className="grid gap-1">{t.note}<textarea className="app-input min-h-20" maxLength={300} value={form.note} onChange={(e) => set('note', e.target.value)} /></label>
      <p className="text-sm">{t.privacy}</p>
      {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="app-button app-button--primary min-h-11 w-full">{busy ? t.sending : t.send}</button>
    </form>}
    {info.replyContact && <p className="break-words text-sm">{fill(t.contact, { contact: info.replyContact })}</p>}
    <p className="text-center text-xs"><a className="underline" href={`/${locale}`}>{t.poweredBy}</a></p>
  </article>;
}
