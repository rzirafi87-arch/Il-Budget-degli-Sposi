/**
 * Editorial checklist, programme and budget templates of docs/eventi/materiali_20261223.
 * Templates are optional: nothing here saves data. Programmes are copied into the plan
 * only after the user confirms; budget rows become quote expenses with no amount, so the
 * fictitious example amounts of the editorial package never reach a real event.
 */
import { editorialMessages, editorialPlans } from './editorialPlans.generated';
import type { EditorialLabel, EditorialPlan, EditorialScenario, EditorialTask } from './editorialTypes';
import type { CelebrationLocale, CelebrationPlan, CelebrationType } from './model';

export type { EditorialScenario, EditorialTask };
export function editorialPlanFor(type: CelebrationType): EditorialPlan | null {
  return Object.hasOwn(editorialPlans, type) ? editorialPlans[type] : null;
}
export function editorialText(label: EditorialLabel, locale: string): string {
  return label[(['it', 'en', 'fr', 'es', 'de'].includes(locale) ? locale : 'it') as CelebrationLocale];
}
/** Editorial scenario that matches the scenario chosen in the plan (first one when undecided). */
export function editorialScenarioKey(type: CelebrationType, scenario: CelebrationPlan['scenario']): string | null {
  const plan = editorialPlanFor(type);
  if (!plan) return null;
  return plan.scenarioMap[scenario] ?? plan.scenarios[0]?.key ?? null;
}
export function editorialScenario(type: CelebrationType, key: string | null): EditorialScenario | null {
  return editorialPlanFor(type)?.scenarios.find(s => s.key === key) ?? null;
}

/** The six standard checklist keys saved before the editorial checklists existed. */
export const legacyTaskIds = ['prepare', 'invite', 'replies', 'final', 'party', 'close'] as const;
const legacyFor: Record<string, string> = { guests: 'replies', reminder: 'final', day: 'party', close: 'close', prepare: 'prepare', invite: 'invite', replies: 'replies', final: 'final', party: 'party' };
/** Old completion keys stay valid: an editorial task also counts as done when its legacy key is. */
export function legacyTaskId(taskId: string): string | null {
  return legacyFor[taskId.split('.task.')[1] ?? ''] ?? null;
}
export function isKnownTaskId(type: CelebrationType, id: string): boolean {
  if ((legacyTaskIds as readonly string[]).includes(id)) return true;
  return editorialPlanFor(type)?.tasks.some(t => t.id === id) ?? false;
}
export function editorialTasksFor(type: CelebrationType, scenario: CelebrationPlan['scenario'], moreScenarios: readonly CelebrationPlan['scenario'][] = []): EditorialTask[] | null {
  const plan = editorialPlanFor(type);
  if (!plan) return null;
  const keys = (scenario === 'undecided' ? [] : [scenario, ...moreScenarios])
    .map(value => plan.scenarioMap[value]).filter((value): value is NonNullable<typeof value> => Boolean(value));
  // Scenario-specific tasks show once one of their scenarios is chosen; with no choice they stay visible as optional.
  return plan.tasks.filter(t => !t.scenarios || keys.length === 0 || t.scenarios.some(key => keys.includes(key)));
}

const pad = (n: number) => String(n).padStart(2, '0');
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
function stamp(day: string, dayOffset: number, totalMinutes: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  date.setUTCMinutes(totalMinutes);
  return `${date.toISOString().slice(0, 10)}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}
/**
 * Programme items for a template. The first timed moment starts at the plan's start time
 * (the template keeps its spacing); open times take the time of the moment before.
 * Needs the event date, otherwise returns null.
 */
export function programmeFromTemplate(plan: CelebrationPlan, scenario: EditorialScenario, locale: string): CelebrationPlan['programme'] | null {
  if (!plan.eventDate) return null;
  const firstTimed = scenario.moments.find(m => m.time)?.time ?? null;
  const shift = plan.startTime && firstTimed ? minutes(plan.startTime) - minutes(firstTimed) : 0;
  let last = plan.startTime ? minutes(plan.startTime) : firstTimed ? minutes(firstTimed) : 12 * 60, lastDay = 0;
  return scenario.moments.slice(0, 40).map((m, index) => {
    if (m.day !== lastDay) { lastDay = m.day; if (!m.time) last = minutes(plan.startTime || '10:00'); }
    if (m.time) last = Math.max(minutes(m.time) + shift, m.day === 0 && plan.startTime ? minutes(plan.startTime) : 0);
    return { id: `ed-${scenario.key}-${index + 1}`, title: editorialText(m.label, locale).slice(0, 160), at: stamp(plan.eventDate!, m.day, last) };
  });
}

/**
 * Copyable reminder and thank-you messages of the editorial package. Only public plan fields
 * (type, name, date, time, venue, address) are used: private notes, programme and payments never are.
 * The reminder needs date, time and venue; otherwise it is null.
 */
export function celebrationFollowUps(plan: CelebrationPlan, locale: string): { reminder: string | null; thanks: string } | null {
  const editorial = editorialPlanFor(plan.eventType);
  if (!editorial) return null;
  const lang = (['it', 'en', 'fr', 'es', 'de'].includes(locale) ? locale : 'it') as CelebrationLocale;
  const eventTitle = [editorialText(editorial.title, lang), plan.celebrantName.trim()].filter(Boolean).join(' – ');
  const fillIn = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '').replace(/\s+/g, ' ').trim();
  const venue = [plan.venue.trim(), plan.address.trim()].filter(Boolean).join(', ');
  const reminder = plan.eventDate && plan.startTime && plan.venue.trim()
    ? fillIn(editorialMessages.reminder[lang], { eventTitle, eventDate: new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${plan.eventDate}T12:00:00Z`)), startTime: plan.startTime, venue, publicDetails: '' })
    : null;
  return { reminder, thanks: fillIn(editorialMessages.thanks[lang], { eventTitle }) };
}
