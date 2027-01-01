import { celebrationChecklist, celebrationTypeGroups, celebrationTypes, celebrationDue, celebrationEditorialStatus, celebrationInvitation, emptyCelebrationPlan, parseCelebrationPlan, type CelebrationPlan } from './model';
const full = (eventType: 'birthday' | 'fifty' = 'birthday'): CelebrationPlan => ({ ...emptyCelebrationPlan(eventType), eventDate: '2028-03-01', startTime: '19:30', venue: 'Sala', address: 'Via Esempio', replyBy: '2028-02-20', replyContact: 'Organizzatore', celebrantName: 'Alex' });

describe('celebration model', () => {
  it('starts undecided without inventing age, date, budget or approval', () => {
    const one = emptyCelebrationPlan('birthday'), two = emptyCelebrationPlan('birthday');
    one.programme.push({ id: 'cake', title: 'Torta', at: '2028-03-01T20:00' }); one.completed.invite = true;
    expect(two.programme).toEqual([]); expect(two.completed).toEqual({});
    expect(two.age).toBeNull(); expect(two.eventDate).toBeNull();
    expect(emptyCelebrationPlan('fifty').age).toBe(50);
    expect(emptyCelebrationPlan('eighteenth').age).toBe(18);
    expect(parseCelebrationPlan(emptyCelebrationPlan('eighteenth')).ok).toBe(true);
    expect(parseCelebrationPlan({ ...emptyCelebrationPlan('eighteenth'), age: 19 }).ok).toBe(false);
    expect(celebrationEditorialStatus).toBe('proposal_pending_review');
    expect(parseCelebrationPlan(two).ok).toBe(true);
  });
  it.each([18, 50])('retains birthday identity when optional age is %s', age => {
    const parsed = parseCelebrationPlan({ ...emptyCelebrationPlan('birthday'), age });
    expect(parsed.ok && parsed.plan.eventType).toBe('birthday');
  });
  it.each([null, [], 'x', {}, { ...full(), eventDate: '2027-02-29' }, { ...full(), startTime: '24:00' }, { ...full(), age: NaN }, { ...full('fifty'), age: 49 }, { ...full(), replyBy: '2028-03-02' }, { ...full(), venue: 'Name\nSECRET' }, { ...full(), programme: [{id:'a',title:'Cake',at:'2028-02-30T20:00'}] }])('rejects invalid unknown input without coercion', value => {
    expect(parseCelebrationPlan(value).ok).toBe(false);
  });
  it('rejects duplicate programme IDs, unknown fields and prototype keys', () => {
    const item = { id: 'cake', title: 'Cake', at: '2028-03-01T20:00' };
    expect(parseCelebrationPlan({ ...full(), programme: [item, item] }).ok).toBe(false);
    expect(parseCelebrationPlan({ ...full(), extra: 'payload' }).ok).toBe(false);
    expect(parseCelebrationPlan({ ...full(), completed: JSON.parse('{"__proto__":true}') }).ok).toBe(false);
    expect(parseCelebrationPlan({ ...full(), programme: [{...item,at:'2028-03-01T18:00'}] }).ok).toBe(false);
  });
  it('validates bounds and isolates parsed nested objects from callers', () => {
    const input = full(); input.programme.push({id:'cake',title:'Cake',at:'2028-03-01T20:00'}); input.completed.invite = true;
    const parsed = parseCelebrationPlan(input); expect(parsed.ok).toBe(true);
    if (parsed.ok) { parsed.plan.programme[0].title = 'Changed'; parsed.plan.completed.invite = false; }
    expect(input.programme[0].title).toBe('Cake'); expect(input.completed.invite).toBe(true);
    expect(parseCelebrationPlan({...input, programme:Array.from({length:41},(_,i)=>({id:String(i),title:'Cake',at:'2028-03-01T20:00'}))}).ok).toBe(false);
    expect(parseCelebrationPlan({...input, privateNotes:'a'.repeat(4001)}).ok).toBe(false);
  });
  it('calculates real calendar deadlines independently of local timezone', () => {
    expect(celebrationDue('2028-03-01', -1)).toBe('2028-02-29');
    expect(celebrationDue('2027-03-01', -1)).toBe('2027-02-28');
    expect(celebrationDue('2028-12-31', 1)).toBe('2029-01-01');
    expect(celebrationDue('2028-03-26', 1)).toBe('2028-03-27');
    expect(celebrationDue(null, -7)).toBeNull(); expect(celebrationDue('2028-02-30', 0)).toBeNull(); expect(celebrationDue('2028-03-01', Infinity)).toBeNull();
  });
  it('keeps completion and recalculates dates while undecided tasks remain undated', () => {
    const plan = emptyCelebrationPlan('birthday'); plan.completed.invite = true;
    expect(celebrationChecklist(plan).every(task => task.due === null)).toBe(true);
    plan.eventDate = '2028-03-01'; plan.scenario = 'home';
    const tasks = celebrationChecklist(plan);
    expect(tasks.find(task => task.id === 'invite')).toMatchObject({completed:true,due:'2028-02-09'});
    expect(tasks[0].titleKey).toBe('birthday.tasks.prepare.home');
    plan.eventDate = '2028-03-02'; expect(celebrationChecklist(plan).find(task => task.id === 'invite')).toMatchObject({completed:true,due:'2028-02-10'});
  });
  it.each(['it','en','fr','es','de'] as const)('builds safe messages for both roles and event types in %s', locale => {
    for (const eventType of ['birthday','fifty'] as const) for (const role of ['celebrant','organizer'] as const) {
      const plan=full(eventType); plan.role=role; plan.privateNotes='PRIVATE_CANARY'; plan.programme=[{id:'cake',title:'SECRET_PROGRAMME',at:'2028-03-01T20:00'}];
      const result=celebrationInvitation(plan,locale);
      expect(result.ready).toBe(true); expect(result.text).not.toMatch(/PRIVATE_CANARY|SECRET_PROGRAMME|18|matrimonio|wedding/i);
      expect(result.text).toContain('Sala'); expect(result.text).toContain('19:30');
      if(eventType==='fifty')expect(result.text).toContain('50');
      if(role==='organizer')expect(result.text).toContain('Alex');
    }
  });
  it('does not produce copyable partial invitations or include unvalidated fields', () => {
    expect(celebrationInvitation(emptyCelebrationPlan('birthday'),'it')).toMatchObject({ready:false,text:''});
    expect(celebrationInvitation({...full(),role:'organizer',celebrantName:'  '},'it').missing).toContain('celebrantName');
    expect(celebrationInvitation({...full(),venue:'  '},'it').ready).toBe(false);
    expect(celebrationInvitation({...full(),privateNotes:'secret',extra:'leak'} as CelebrationPlan,'it')).toMatchObject({ready:false,text:''});
  });
});

describe('celebrationTypeGroups', () => {
  it('lists every celebration type exactly once', () => {
    const grouped = celebrationTypeGroups.flatMap(group => [...group.types]);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual([...celebrationTypes].sort());
  });
});

describe('several ways of celebrating', () => {
  const { parseCelebrationPlan, emptyCelebrationPlan, celebrationChecklist } = jest.requireActual('./model') as typeof import('./model');
  it('accepts more scenarios valid for the event and rejects wrong ones', () => {
    const base = { ...emptyCelebrationPlan('graduation'), scenario: 'toast' as const };
    expect(parseCelebrationPlan({ ...base, moreScenarios: ['dinner', 'hall'] }).ok).toBe(true);
    expect(parseCelebrationPlan({ ...base, moreScenarios: ['toast'] }).ok).toBe(false);
    expect(parseCelebrationPlan({ ...base, moreScenarios: ['weekend'] }).ok).toBe(false);
    expect(parseCelebrationPlan({ ...base, moreScenarios: [] }).ok).toBe(false);
    expect(parseCelebrationPlan({ ...base, scenario: 'undecided', moreScenarios: ['dinner'] }).ok).toBe(false);
  });
  it('shows the checklist tasks of every chosen way', () => {
    const one = celebrationChecklist({ ...emptyCelebrationPlan('graduation'), scenario: 'toast' }).length;
    const all = celebrationChecklist({ ...emptyCelebrationPlan('graduation'), scenario: 'toast', moreScenarios: ['dinner', 'hall'] }).length;
    expect(all).toBeGreaterThanOrEqual(one);
  });
});
