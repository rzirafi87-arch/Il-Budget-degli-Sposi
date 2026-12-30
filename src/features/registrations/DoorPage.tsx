'use client';
import { useCallback, useEffect, useState } from 'react';
import { getRegistrationCopy } from './copy';
import DoorList from './DoorList';
import type { Day, Registration } from './summary';

/** Page for the volunteers at the entrance. No account: the door link is the key. */
export default function DoorPage({ token, locale }: { token: string; locale: string }) {
  const t = getRegistrationCopy(locale);
  const [state, setState] = useState<'loading' | 'closed' | 'error' | 'ready'>('loading');
  const [title, setTitle] = useState(''), [days, setDays] = useState<Day[]>([]), [registrations, setRegistrations] = useState<Registration[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null), [error, setError] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/registrations/door/${token}`, { cache: 'no-store' });
    if (response.status === 404) { setState('closed'); return; }
    if (!response.ok) { setState((s) => s === 'ready' ? s : 'error'); return; }
    const body = await response.json() as { event: { celebrantName: string; eventName: string | null; days: Day[] }; registrations: Registration[] };
    setTitle(body.event.celebrantName || body.event.eventName || ''); setDays(body.event.days); setRegistrations(body.registrations); setState('ready');
  }, [token]);
  useEffect(() => { void load().catch(() => setState('error')); }, [load]);

  async function toggle(r: Registration, day: string, present: boolean) {
    setBusyId(r.id); setError(false);
    try {
      const response = await fetch(`/api/registrations/door/${token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ registrationId: r.id, day, present }) });
      if (response.status === 404) { const body = await response.json().catch(() => ({})); if (body.error === 'LINK_CLOSED') { setState('closed'); return; } }
      if (!response.ok) { setError(true); return; }
      const body = await response.json() as { checkin: { id: string; checkedIn: string[] } };
      setRegistrations((list) => list.map((x) => x.id === body.checkin.id ? { ...x, checkedIn: body.checkin.checkedIn } : x));
    } catch { setError(true); } finally { setBusyId(null); }
  }

  if (state === 'loading') return <p role="status" className="mx-auto max-w-xl">{t.loading}</p>;
  if (state === 'closed') return <p role="alert" className="mx-auto max-w-xl">{t.closed}</p>;
  if (state === 'error') return <p role="alert" className="mx-auto max-w-xl">{t.readError}</p>;
  return <article className="mx-auto max-w-xl space-y-4">
    <header className="space-y-1 rounded-2xl bg-sage-50 p-4"><h1 className="text-2xl font-semibold">{t.doorTitle}</h1>{title && <p className="break-words">{title}</p>}<p className="text-sm">{t.doorPrivacy}</p></header>
    {error && <p role="alert" className="font-semibold text-red-700">{t.checkinError}</p>}
    <DoorList days={days} registrations={registrations} locale={locale} busyId={busyId} onToggle={(r, day, present) => void toggle(r, day, present)} />
    <button type="button" className="app-button app-button--outline min-h-11" onClick={() => void load()}>{t.refresh}</button>
  </article>;
}
