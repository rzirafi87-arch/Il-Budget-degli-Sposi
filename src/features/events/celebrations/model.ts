/** Editorial implementation proposal: no approval or public activation implied.
 * Birthday references: docs/events/birthday/Compleanno_{Revisione.docx,Testi_e_budget.xlsx}.
 * Fifty references: docs/events/fifty/Festa_dei_50_anni.html.
 * Data belongs to one authoritative event; this module never selects or persists events.
 */
export const celebrationEditorialStatus = 'proposal_pending_review' as const;
import { getCeremonyCopy, isCeremonyType } from './ceremonyCopy';
import { getAnniversaryCopy } from './anniversaryCopy';
import { getNewEventCopy, isNewEventType, newEventDefinitions, newEventTypes } from './newEventsCopy';
import { parseDetails, type CelebrationDetails } from './details';
import { editorialTasksFor, editorialText, isKnownTaskId, legacyTaskId } from './editorial';
export const celebrationTypes = ['birthday', 'eighteenth', 'fifty', 'bachelor-party', 'bachelorette-party', 'graduation', 'communion', 'confirmation', 'baptism', 'anniversary', ...newEventTypes] as const;
export type CelebrationType = typeof celebrationTypes[number];

/** Groups for the "Which celebration?" menu, so the long list stays readable on a phone. */
export const celebrationTypeGroups = [
  { id: 'private', types: ['birthday', 'eighteenth', 'fifty', 'anniversary', 'bachelor-party', 'bachelorette-party', 'friends-trip', 'engagement-party', 'proposal', 'gender-reveal', 'baby-shower', 'retirement', 'quinceanera'] },
  { id: 'ceremonies', types: ['baptism', 'communion', 'confirmation', 'graduation', 'bar-mitzvah'] },
  { id: 'organized', types: ['corporate', 'charity-gala', 'club-night', 'concert', 'fair', 'historical-reenactment', 'municipal-event', 'food-festival'] },
] as const satisfies readonly { id: string; types: readonly CelebrationType[] }[];
export function isCelebrationType(value: unknown): value is CelebrationType {
  return typeof value === 'string' && (celebrationTypes as readonly string[]).includes(value);
}
export function isPreweddingType(value: unknown): value is 'bachelor-party' | 'bachelorette-party' {
  return value === 'bachelor-party' || value === 'bachelorette-party';
}
export type CelebrationLocale = 'it' | 'en' | 'fr' | 'es' | 'de';
export type CelebrationPlan = {
  version: 1;
  eventType: CelebrationType;
  role: 'celebrant' | 'organizer';
  scenario: 'home' | 'restaurant' | 'hall' | 'day-out' | 'weekend' | 'toast' | 'dinner' | 'ceremony' | 'lunch' | 'aperitif' | 'family' | 'vows' | 'undecided';
  celebrantName: string;
  age: number | null;
  eventDate: string | null;
  startTime: string;
  venue: string;
  address: string;
  replyBy: string | null;
  replyContact: string;
  theme: string;
  privateNotes: string;
  programme: { id: string; title: string; at: string }[];
  completed: Record<string, boolean>;
  /** Optional event-specific details (see details.ts); absent in plans saved before. */
  details?: CelebrationDetails;
  /** Further ways of celebrating chosen besides `scenario` (e.g. a toast and then a dinner). Absent when only one is chosen. */
  moreScenarios?: Exclude<CelebrationPlan['scenario'], 'undecided'>[];
};
export type CelebrationScenario = Exclude<CelebrationPlan['scenario'], 'undecided'>;
/** Every way of celebrating the plan has chosen, first the main one; empty while undecided. */
export function chosenScenarios(plan: Pick<CelebrationPlan, 'scenario' | 'moreScenarios'>): CelebrationScenario[] {
  return plan.scenario === 'undecided' ? [] : [plan.scenario, ...(plan.moreScenarios ?? [])];
}
/** Plan fields for a set of chosen ways: the first is the main one, the key for the rest is left out when there are none. */
export function scenarioFields(chosen: readonly CelebrationScenario[]): Pick<CelebrationPlan, 'scenario' | 'moreScenarios'> {
  const unique = chosen.filter((value, index) => chosen.indexOf(value) === index);
  return unique.length > 1 ? { scenario: unique[0], moreScenarios: unique.slice(1) } : { scenario: unique[0] ?? 'undecided', moreScenarios: undefined };
}
export function celebrationScenarios(type: CelebrationType): readonly CelebrationPlan['scenario'][] {
  if (type === 'graduation') return ['undecided', 'toast', 'dinner', 'hall'];
  if (type === 'communion') return ['undecided', 'home', 'restaurant'];
  if (type === 'confirmation') return ['undecided', 'ceremony', 'lunch', 'aperitif'];
  if (type === 'anniversary') return ['undecided', 'dinner', 'family', 'vows'];
  if (isNewEventType(type)) return ['undecided', ...newEventDefinitions[type].scenarios];
  return isPreweddingType(type) ? ['undecided', 'restaurant', 'day-out', 'weekend'] : ['undecided', 'home', 'restaurant', 'hall'];
}
export function emptyCelebrationPlan(eventType: CelebrationType): CelebrationPlan {
  return { version: 1, eventType, role: 'celebrant', scenario: 'undecided', celebrantName: '',
    age: eventType === 'fifty' ? 50 : eventType === 'eighteenth' ? 18 : null, eventDate: null, startTime: '', venue: '', address: '',
    replyBy: null, replyContact: '', theme: '', privateNotes: '', programme: [], completed: {} };
}
export function validCelebrationDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
const validTime = (value: unknown): value is string => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const taskDefinitions = [
  ['prepare', -30], ['invite', -21], ['replies', -7], ['final', -2], ['party', 0], ['close', 1],
] as const;
export type CelebrationTaskId = typeof taskDefinitions[number][0];
export function parseCelebrationPlan(value: unknown): { ok: true; plan: CelebrationPlan } | { ok: false; error: string } {
  const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
  if (!object(value)) return fail('PLAN_INVALID');
  const keys = Object.keys(emptyCelebrationPlan('birthday'));
  if (Object.keys(value).some(key => !keys.includes(key) && key !== 'details' && key !== 'moreScenarios') || keys.some(key => !Object.hasOwn(value, key))) return fail('PLAN_FIELDS_INVALID');
  if (value.version !== 1 || !isCelebrationType(value.eventType)) return fail('EVENT_TYPE_INVALID');
  if (!['celebrant', 'organizer'].includes(value.role as string)) return fail('ROLE_INVALID');
  if (!celebrationScenarios(value.eventType).includes(value.scenario as CelebrationPlan['scenario'])) return fail('SCENARIO_INVALID');
  if (Object.hasOwn(value, 'moreScenarios')) {
    const more = value.moreScenarios;
    const allowed = celebrationScenarios(value.eventType);
    if (!Array.isArray(more) || more.length < 1 || more.length > 3 || value.scenario === 'undecided'
      || more.some((item, index) => item === 'undecided' || item === value.scenario || !allowed.includes(item) || more.indexOf(item) !== index)) return fail('SCENARIO_INVALID');
  }
  const limits = { celebrantName: 120, venue: 200, address: 300, replyContact: 200, theme: 120, privateNotes: 4000 };
  for (const [key, limit] of Object.entries(limits)) {
    const field = value[key];
    if (typeof field !== 'string' || field.length > limit || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(field)) return fail('TEXT_INVALID');
    if (key !== 'privateNotes' && /[\r\n]/.test(field)) return fail('TEXT_INVALID');
  }
  if (value.age !== null && (typeof value.age !== 'number' || !Number.isInteger(value.age) || value.age < 0 || value.age > 130)) return fail('AGE_INVALID');
  if (value.eventType === 'fifty' && value.age !== 50) return fail('FIFTY_AGE_INVALID');
  if (value.eventType === 'eighteenth' && value.age !== 18) return fail('EIGHTEENTH_AGE_INVALID');
  if ((isPreweddingType(value.eventType) || isCeremonyType(value.eventType)) && value.age !== null) return fail('AGE_NOT_APPLICABLE');
  if (value.eventDate !== null && !validCelebrationDate(value.eventDate)) return fail('DATE_INVALID');
  if (value.replyBy !== null && !validCelebrationDate(value.replyBy)) return fail('REPLY_DATE_INVALID');
  if (typeof value.startTime !== 'string' || (value.startTime !== '' && !validTime(value.startTime))) return fail('TIME_INVALID');
  if (typeof value.replyBy === 'string' && typeof value.eventDate === 'string' && value.replyBy > value.eventDate) return fail('REPLY_AFTER_EVENT');
  if (!Array.isArray(value.programme) || value.programme.length > 40) return fail('PROGRAMME_INVALID');
  const ids = new Set<string>();
  for (const item of value.programme) {
    if (!object(item) || Object.keys(item).sort().join(',') !== 'at,id,title') return fail('PROGRAMME_INVALID');
    if (typeof item.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(item.id) || ids.has(item.id)) return fail('PROGRAMME_ID_INVALID');
    ids.add(item.id);
    if (typeof item.title !== 'string' || !item.title.trim() || item.title.length > 160 || /[\r\n\u0000-\u001F\u007F]/.test(item.title)) return fail('PROGRAMME_TITLE_INVALID');
    if (typeof item.at !== 'string' || item.at.length !== 16 || !validCelebrationDate(item.at.slice(0, 10)) || item.at[10] !== 'T' || !validTime(item.at.slice(11))) return fail('PROGRAMME_DATE_INVALID');
    if (value.eventDate && item.at < `${value.eventDate}T${value.startTime || '00:00'}`) return fail('PROGRAMME_BEFORE_EVENT');
  }
  const completed = value.completed;
  if (!object(completed) || Object.keys(completed).length > 80 || Object.keys(completed).some(key => !isKnownTaskId(value.eventType as CelebrationType, key) || typeof completed[key] !== 'boolean')) return fail('CHECKLIST_INVALID');
  let details: CelebrationDetails | undefined;
  if (Object.hasOwn(value, 'details')) { details = parseDetails(value.eventType as CelebrationType, value.details) ?? undefined; if (!details) return fail('DETAILS_INVALID'); }
  // Reconstruct nested containers; no shared references with caller input.
  const plan = { ...value, programme: value.programme.map(item => ({ ...item })), completed: { ...completed }, ...(details ? { details } : {}),
    ...(Array.isArray(value.moreScenarios) ? { moreScenarios: [...value.moreScenarios] } : {}) } as CelebrationPlan;
  return { ok: true, plan };
}
export function celebrationDue(day: string | null, offset: number): string | null {
  if (!validCelebrationDate(day) || !Number.isInteger(offset) || Math.abs(offset) > 36600) return null;
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  const result = date.toISOString().slice(0, 10);
  return validCelebrationDate(result) ? result : null;
}
export type CelebrationTask = { id: string; offset: number | null; due: string | null; titleKey: string; label: string | null; completed: boolean };
/**
 * Event types with an editorial package use its checklist (stable ids such as
 * "communion.task.01", scenario conditions, relative due dates; "manual" tasks have no
 * computed date). Birthday and fifty keep the six standard tasks.
 */
export function celebrationChecklist(plan: CelebrationPlan, locale = 'it'): CelebrationTask[] {
  const editorial = editorialTasksFor(plan.eventType, plan.scenario, plan.moreScenarios);
  if (editorial) return editorial.map(task => {
    const legacy = legacyTaskId(task.id);
    // Graduation tasks anchored to the ceremony count from the proclamation date when it is set.
    const anchor = task.anchor === 'ceremony' && plan.details?.proclamation?.date ? plan.details.proclamation.date : plan.eventDate;
    return { id: task.id, offset: task.offset, due: task.offset === null ? null : celebrationDue(anchor, task.offset), titleKey: '', label: editorialText(task.label, locale),
      completed: plan.completed[task.id] ?? (legacy ? plan.completed[legacy] === true : false) };
  });
  return taskDefinitions.map(([id, offset]) => ({ id, offset, due: celebrationDue(plan.eventDate, offset), label: null,
    titleKey: `${plan.eventType}.tasks.${id}${['prepare', 'final'].includes(id) && plan.scenario !== 'undecided' ? `.${plan.scenario}` : ''}`,
    completed: plan.completed[id] === true }));
}
/** Ticking an editorial task also clears its legacy key, so an old tick cannot override the new choice. */
export function toggleCelebrationTask(plan: CelebrationPlan, taskId: string, done: boolean): CelebrationPlan['completed'] {
  const next = { ...plan.completed, [taskId]: done };
  const legacy = taskId.includes('.task.') ? legacyTaskId(taskId) : null;
  if (legacy && Object.hasOwn(next, legacy)) delete next[legacy];
  return next;
}
const wording = {
  it: { birthday: ['Festeggio il mio compleanno!', 'Festeggiamo il compleanno di'], eighteenth: ['Compio 18 anni e voglio festeggiare con te!', 'Festeggiamo i 18 anni di'], fifty: ['Compio 50 anni e mi piacerebbe festeggiare con te!', 'Festeggiamo i 50 anni di'], 'bachelor-party': ['Festeggio il mio addio al celibato: vieni anche tu!', 'Festeggiamo l’addio al celibato di'], 'bachelorette-party': ['Festeggio il mio addio al nubilato: vieni anche tu!', 'Festeggiamo l’addio al nubilato di'], at: 'alle', theme: 'Tema', reply: 'Conferma entro il' },
  en: { birthday: ['Join me for my birthday!', 'Join us for the birthday of'], eighteenth: ['I’m turning 18 and want to celebrate with you!', 'Join us for the 18th birthday of'], fifty: ['I’m turning 50 and would love to celebrate with you!', 'Join us for the 50th birthday of'], 'bachelor-party': ['Join me for my bachelor party!', 'Join us for the bachelor party of'], 'bachelorette-party': ['Join me for my bachelorette party!', 'Join us for the bachelorette party of'], at: 'at', theme: 'Theme', reply: 'Please reply by' },
  fr: { birthday: ['Je fête mon anniversaire !', 'Fêtons l’anniversaire de'], eighteenth: ['J’ai 18 ans et je veux fêter ça avec toi !', 'Fêtons les 18 ans de'], fifty: ['Je fête mes 50 ans et j’aimerais te retrouver !', 'Fêtons les 50 ans de'], 'bachelor-party': ['Fêtons mon enterrement de vie de garçon !', 'Fêtons l’enterrement de vie de garçon de'], 'bachelorette-party': ['Fêtons mon enterrement de vie de jeune fille !', 'Fêtons l’enterrement de vie de jeune fille de'], at: 'à', theme: 'Thème', reply: 'Merci de répondre avant le' },
  es: { birthday: ['¡Te invito a celebrar mi cumpleaños!', 'Celebremos el cumpleaños de'], eighteenth: ['¡Cumplo 18 años y quiero celebrarlo contigo!', 'Celebremos los 18 años de'], fifty: ['¡Cumplo 50 años y me encantaría celebrarlo contigo!', 'Celebremos los 50 años de'], 'bachelor-party': ['¡Celebra mi despedida de soltero conmigo!', 'Celebramos la despedida de soltero de'], 'bachelorette-party': ['¡Celebra mi despedida de soltera conmigo!', 'Celebramos la despedida de soltera de'], at: 'a las', theme: 'Tema', reply: 'Confirma antes del' },
  de: { birthday: ['Feiere meinen Geburtstag mit mir!', 'Wir feiern Geburtstag mit'], eighteenth: ['Ich werde 18 und will mit dir feiern!', 'Wir feiern den 18. Geburtstag mit'], fifty: ['Ich werde 50 und würde gern mit dir feiern!', 'Wir feiern den 50. Geburtstag mit'], 'bachelor-party': ['Feiere meinen Junggesellenabschied mit mir!', 'Wir feiern den Junggesellenabschied von'], 'bachelorette-party': ['Feiere meinen Junggesellinnenabschied mit mir!', 'Wir feiern den Junggesellinnenabschied von'], at: 'um', theme: 'Motto', reply: 'Bitte antworte bis' },
} as const;
export function celebrationInvitation(input: CelebrationPlan, locale: CelebrationLocale = 'it'): { ready: boolean; text: string; missing: string[] } {
  const parsed = parseCelebrationPlan(input);
  if (!parsed.ok) return { ready: false, text: '', missing: [parsed.error] };
  const plan = parsed.plan;
  const missing = ['eventDate', 'startTime', 'venue', 'replyBy', 'replyContact'].filter(key => !plan[key as keyof CelebrationPlan]);
  if (!plan.venue.trim() || !plan.replyContact.trim()) {
    if (!plan.venue.trim() && !missing.includes('venue')) missing.push('venue');
    if (!plan.replyContact.trim() && !missing.includes('replyContact')) missing.push('replyContact');
  }
  if ((plan.role === 'organizer' || plan.eventType === 'communion') && !plan.celebrantName.trim()) missing.push('celebrantName');
  if (missing.length) return { ready: false, text: '', missing };
  const lang = Object.hasOwn(wording, locale) ? locale : 'it';
  const w = wording[lang];
  const format = (day: string) => new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`));
  // Explicit whitelist: programme, completed, privateNotes and future fields never enter the message.
  return { ready: true, missing: [], text: [
    isCeremonyType(plan.eventType)
      ? getCeremonyCopy(lang)[plan.eventType].invite[plan.role === 'celebrant' ? 0 : 1].replace('{name}', plan.celebrantName.trim())
      : plan.eventType === 'anniversary'
      ? getAnniversaryCopy(lang).invite[plan.role === 'celebrant' ? 0 : 1].replace('{name}', plan.celebrantName.trim())
      : isNewEventType(plan.eventType)
      ? getNewEventCopy(lang, plan.eventType).invite[plan.role === 'celebrant' ? 0 : 1].replace('{name}', plan.celebrantName.trim())
      : plan.role === 'celebrant' ? w[plan.eventType][0] : `${w[plan.eventType][1]} ${plan.celebrantName.trim()}!`,
    `${format(plan.eventDate!)} ${w.at} ${plan.startTime}`,
    [plan.venue.trim(), plan.address.trim()].filter(Boolean).join(' · '),
    proclamationLine(plan, lang, format, w.at),
    bookingLine(plan, lang),
    plan.theme.trim() ? `${w.theme}: ${plan.theme.trim()}` : '',
    `${w.reply} ${format(plan.replyBy!)} · ${plan.replyContact.trim()}`,
  ].filter(Boolean).join('\n') };
}

const bookingLabel = { it: 'Prenotazioni', en: 'Bookings', fr: 'Réservations', es: 'Reservas', de: 'Reservierungen' } as const;
/** Club night: the booking link of the venue's own site enters the invitation; the app takes no payments. */
function bookingLine(plan: CelebrationPlan, lang: CelebrationLocale): string {
  const url = plan.eventType === 'club-night' ? plan.details?.booking?.url.trim() : '';
  return url ? `${bookingLabel[lang]}: ${url}` : '';
}
const proclamationLabel = { it: 'Proclamazione', en: 'Graduation ceremony', fr: 'Proclamation', es: 'Acto de graduación', de: 'Abschlussfeier' } as const;
/** Graduation: the proclamation has its own date, time and place; the only detail that enters the invitation. */
function proclamationLine(plan: CelebrationPlan, lang: CelebrationLocale, format: (day: string) => string, at: string): string {
  const p = plan.eventType === 'graduation' ? plan.details?.proclamation : undefined;
  if (!p?.date) return '';
  return `${proclamationLabel[lang]}: ${format(p.date)}${p.time ? ` ${at} ${p.time}` : ''}${p.place.trim() ? ` · ${p.place.trim()}` : ''}`;
}
