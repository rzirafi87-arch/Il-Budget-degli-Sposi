'use client';
import { useState } from 'react';
import { fill, getRegistrationCopy } from './copy';
import { dayKeys, dayLabel, dayTotals, matches, registeredFor, SINGLE_DAY, type Day, type Registration } from './summary';

/** Entrance list: pick the day, search a name or code, mark who comes in. Used by the door page and the organiser. */
export default function DoorList({ days, registrations, locale, busyId, onToggle }: {
  days: Day[]; registrations: Registration[]; locale: string; busyId: string | null; onToggle: (r: Registration, day: string, present: boolean) => void;
}) {
  const t = getRegistrationCopy(locale);
  const keys = dayKeys(days);
  const todayKey = days.find((d) => d.date === new Date().toISOString().slice(0, 10))?.id;
  const [day, setDay] = useState(todayKey ?? keys[0]), [query, setQuery] = useState('');
  const current = keys.includes(day) ? day : keys[0];
  const totals = dayTotals(days, registrations).find((x) => x.key === current);
  const list = registrations.filter((r) => matches(r, query))
    .sort((a, b) => Number(registeredFor(b, current)) - Number(registeredFor(a, current)) || a.name.localeCompare(b.name, locale));
  const label = (key: string) => key === SINGLE_DAY ? t.wholeEvent : dayLabel(locale, days.find((d) => d.id === key)?.date);
  return <div className="space-y-3">
    {keys.length > 1 && <label className="grid gap-1">{t.day}<select className="app-input min-h-11" value={current} onChange={(e) => setDay(e.target.value)}>{keys.map((k) => <option key={k} value={k}>{label(k)}</option>)}</select></label>}
    {totals && <p className="font-semibold" role="status">{fill(t.counts, { entered: totals.entered, people: totals.people, registrations: totals.registrations })}</p>}
    <label className="grid gap-1">{t.search}<input className="app-input min-h-11" type="search" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
    {registrations.length === 0 ? <p className="text-sm">{t.empty}</p> : list.length === 0 ? <p className="text-sm">{t.noResults}</p> :
      <ul className="space-y-2">{list.map((r) => { const inside = r.checkedIn.includes(current); return <li key={r.id} className={`flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${inside ? 'bg-sage-50' : 'bg-white'}`}>
        <span className="min-w-0 break-words"><span className="block font-semibold">{r.name}</span>
          <span className="block text-sm"><span className="font-mono">{r.code}</span> · {t.kinds[r.kind as keyof typeof t.kinds] ?? r.kind} · {r.people}{!registeredFor(r, current) ? ` · ${t.otherDays}` : ''}</span></span>
        <button type="button" disabled={busyId === r.id} aria-pressed={inside} className={`app-button min-h-11 ${inside ? 'app-button--outline' : 'app-button--primary'}`} onClick={() => onToggle(r, current, !inside)}>{inside ? `✓ ${t.entered} · ${t.undo}` : t.markEntered}</button>
      </li>; })}</ul>}
  </div>;
}
