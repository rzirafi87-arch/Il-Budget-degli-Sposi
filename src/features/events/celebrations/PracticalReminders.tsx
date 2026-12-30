'use client';
import type { CelebrationPlan } from './model';
import { practicalCopyFor, practicalReminders, practicalWarnings } from './practical';

/** Read-only permits, deadlines and warnings for the event type; nothing here is saved. */
export default function PracticalReminders({ plan, locale }: { plan: CelebrationPlan; locale: string }) {
  const items = practicalReminders(plan, locale), notes = practicalWarnings(plan.eventType, locale);
  if (!items.length && !notes.length) return null;
  const t = practicalCopyFor(locale);
  const format = (day: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`));
  return <section className="grid min-w-0 gap-3" aria-label={t.title}><h2>{t.title}</h2><p className="text-sm">{t.hint}</p>
    {items.length > 0 && <ul className="grid gap-2">{items.map(item => <li key={item.id} className="min-w-0 break-words rounded-xl border p-3">{item.text}<small className="block">{item.due ? format(item.due) : t.noDate}</small></li>)}</ul>}
    {notes.length > 0 && <div className="grid gap-2" role="note"><h3 className="font-semibold">{t.warnings}</h3><ul className="grid list-disc gap-1 pl-5">{notes.map(n => <li key={n.id} className="break-words">{n.text}</li>)}</ul></div>}
  </section>;
}
