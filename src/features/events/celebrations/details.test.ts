import { approvalCovers, familyBalance, fundTotals, groupGiftTotals, incomeTotals, showsGifts, volunteerCoverage, withDays, type CelebrationDetails } from './details';
import { celebrationChecklist, celebrationInvitation, emptyCelebrationPlan, parseCelebrationPlan, type CelebrationPlan, type CelebrationType } from './model';

const base = (type: CelebrationPlan['eventType'], details?: unknown): CelebrationPlan => ({ ...emptyCelebrationPlan(type), ...(details === undefined ? {} : { details }) } as CelebrationPlan);

describe('event details', () => {
  it('accepts plans without details and each type with its own details', () => {
    expect(parseCelebrationPlan(base('communion')).ok).toBe(true);
    for (const [type, details] of [
      ['communion', { advancedBy: 'family_b', reimbursements: [{ id: 'r1', from: 'family_a', amount: 12.5, date: '2030-05-20', note: '' }] }],
      ['graduation', { proclamation: { date: '2030-05-03', time: '11:00', place: 'Aula Magna' } }],
      ['confirmation', { sponsor: { name: 'Zia', role: 'godmother' } }],
      ['corporate', { team: [{ id: 'a', name: 'Ada', role: 'approver' }], approval: { status: 'approved', by: 'Ada', date: '2030-01-01', note: '' } }],
      ['charity-gala', { funds: [{ id: 'f', kind: 'pledge', source: 'Banca', amount: 1000, date: null, note: '' }] }],
      ['baby-shower', { games: [{ id: 'g', name: 'Indovina la data', note: '' }], gifts: [{ id: 'x', item: 'Passeggino', giver: '', status: 'wanted' }] }],
      ['retirement', { groupGift: { description: 'Viaggio', target: null }, contributions: [{ id: 'c', name: 'Ufficio', amount: 20, paid: true }] }],
      ['birthday', { gifts: [{ id: 'x', item: 'Bici', giver: 'Zii', status: 'promised' }], groupGift: { description: 'Bici', target: 300 }, contributions: [{ id: 'c', name: 'Cugini', amount: 50, paid: false }] }],
      ['baby-shower', { groupGift: { description: '', target: null } }],
      ['graduation', { gifts: [{ id: 'x', item: 'Orologio', giver: '', status: 'wanted' }], proclamation: { date: null, time: '', place: '' } }],
      ['fair', { contributions: [{ id: 'c', name: 'A', amount: 5, paid: true }] }],
      ['food-festival', { income: [{ id: 'i', kind: 'bar', source: 'Cassa', amount: 1500, received: false, date: null, note: '' }] }],
      ['club-night', { booking: { url: '', note: '' }, income: [{ id: 'i', kind: 'tickets', source: 'Prevendite', amount: 2000, received: true, date: '2030-12-31', note: '' }] }],
    ] as const) expect([type, parseCelebrationPlan(base(type, details)).ok]).toEqual([type, true]);
  });
  it('rejects details of another type, bad amounts, dates and duplicate ids (same rules as the database)', () => {
    for (const [type, details] of [
      ['communion', { sponsor: { name: 'x', role: 'godmother' } }],
      ['communion', { reimbursements: [{ id: 'r1', from: 'family_a', amount: 0, date: '2030-05-20', note: '' }] }],
      ['communion', { reimbursements: [{ id: 'r1', from: 'family_a', amount: 1, date: '2030-02-30', note: '' }] }],
      ['communion', { reimbursements: [{ id: 'r1', from: 'family_a', amount: 1, date: '2030-02-03', note: '' }, { id: 'r1', from: 'family_a', amount: 1, date: '2030-02-03', note: '' }] }],
      ['communion', { advancedBy: 'family_c' }],
      ['communion', []],
      ['corporate', { team: [{ id: 'a', name: ' ', role: 'approver' }] }],
      ['charity-gala', { funds: [{ id: 'f', kind: 'loan', source: 'B', amount: 1, date: null, note: '' }] }],
      ['graduation', { proclamation: { date: null, time: '25:00', place: '' } }],
      ['birthday', { proclamation: { date: null, time: '', place: '' } }],
      ['baby-shower', { gifts: [{ id: 'x', item: 'Culla', giver: '', status: 'lost' }] }],
      ['baby-shower', { games: [{ id: 'g', name: '', note: '' }] }],
      ['retirement', { contributions: [{ id: 'c', name: 'A', amount: 0, paid: false }] }],
      ['retirement', { contributions: [{ id: 'c', name: 'A', amount: 5, paid: 'yes' }] }],
      ['retirement', { groupGift: { description: '', target: -1 } }],
      ['birthday', { groupGift: { description: 'Bici', target: 0 } }],
      ['birthday', { income: [{ id: 'i', kind: 'tickets', source: 'A', amount: 1, received: false, date: null, note: '' }] }],
      ['concert', { income: [{ id: 'i', kind: 'loan', source: 'A', amount: 1, received: false, date: null, note: '' }] }],
      ['concert', { income: [{ id: 'i', kind: 'tickets', source: 'A', amount: 0, received: false, date: null, note: '' }] }],
      ['fair', { income: [{ id: 'i', kind: 'stands', source: 'A', amount: 1, received: 'yes', date: null, note: '' }] }],
      ['fair', { income: [{ id: 'i', kind: 'stands', source: ' ', amount: 1, received: false, date: null, note: '' }] }],
    ] as const) expect([type, JSON.stringify(details), parseCelebrationPlan(base(type, details)).ok]).toEqual([type, JSON.stringify(details), false]);
  });
  it('puts the proclamation in the graduation invitation and counts ceremony tasks from it', () => {
    const plan = { ...base('graduation', { proclamation: { date: '2030-07-10', time: '11:00', place: 'Aula Magna' } }), role: 'celebrant' as const, eventDate: '2030-07-12', startTime: '20:00', venue: 'Trattoria', replyBy: '2030-07-01', replyContact: 'Me', privateNotes: 'PRIVATE' };
    const invite = celebrationInvitation(plan, 'it');
    expect(invite.text).toContain('Proclamazione: 10 luglio 2030 alle 11:00 · Aula Magna');
    expect(invite.text).not.toContain('PRIVATE');
    expect(celebrationChecklist(plan).find(t => t.id === 'graduation.task.01')!.due).toBe('2030-06-19');
  });
  it('keeps the confirmation sponsor out of the invitation', () => {
    const plan = { ...base('confirmation', { sponsor: { name: 'ZIA_PRIVATA', role: 'godmother' } }), eventDate: '2030-07-12', startTime: '10:00', venue: 'Chiesa', replyBy: '2030-07-01', replyContact: 'Me' };
    expect(celebrationInvitation(plan, 'it').text).not.toContain('ZIA_PRIVATA');
  });
});

describe('communion family balance', () => {
  const expenses = [{ paid: 100, share: 'common' as const, status: 'pending' }, { paid: 40, share: 'family_b' as const, status: 'pending' }, { paid: 0.01, share: 'common' as const, status: 'pending' }];
  it('computes what the other family owes after reimbursements', () => {
    expect(familyBalance(expenses, {})).toMatchObject({ paidShareA: 50.01, paidShareB: 90, debtor: 'family_b', owed: 90 });
    const after = familyBalance(expenses, { reimbursements: [{ id: 'a', from: 'family_b', amount: 60, date: '2030-01-01', note: '' }] });
    expect(after).toMatchObject({ reimbursed: 60, owed: 30 });
    expect(familyBalance(expenses, { advancedBy: 'family_b' })).toMatchObject({ debtor: 'family_a', owed: 50.01 });
  });
});

describe('gala funds and corporate approval', () => {
  it('keeps sponsorships, pledges and received amounts apart', () => {
    expect(fundTotals([{ id: '1', kind: 'sponsorship', source: 'A', amount: 500, date: null, note: '' }, { id: '2', kind: 'pledge', source: 'B', amount: 300, date: null, note: '' }, { id: '3', kind: 'received', source: 'C', amount: 120.5, date: null, note: '' }], 200))
      .toEqual({ sponsorship: 500, pledge: 300, received: 120.5, net: 420.5 });
  });
  it('an approval stops covering the budget when committed costs exceed it', () => {
    const approval = { status: 'approved' as const, by: 'Ada', date: '2030-01-01', note: '' };
    expect(approvalCovers(approval, 1000, 900)).toBe(true);
    expect(approvalCovers(approval, 1000, 1000.01)).toBe(false);
    expect(approvalCovers({ ...approval, status: 'pending' }, 1000, 1)).toBe(false);
  });
  it('sums the retirement group gift: paid, promised and still missing', () => {
    const c = [{ id: 'a', name: 'A', amount: 25.5, paid: true }, { id: 'b', name: 'B', amount: 20, paid: false }];
    expect(groupGiftTotals({ description: 'Bici', target: 100 }, c)).toEqual({ paid: 25.5, promised: 20, missing: 54.5 });
    expect(groupGiftTotals({ description: '', target: null }, c).missing).toBeNull();
    expect(groupGiftTotals({ description: '', target: 10 }, c).missing).toBe(0);
  });
  it('keeps club-night bookings on the venue site: only an http(s) link and a note, shown in the invitation', () => {
    const ok = { booking: { url: 'https://example.com/prenota', note: 'Tavoli fino alle 23' } };
    expect(parseCelebrationPlan(base('club-night', ok)).ok).toBe(true);
    expect(parseCelebrationPlan(base('club-night', { booking: { url: '', note: '' } })).ok).toBe(true);
    for (const booking of [{ url: 'javascript:alert(1)', note: '' }, { url: 'ftp://example.com', note: '' }, { url: 'https://example.com', note: 'x'.repeat(301) }, { url: 'https://example.com' }, { url: 'https://example.com', note: '', price: 10 }])
      expect(parseCelebrationPlan(base('club-night', { booking })).ok).toBe(false);
    expect(parseCelebrationPlan(base('concert', ok)).ok).toBe(false);
    const plan = { ...base('club-night', ok), celebrantName: 'Notte bianca', eventDate: '2030-12-31', startTime: '23:00', venue: 'Club', replyBy: '2030-12-20', replyContact: 'Ada' } as CelebrationPlan;
    const invitation = celebrationInvitation(plan, 'it');
    expect(invitation.text).toContain('Prenotazioni: https://example.com/prenota');
    expect(invitation.text).not.toContain('Tavoli');
  });
});

describe('organised event income', () => {
  it('compares expected income with committed costs and shows what is missing to break even', () => {
    const income = [
      { id: 'a', kind: 'tickets', source: 'Prevendite', amount: 1200.1, received: true, date: null, note: '' },
      { id: 'b', kind: 'sponsor', source: 'Bar', amount: 300.2, received: false, date: null, note: '' },
    ] as const;
    expect(incomeTotals(income, 2000)).toEqual({ expected: 1500.3, collected: 1200.1, committed: 2000, result: -499.7, missing: 499.7 });
    expect(incomeTotals(income, 1000).missing).toBe(0);
    expect(incomeTotals([], 0)).toEqual({ expected: 0, collected: 0, committed: 0, result: 0, missing: 0 });
  });
});

describe('multi-day organised events and volunteers', () => {
  const days = [{ id: 'd1', date: '2030-08-14', open: '18:00', close: '23:00', note: '' }, { id: 'd2', date: '2030-08-15', open: '', close: '', note: 'Fuochi' }];
  const volunteer = { id: 'v1', name: 'Ada', contact: '333', task: 'kitchen', days: ['d2'], confirmed: true };
  it('accepts days and volunteers on organised events only', () => {
    for (const type of ['concert', 'fair', 'historical-reenactment', 'municipal-event', 'food-festival'] as const)
      expect(parseCelebrationPlan(base(type, { days, volunteers: [volunteer] })).ok).toBe(true);
    expect(parseCelebrationPlan(base('food-festival', { volunteers: [{ ...volunteer, days: [] }] })).ok).toBe(true);
    for (const type of ['birthday', 'club-night', 'corporate'] as const) expect(parseCelebrationPlan(base(type, { days })).ok).toBe(false);
  });
  it('rejects repeated dates, shifts on unknown days and unknown tasks', () => {
    for (const details of [
      { days: [days[0], { ...days[1], date: days[0].date }] },
      { days: [days[0], { ...days[1], id: 'd1' }] },
      { days: [{ ...days[0], open: '25:00' }] },
      { days: [{ ...days[0], date: '2030-02-30' }] },
      { days, volunteers: [{ ...volunteer, days: ['d3'] }] },
      { days, volunteers: [{ ...volunteer, days: ['d1', 'd1'] }] },
      { volunteers: [{ ...volunteer }] },
      { days, volunteers: [{ ...volunteer, task: 'boss' }] },
      { days, volunteers: [{ ...volunteer, name: ' ' }] },
      { days, volunteers: [{ ...volunteer, confirmed: 'yes' }] },
      { days: Array.from({ length: 32 }, (_, i) => ({ id: `d${i}`, date: `2030-01-${String(i + 1).padStart(2, '0')}`, open: '', close: '', note: '' })) },
    ]) expect([JSON.stringify(details), parseCelebrationPlan(base('fair', details)).ok]).toEqual([JSON.stringify(details), false]);
  });
  it('sorts days and drops removed days from the shifts', () => {
    const next = withDays({ days, volunteers: [{ ...volunteer, days: ['d1', 'd2'] } as never] }, [days[1], { ...days[0], date: '2030-08-16' }]);
    expect(next.days!.map(d => d.id)).toEqual(['d2', 'd1']);
    expect(withDays(next, [days[1]]).volunteers![0].days).toEqual(['d2']);
  });
  it('counts confirmed and pending volunteers per day', () => {
    const list = [volunteer, { ...volunteer, id: 'v2', confirmed: false, days: ['d1', 'd2'] }] as never[];
    expect(volunteerCoverage(days, list)).toEqual([{ id: 'd1', date: '2030-08-14', confirmed: 0, pending: 1 }, { id: 'd2', date: '2030-08-15', confirmed: 1, pending: 1 }]);
    expect(volunteerCoverage([], list)).toEqual([{ id: 'event', date: null, confirmed: 1, pending: 1 }]);
  });
});

describe('gift list and collection on every party', () => {
  const p = (eventType: CelebrationType, details?: CelebrationDetails) => ({ eventType, details });
  it('shows them on private parties and hides them on public and company events unless already used', () => {
    expect(showsGifts(p('birthday'))).toBe(true);
    expect(showsGifts(p('graduation'))).toBe(true);
    expect(showsGifts(p('bachelorette-party'))).toBe(true);
    expect(showsGifts(p('fair'))).toBe(false);
    expect(showsGifts(p('corporate'))).toBe(false);
    expect(showsGifts(p('corporate', { contributions: [{ id: 'c', name: 'A', amount: 5, paid: true }] }))).toBe(true);
  });
  it('totals the collection: paid, promised and still missing', () => {
    expect(groupGiftTotals({ description: 'Bici', target: 300 }, [{ id: 'a', name: 'A', amount: 100.1, paid: true }, { id: 'b', name: 'B', amount: 50.2, paid: false }])).toEqual({ paid: 100.1, promised: 50.2, missing: 149.7 });
  });
});
