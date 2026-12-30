/** Pure helpers shared by the sign-up, entrance and organiser views. */
export type Day = { id: string; date: string; open: string; close: string };
export type Registration = { id: string; code: string; name: string; kind: string; people: number; days: string[]; checkedIn: string[]; contact?: string; note?: string; createdAt?: string };
export const SINGLE_DAY = 'event';

export const dayKeys = (days: readonly Day[]) => days.length ? days.map(d => d.id) : [SINGLE_DAY];
/** Registrations without chosen days count for every day. */
export const registeredFor = (r: Registration, day: string) => day === SINGLE_DAY || r.days.length === 0 || r.days.includes(day);

export function dayLabel(locale: string, date: string | null | undefined) {
  return date ? new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)) : '';
}

/** People registered and people entered, for each day (one row for a single-day event). */
export function dayTotals(days: readonly Day[], registrations: readonly Registration[]) {
  return dayKeys(days).map(key => {
    const list = registrations.filter(r => registeredFor(r, key));
    return { key, date: days.find(d => d.id === key)?.date ?? null, registrations: list.length, people: list.reduce((n, r) => n + r.people, 0),
      entered: registrations.filter(r => r.checkedIn.includes(key)).reduce((n, r) => n + r.people, 0) };
  });
}

/** Matches a search on name or code, ignoring case and accents. */
export function matches(r: Registration, query: string) {
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const q = norm(query);
  return !q || norm(r.name).includes(q) || r.code.toLowerCase() === q.replace(/\s/g, '');
}

/** CSV with a leading apostrophe on cells that a spreadsheet would read as a formula. */
export function registrationsCsv(registrations: readonly Registration[], days: readonly Day[], header: readonly string[], kindLabel: (k: string) => string, locale: string) {
  const cell = (v: string | number) => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const label = (id: string) => id === SINGLE_DAY ? '✓' : dayLabel(locale, days.find(d => d.id === id)?.date);
  const rows = registrations.map(r => [r.code, r.name, kindLabel(r.kind), r.people, r.days.map(label).join(' / '), r.checkedIn.map(label).join(' / '), r.contact ?? '', r.note ?? ''].map(cell).join(';'));
  return '\uFEFF' + [header.map(cell).join(';'), ...rows].join('\r\n');
}
