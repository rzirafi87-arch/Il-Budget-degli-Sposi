import { editorialPlans } from './editorialPlans.generated';
import { celebrationFollowUps, editorialScenarioKey, editorialTasksFor, programmeFromTemplate } from './editorial';
import { celebrationChecklist, celebrationScenarios, emptyCelebrationPlan, parseCelebrationPlan, toggleCelebrationTask, type CelebrationType } from './model';
import { expenseCategories, isGuidedCategory } from './categories';
import { missingTemplateRows, templateCommands } from './BudgetTemplates';
import { parseWorkspaceRequest } from './workspace';

const types = Object.keys(editorialPlans) as CelebrationType[];

describe('editorial package', () => {
  it('covers the 15 events with 116 tasks and 45 scenarios', () => {
    expect(types).toHaveLength(15);
    expect(types.reduce((n, t) => n + editorialPlans[t].tasks.length, 0)).toBe(116);
    expect(types.reduce((n, t) => n + editorialPlans[t].scenarios.length, 0)).toBe(45);
  });
  it.each(types)('%s: every plan scenario maps to an editorial scenario', type => {
    for (const scenario of celebrationScenarios(type)) expect(editorialScenarioKey(type, scenario)).toBeTruthy();
  });
  it.each(types)('%s: budget template categories are guided categories of the event', type => {
    for (const s of editorialPlans[type].scenarios) for (const row of s.budget.rows) expect([type, row.category, isGuidedCategory(type, row.category)]).toEqual([type, row.category, true]);
    expect(expenseCategories(type).length).toBeGreaterThan(3);
  });
  it.each(types)('%s: every programme template produces a valid plan, with and without start time', type => {
    for (const s of editorialPlans[type].scenarios) for (const startTime of ['', '09:30', '21:00']) {
      const plan = { ...emptyCelebrationPlan(type), eventDate: '2027-06-12', startTime };
      const programme = programmeFromTemplate(plan, s, 'de');
      expect(programme).toHaveLength(s.moments.length);
      const parsed = parseCelebrationPlan({ ...plan, programme });
      expect([type, s.key, startTime, parsed.ok]).toEqual([type, s.key, startTime, true]);
    }
  });
  it('needs the event date before copying a programme', () => {
    const plan = emptyCelebrationPlan('communion');
    expect(programmeFromTemplate(plan, editorialPlans.communion.scenarios[0], 'it')).toBeNull();
  });
  it('keeps multi-day programmes on their days', () => {
    const plan = { ...emptyCelebrationPlan('bachelor-party'), eventDate: '2027-05-07', startTime: '18:00' };
    const weekend = editorialPlans['bachelor-party'].scenarios.find(s => s.key === 'weekend')!;
    const programme = programmeFromTemplate(plan, weekend, 'it')!;
    expect(programme[0].at).toBe('2027-05-07T18:00');
    expect(programme.at(-1)!.at.slice(0, 10)).toBe('2027-05-09');
  });
});

describe('editorial checklist', () => {
  it('uses stable editorial ids with relative and manual dates', () => {
    const plan = { ...emptyCelebrationPlan('graduation'), eventDate: '2027-07-20' };
    const tasks = celebrationChecklist(plan, 'en');
    expect(tasks.map(t => t.id)).toContain('graduation.task.01');
    expect(tasks.find(t => t.id === 'graduation.task.01')!.due).toBe('2027-06-29');
    expect(tasks.find(t => t.id === 'graduation.task.03')!.due).toBeNull();
    expect(tasks.every(t => t.label)).toBe(true);
  });
  it('shows scenario-only tasks once that scenario is chosen', () => {
    expect(editorialTasksFor('anniversary', 'dinner')!.map(t => t.id)).not.toContain('anniversary.task.04');
    expect(editorialTasksFor('anniversary', 'vows')!.map(t => t.id)).toContain('anniversary.task.04');
    expect(editorialTasksFor('anniversary', 'undecided')!.map(t => t.id)).toContain('anniversary.task.04');
  });
  it('keeps old ticks of the six standard tasks and clears them when the task changes', () => {
    const plan = { ...emptyCelebrationPlan('bachelor-party'), completed: { prepare: true, party: true } };
    const tasks = celebrationChecklist(plan);
    expect(tasks.find(t => t.id === 'bachelor-party.task.prepare')!.completed).toBe(true);
    const completed = toggleCelebrationTask(plan, 'bachelor-party.task.prepare', false);
    expect(completed).toEqual({ party: true, 'bachelor-party.task.prepare': false });
    expect(parseCelebrationPlan({ ...plan, completed }).ok).toBe(true);
  });
  it('rejects task ids of another event or unknown ids', () => {
    const plan = emptyCelebrationPlan('communion');
    expect(parseCelebrationPlan({ ...plan, completed: { 'communion.task.01': true } }).ok).toBe(true);
    expect(parseCelebrationPlan({ ...plan, completed: { 'graduation.task.01': true } }).ok).toBe(false);
    expect(parseCelebrationPlan({ ...plan, completed: { 'communion.task.99': true } }).ok).toBe(false);
  });
  it('birthday keeps the six standard tasks', () => {
    expect(celebrationChecklist(emptyCelebrationPlan('birthday')).map(t => t.id)).toEqual(['prepare', 'invite', 'replies', 'final', 'party', 'close']);
  });
});

describe('budget templates', () => {
  it('adds only missing categories as quotes without amounts', () => {
    const rows = editorialPlans.communion.scenarios[0].budget.rows;
    const missing = missingTemplateRows([{ category: rows[0].category }], rows);
    expect(missing).toHaveLength(rows.length - 1);
    const commands = templateCommands(missing, 'fr');
    for (const command of commands) {
      expect(command).toMatchObject({ kind: 'expense', amount: 0, stage: 'quote', supplier: '', share: 'common' });
      expect(parseWorkspaceRequest({ eventId: crypto.randomUUID(), requestId: crypto.randomUUID(), revision: 3, command })).not.toBeNull();
    }
  });
});

describe('follow-up messages', () => {
  it('builds reminder and thanks from public fields only', () => {
    const plan = { ...emptyCelebrationPlan('retirement'), celebrantName: 'Anna', eventDate: '2030-09-20', startTime: '19:30', venue: 'Trattoria', address: 'Via Roma 1', privateNotes: 'PRIVATE' };
    const messages = celebrationFollowUps(plan, 'it')!;
    expect(messages.reminder).toContain('20 settembre 2030');
    expect(messages.reminder).toContain('Trattoria, Via Roma 1');
    expect(messages.reminder).toContain('Anna');
    expect(JSON.stringify(messages)).not.toContain('PRIVATE');
    expect(messages.thanks).toMatch(/^Grazie/);
  });
  it('waits for date, time and venue before the reminder; birthday has no package', () => {
    expect(celebrationFollowUps(emptyCelebrationPlan('corporate'), 'de')!.reminder).toBeNull();
    expect(celebrationFollowUps(emptyCelebrationPlan('birthday'), 'it')).toBeNull();
  });
});
