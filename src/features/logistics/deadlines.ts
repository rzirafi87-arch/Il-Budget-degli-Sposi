/**
 * Wedding schedule ("scadenziario del matrimonio"), Rocco, 1 January 2027.
 * Every deadline of the wedding in one list, in date order, counted from the wedding date:
 *  - paperwork for the chosen rite (church or Comune), with the windows the rules impose
 *    (civil banns valid 180 days; church and civil certificates valid 6 months),
 *  - practical permits (music rights, fireworks, drone) and the guest shuttles,
 *  - supplier payments already saved in the budget (payment reminders),
 *  - timeline tasks still open,
 *  - the couple's own deadlines.
 * Saved in public.event_logistics.deadlines (rite, options, items done, own deadlines)
 * through /api/my/logistics/deadlines. The paperwork follows Italian rules:
 * art. 93-99 c.c. (banns displayed 8 days, wedding from the 4th day after, valid 180 days,
 * 16 euro revenue stamp); Archdiocese of Milan instructions to engaged couples (2024):
 * talk to the parish priest 6-8 months before, documents valid 6 months, church banns 8 days
 * with two Sundays, nulla osta 3 days after the civil banns, transcription within 5 days.
 * Rules and offices differ from place to place: the page always says to check with them.
 */

export type Rite = 'civil' | 'religious';
export type DeadlineFlag = 'otherDiocese' | 'fireworks' | 'drone';
export type DeadlineKey =
  | 'rParish' | 'rCourse' | 'rCertificates' | 'rCivilCert' | 'rFreeState' | 'rExam' | 'rBanns' | 'rCivilBanns' | 'rNullaOsta' | 'rCuria' | 'rTranscript'
  | 'cBook' | 'cBanns' | 'cWitnesses' | 'cFee' | 'cExtract'
  | 'xIds' | 'xProperty' | 'xSiae' | 'xFireworks' | 'xDrone'
  | 'sBook' | 'sGuests' | 'sDriver';

export type Template = {
  key: DeadlineKey;
  /** Days from the wedding: negative before, positive after. */
  offset: number;
  /** Not before this many days from the wedding (documents that expire). */
  notBefore?: number;
  rite?: Rite;
  flag?: DeadlineFlag;
  shuttles?: true;
  group: 'paperwork' | 'practical' | 'shuttles';
};

export const templates: readonly Template[] = [
  { key: 'rParish', offset: -240, rite: 'religious', group: 'paperwork' },
  { key: 'rCourse', offset: -180, rite: 'religious', group: 'paperwork' },
  { key: 'rCertificates', offset: -120, notBefore: -180, rite: 'religious', group: 'paperwork' },
  { key: 'rCivilCert', offset: -120, notBefore: -180, rite: 'religious', group: 'paperwork' },
  { key: 'rFreeState', offset: -120, rite: 'religious', flag: 'otherDiocese', group: 'paperwork' },
  { key: 'rExam', offset: -90, rite: 'religious', group: 'paperwork' },
  { key: 'rBanns', offset: -75, rite: 'religious', group: 'paperwork' },
  { key: 'rCivilBanns', offset: -45, notBefore: -170, rite: 'religious', group: 'paperwork' },
  { key: 'rNullaOsta', offset: -21, rite: 'religious', group: 'paperwork' },
  { key: 'rCuria', offset: -14, rite: 'religious', flag: 'otherDiocese', group: 'paperwork' },
  { key: 'rTranscript', offset: 15, rite: 'religious', group: 'paperwork' },
  { key: 'cBook', offset: -300, rite: 'civil', group: 'paperwork' },
  { key: 'cBanns', offset: -30, notBefore: -170, rite: 'civil', group: 'paperwork' },
  { key: 'cWitnesses', offset: -30, rite: 'civil', group: 'paperwork' },
  { key: 'cFee', offset: -30, rite: 'civil', group: 'paperwork' },
  { key: 'cExtract', offset: 30, rite: 'civil', group: 'paperwork' },
  { key: 'xIds', offset: -60, group: 'practical' },
  { key: 'xProperty', offset: -30, group: 'practical' },
  { key: 'xSiae', offset: -30, group: 'practical' },
  { key: 'xFireworks', offset: -45, flag: 'fireworks', group: 'practical' },
  { key: 'xDrone', offset: -30, flag: 'drone', group: 'practical' },
  { key: 'sBook', offset: -120, shuttles: true, group: 'shuttles' },
  { key: 'sGuests', offset: -14, shuttles: true, group: 'shuttles' },
  { key: 'sDriver', offset: -3, shuttles: true, group: 'shuttles' },
];
export const deadlineKeys: readonly DeadlineKey[] = templates.map((t) => t.key);
export const flags: readonly DeadlineFlag[] = ['otherDiocese', 'fireworks', 'drone'];

export type CustomDeadline = { id: string; label: string; due: string; done: boolean };
export type DeadlinePlan = {
  version: 1;
  /** Chosen on this page; null = follow the rite saved in the wedding card. */
  rite: Rite | null;
  flags: DeadlineFlag[];
  done: DeadlineKey[];
  custom: CustomDeadline[];
};

export function emptyDeadlinePlan(): DeadlinePlan {
  return { version: 1, rite: null, flags: [], done: [], custom: [] };
}

export class DeadlinePlanError extends Error {
  constructor(readonly code: 'INVALID_DEADLINE_PLAN') {
    super(code);
  }
}

const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function isDay(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function fail(): never {
  throw new DeadlinePlanError('INVALID_DEADLINE_PLAN');
}

function uniqueOf<T extends string>(v: unknown, list: readonly T[]): T[] {
  if (!Array.isArray(v) || v.length > list.length) fail();
  const out = new Set<T>();
  for (const x of v) {
    if (typeof x !== 'string' || !(list as readonly string[]).includes(x)) fail();
    out.add(x as T);
  }
  return [...out];
}

export function parseDeadlinePlan(input: unknown): DeadlinePlan {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail();
  const p = input as Record<string, unknown>;
  if (p.rite !== null && p.rite !== 'civil' && p.rite !== 'religious') fail();
  if (!Array.isArray(p.custom) || p.custom.length > 100) fail();
  const ids = new Set<string>();
  const custom = p.custom.map((raw): CustomDeadline => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail();
    const c = raw as Record<string, unknown>;
    if (typeof c.id !== 'string' || !ID.test(c.id) || ids.has(c.id)) fail();
    ids.add(c.id);
    if (typeof c.label !== 'string' || c.label.length > 200 || CONTROL.test(c.label)) fail();
    if (!isDay(c.due) || typeof c.done !== 'boolean') fail();
    return { id: c.id, label: c.label.trim(), due: c.due, done: c.done };
  });
  return { version: 1, rite: p.rite as Rite | null, flags: uniqueOf(p.flags, flags), done: uniqueOf(p.done, deadlineKeys), custom };
}

export function storedDeadlinePlan(value: unknown): DeadlinePlan | null {
  if (!value || typeof value !== 'object' || Object.keys(value as object).length === 0) return null;
  try {
    return parseDeadlinePlan(value);
  } catch {
    return emptyDeadlinePlan();
  }
}

export function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export type Source = 'template' | 'payment' | 'task' | 'custom';
export type Status = 'done' | 'overdue' | 'soon' | 'later' | 'notYet';
export type ScheduleItem = {
  id: string;
  source: Source;
  key?: DeadlineKey;
  group: Template['group'] | 'payment' | 'task' | 'custom';
  label?: string;
  due: string;
  notBefore: string | null;
  done: boolean;
  status: Status;
  amount?: number;
};

/** A supplier payment already saved in the budget (public.payment_reminders). */
export type PaymentInput = { id: string; label: string; amount: number; dueDate: string; isPaid: boolean };
/** An open timeline task, with the days before the wedding it is planned for. */
export type TaskInput = { id: string; label: string; daysBefore: number; completed: boolean };

export const SOON_DAYS = 30;

export function statusOf(due: string, notBefore: string | null, done: boolean, today: string): Status {
  if (done) return 'done';
  if (due < today) return 'overdue';
  if (notBefore && today < notBefore) return 'notYet';
  return due <= addDays(today, SOON_DAYS) ? 'soon' : 'later';
}

/** Rite used for the paperwork: the one chosen here, else the wedding card's, else none (both shown as choice). */
export function effectiveRite(plan: DeadlinePlan, cardRite: string | null | undefined): Rite | null {
  if (plan.rite) return plan.rite;
  return cardRite === 'civil' || cardRite === 'religious' ? cardRite : null;
}

/** Every deadline of the wedding in date order. Without a wedding date nothing can be counted. */
export function buildSchedule(input: {
  plan: DeadlinePlan;
  weddingDate: string | null;
  cardRite?: string | null;
  hasShuttles: boolean;
  payments?: PaymentInput[];
  tasks?: TaskInput[];
  today: string;
}): ScheduleItem[] {
  const { plan, today } = input;
  const items: ScheduleItem[] = [];
  const wedding = input.weddingDate && isDay(input.weddingDate.slice(0, 10)) ? input.weddingDate.slice(0, 10) : null;
  const rite = effectiveRite(plan, input.cardRite);
  if (wedding) {
    for (const t of templates) {
      if (t.rite && t.rite !== rite) continue;
      if (t.flag && !plan.flags.includes(t.flag)) continue;
      if (t.shuttles && !input.hasShuttles) continue;
      const due = addDays(wedding, t.offset);
      const notBefore = t.notBefore === undefined ? null : addDays(wedding, t.notBefore);
      const done = plan.done.includes(t.key);
      items.push({ id: `tpl:${t.key}`, source: 'template', key: t.key, group: t.group, due, notBefore, done, status: statusOf(due, notBefore, done, today) });
    }
    for (const task of input.tasks ?? []) {
      if (task.completed) continue;
      const due = addDays(wedding, -Math.max(0, Math.round(task.daysBefore)));
      items.push({ id: `task:${task.id}`, source: 'task', group: 'task', label: task.label, due, notBefore: null, done: false, status: statusOf(due, null, false, today) });
    }
  }
  for (const p of input.payments ?? []) {
    if (!isDay(p.dueDate)) continue;
    items.push({ id: `pay:${p.id}`, source: 'payment', group: 'payment', label: p.label, amount: p.amount, due: p.dueDate, notBefore: null, done: p.isPaid, status: statusOf(p.dueDate, null, p.isPaid, today) });
  }
  for (const c of plan.custom) {
    items.push({ id: `own:${c.id}`, source: 'custom', group: 'custom', label: c.label, due: c.due, notBefore: null, done: c.done, status: statusOf(c.due, null, c.done, today) });
  }
  const order: Record<Status, number> = { overdue: 0, soon: 1, notYet: 2, later: 2, done: 3 };
  return items.sort((a, b) => order[a.status] - order[b.status] || a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
}

export type ScheduleCounts = Record<Status, number> & { total: number; paymentsDue: number };
export function scheduleCounts(items: ScheduleItem[]): ScheduleCounts {
  const counts: ScheduleCounts = { done: 0, overdue: 0, soon: 0, later: 0, notYet: 0, total: items.length, paymentsDue: 0 };
  for (const i of items) {
    counts[i.status] += 1;
    if (i.source === 'payment' && !i.done) counts.paymentsDue += i.amount ?? 0;
  }
  counts.paymentsDue = Math.round(counts.paymentsDue * 100) / 100;
  return counts;
}

/** Calendar file (.ics) with the open deadlines, one all-day event each. */
export function scheduleIcs(items: { id: string; title: string; due: string }[], stamp: string): string {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const compact = (d: string) => d.replace(/-/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ILMIOBUDGET//Scadenziario//IT', 'CALSCALE:GREGORIAN'];
  for (const i of items) {
    lines.push('BEGIN:VEVENT', `UID:${i.id.replace(/[^A-Za-z0-9:_-]/g, '')}@ilmiobudget`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(i.due)}`, `DTEND;VALUE=DATE:${compact(addDays(i.due, 1))}`, `SUMMARY:${esc(i.title)}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
