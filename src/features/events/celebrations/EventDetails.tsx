'use client';
import { useEffect, useState } from 'react';
import type { CelebrationPlan, CelebrationType } from './model';
import { approvalCovers, DAYS_LIMIT, detailKeys, volunteerCoverage, volunteerTasks, withDays, type EventDay, type Volunteer, showsSplit, showsGifts, familyBalance, fundTotals, groupGiftTotals, incomeTotals, incomeKinds, LIST_LIMIT, validBookingUrl, type CelebrationDetails, type Contribution, type Family, type Fund, type Game, type Gift, type Income, type Reimbursement, type TeamMember } from './details';
import { detailsCopy } from './detailsCopy';
import { workspaceTotals, type Workspace } from './workspace';
import { celebrationHeaders } from './CelebrationWorkspace';
import SplitExpenses from './SplitExpenses';
import SplitLinkShare from './SplitLinkShare';
import { emptySplit } from './split';

type Props = { plan: CelebrationPlan; eventId: string; eventType: CelebrationType; locale: string; disabled: boolean; refreshKey?: number; onChange: (details: CelebrationDetails) => void; part?: DetailsPart };
/** Which fields to show: the festa menu spreads them over Checklist, Contabilità and Lista regali. */
export type DetailsPart = 'all' | 'accounting' | 'gifts' | 'other';
const newId = () => crypto.randomUUID();
const today = () => new Date().toISOString().slice(0, 10);

/** Event-specific fields saved with the plan, plus read-only summaries computed from the saved workspace. */
export default function EventDetails({ plan, eventId, eventType, locale, disabled, refreshKey = 0, onChange, part = 'all' }: Props) {
  const show = (p: Exclude<DetailsPart, 'all'>) => part === 'all' || part === p;
  const keys = detailKeys[eventType];
  const t = detailsCopy(locale), d = plan.details ?? {};
  const split = showsSplit(plan) && show('accounting'), gifts = showsGifts(plan) && show('gifts');
  // Split expenses only need the event currency, once someone has been added.
  const hasIncome = !!keys?.includes('income') && show('accounting');
  const needsWorkspace = hasIncome || (eventType === 'communion' && show('accounting')) || (eventType === 'corporate' && show('other')) || (eventType === 'charity-gala' && show('accounting')) || (split && !!d.split?.people.length);
  const [workspace, setWorkspace] = useState<Workspace | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!needsWorkspace) return;
    let active = true;
    void (async () => {
      const response = await fetch(`/api/my/celebration-workspace?eventId=${encodeURIComponent(eventId)}`, { headers: await celebrationHeaders(), cache: 'no-store' });
      if (!response.ok) throw new Error();
      const next = await response.json() as Workspace;
      if (next.eventId !== eventId || !Array.isArray(next.expenses)) throw new Error();
      if (active) { setWorkspace({ ...next, expenses: next.expenses.map(e => ({ ...e, share: e.share ?? 'common' })) }); setFailed(false); }
    })().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [eventId, needsWorkspace, refreshKey]);
  const other = show('other') && !!keys?.some(k => ['proclamation', 'sponsor', 'team', 'approval', 'games', 'days', 'volunteers', 'booking'].includes(k));
  const accounting = hasIncome || split || (show('accounting') && (eventType === 'communion' || eventType === 'charity-gala'));
  if (!other && !accounting && !gifts) return null;
  const set = (patch: CelebrationDetails) => onChange({ ...d, ...patch });
  const money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: workspace?.currency ?? 'EUR' }).format(value);
  const input = 'app-input min-h-11 w-full min-w-0';
  const num = (value: string) => { const n = Math.round(Number(value) * 100) / 100; return Number.isFinite(n) ? n : 0; };
  const family = (f: Family) => f === 'family_a' ? t.familyA : t.familyB;
  const row = 'grid min-w-0 gap-2 rounded-xl border bg-white p-3';
  return <section className="grid min-w-0 gap-4 rounded-2xl border bg-sage-50 p-4" aria-labelledby="event-details">
    <div><h2 id="event-details" className="text-xl font-semibold">{t.title}</h2><p className="text-sm">{t.saveHint}</p></div>

    {show('other') && eventType === 'graduation' && <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.proclamation}</legend><p className="text-sm">{t.proclamationHint}</p>
      {(() => { const p = d.proclamation ?? { date: null, time: '', place: '' }; return <>
        <label className="grid gap-1">{t.procDate}<input className={input} type="date" value={p.date ?? ''} onChange={e => set({ proclamation: { ...p, date: e.target.value || null } })} /></label>
        <label className="grid gap-1">{t.procTime}<input className={input} type="time" value={p.time} onChange={e => set({ proclamation: { ...p, time: e.target.value } })} /></label>
        <label className="grid gap-1">{t.procPlace}<input className={input} maxLength={200} value={p.place} onChange={e => set({ proclamation: { ...p, place: e.target.value } })} /></label>
      </>; })()}
    </fieldset>}

    {show('other') && (eventType === 'confirmation' || eventType === 'baptism') && <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.sponsor}</legend><p className="text-sm">{t.sponsorHint}</p>
      {(() => { const s = d.sponsor ?? { name: '', role: 'godmother' as const }; return <>
        <label className="grid gap-1">{t.sponsorName}<input className={input} maxLength={120} value={s.name} onChange={e => set({ sponsor: { ...s, name: e.target.value } })} /></label>
        <label className="grid gap-1">{t.role}<select className={input} value={s.role} onChange={e => set({ sponsor: { ...s, role: e.target.value as 'godfather' | 'godmother' } })}><option value="godmother">{t.godmother}</option><option value="godfather">{t.godfather}</option></select></label>
      </>; })()}
    </fieldset>}

    {show('accounting') && eventType === 'communion' && <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.families}</legend>
      <label className="grid gap-1">{t.advancedBy}<select className={input} value={d.advancedBy ?? 'family_a'} onChange={e => set({ advancedBy: e.target.value as Family })}><option value="family_a">{t.familyA}</option><option value="family_b">{t.familyB}</option></select></label>
      {workspace && (() => { const b = familyBalance(workspace.expenses, d); return <dl className="grid grid-cols-2 gap-2">
        <div className={row}><dt className="text-sm">{t.paidShare} · {t.familyA}</dt><dd className="font-semibold">{money(b.paidShareA)}</dd></div>
        <div className={row}><dt className="text-sm">{t.paidShare} · {t.familyB}</dt><dd className="font-semibold">{money(b.paidShareB)}</dd></div>
        <div className={row}><dt className="text-sm">{t.reimbursed}</dt><dd className="font-semibold">{money(b.reimbursed)}</dd></div>
        <div className={row}><dt className="text-sm">{b.owed > 0 ? t.owes.replace('{family}', family(b.debtor)) : b.owed < 0 ? t.overpaid : t.settled}</dt><dd className="font-semibold">{money(Math.abs(b.owed))}</dd></div>
      </dl>; })()}
      {(d.reimbursements ?? []).map((r, i) => { const update = (patch: Partial<Reimbursement>) => set({ reimbursements: d.reimbursements!.map(x => x.id === r.id ? { ...x, ...patch } : x) }); return <div key={r.id} className={row}>
        <label className="grid gap-1">{t.from} {i + 1}<select className={input} value={r.from} onChange={e => update({ from: e.target.value as Family })}><option value="family_b">{t.familyB}</option><option value="family_a">{t.familyA}</option></select></label>
        <label className="grid gap-1">{t.amount} {i + 1}<input className={input} type="number" min="0.01" max="99999999.99" step="0.01" value={r.amount || ''} onChange={e => update({ amount: num(e.target.value) })} /></label>
        <label className="grid gap-1">{t.date} {i + 1}<input className={input} type="date" value={r.date} onChange={e => update({ date: e.target.value })} /></label>
        <label className="grid gap-1">{t.note} {i + 1}<input className={input} maxLength={300} value={r.note} onChange={e => update({ note: e.target.value })} /></label>
        <button type="button" className="app-button app-button--outline min-h-11" onClick={() => set({ reimbursements: d.reimbursements!.filter(x => x.id !== r.id) })}>{t.remove} {i + 1}</button>
      </div>; })}
      <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || (d.reimbursements?.length ?? 0) >= LIST_LIMIT} onClick={() => set({ reimbursements: [...(d.reimbursements ?? []), { id: newId(), from: (d.advancedBy ?? 'family_a') === 'family_a' ? 'family_b' : 'family_a', amount: 0, date: today(), note: '' }] })}>{t.addReimbursement}</button>
    </fieldset>}

    {show('other') && eventType === 'corporate' && <>
      <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.team}</legend>
        {(d.team ?? []).map((m, i) => { const update = (patch: Partial<TeamMember>) => set({ team: d.team!.map(x => x.id === m.id ? { ...x, ...patch } : x) }); return <div key={m.id} className={row}>
          <label className="grid gap-1">{t.member} {i + 1}<input className={input} required maxLength={120} value={m.name} onChange={e => update({ name: e.target.value })} /></label>
          <label className="grid gap-1">{t.role} {i + 1}<select className={input} value={m.role} onChange={e => update({ role: e.target.value as TeamMember['role'] })}>{(Object.keys(t.roles) as TeamMember['role'][]).map(r => <option key={r} value={r}>{t.roles[r]}</option>)}</select></label>
          <button type="button" className="app-button app-button--outline min-h-11" onClick={() => set({ team: d.team!.filter(x => x.id !== m.id) })}>{t.remove} {i + 1}</button>
        </div>; })}
        <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || (d.team?.length ?? 0) >= LIST_LIMIT} onClick={() => set({ team: [...(d.team ?? []), { id: newId(), name: '', role: 'organizer' }] })}>{t.addMember}</button>
      </fieldset>
      <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.approval}</legend>
        {(() => { const a = d.approval ?? { status: 'draft' as const, by: '', date: null, note: '' }; const approvers = (d.team ?? []).filter(m => m.role === 'approver' && m.name.trim()); return <>
          <label className="grid gap-1">{t.status}<select className={input} value={a.status} onChange={e => set({ approval: { ...a, status: e.target.value as typeof a.status, date: e.target.value === 'approved' ? a.date ?? today() : a.date } })}>{(Object.keys(t.statuses) as (typeof a.status)[]).map(s => <option key={s} value={s}>{t.statuses[s]}</option>)}</select></label>
          <label className="grid gap-1">{t.approvedBy}<input className={input} maxLength={120} list="corporate-approvers" value={a.by} onChange={e => set({ approval: { ...a, by: e.target.value } })} /><datalist id="corporate-approvers">{approvers.map(m => <option key={m.id} value={m.name} />)}</datalist></label>
          <label className="grid gap-1">{t.approvalDate}<input className={input} type="date" value={a.date ?? ''} onChange={e => set({ approval: { ...a, date: e.target.value || null } })} /></label>
          <label className="grid gap-1">{t.note}<input className={input} maxLength={300} value={a.note} onChange={e => set({ approval: { ...a, note: e.target.value } })} /></label>
          {workspace && a.status === 'approved' && <p className="rounded-xl border bg-white p-3">{approvalCovers(a, workspace.totalBudget, workspaceTotals(workspace).committed) ? t.approvalOk : t.approvalExceeded}</p>}
        </>; })()}
      </fieldset>
    </>}

    {show('accounting') && eventType === 'charity-gala' && <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.funds}</legend><p className="text-sm">{t.fundHint}</p>
      {workspace && (() => { const f = fundTotals(d.funds ?? [], workspaceTotals(workspace).paid); return <dl className="grid grid-cols-2 gap-2">
        <div className={row}><dt className="text-sm">{t.kinds.sponsorship}</dt><dd className="font-semibold">{money(f.sponsorship)}</dd></div>
        <div className={row}><dt className="text-sm">{t.kinds.received}</dt><dd className="font-semibold">{money(f.received)}</dd></div>
        <div className={row}><dt className="text-sm">{t.pledgesOpen}</dt><dd className="font-semibold">{money(f.pledge)}</dd></div>
        <div className={row}><dt className="text-sm">{t.net}</dt><dd className="font-semibold">{money(f.net)}</dd></div>
      </dl>; })()}
      {(d.funds ?? []).map((f, i) => { const update = (patch: Partial<Fund>) => set({ funds: d.funds!.map(x => x.id === f.id ? { ...x, ...patch } : x) }); return <div key={f.id} className={row}>
        <label className="grid gap-1">{t.kind} {i + 1}<select className={input} value={f.kind} onChange={e => update({ kind: e.target.value as Fund['kind'] })}>{(Object.keys(t.kinds) as Fund['kind'][]).map(k => <option key={k} value={k}>{t.kinds[k]}</option>)}</select></label>
        <label className="grid gap-1">{t.source} {i + 1}<input className={input} required maxLength={200} value={f.source} onChange={e => update({ source: e.target.value })} /></label>
        <label className="grid gap-1">{t.amount} {i + 1}<input className={input} type="number" min="0.01" max="99999999.99" step="0.01" value={f.amount || ''} onChange={e => update({ amount: num(e.target.value) })} /></label>
        <label className="grid gap-1">{t.date} {i + 1}<input className={input} type="date" value={f.date ?? ''} onChange={e => update({ date: e.target.value || null })} /></label>
        <label className="grid gap-1">{t.note} {i + 1}<input className={input} maxLength={300} value={f.note} onChange={e => update({ note: e.target.value })} /></label>
        <button type="button" className="app-button app-button--outline min-h-11" onClick={() => set({ funds: d.funds!.filter(x => x.id !== f.id) })}>{t.remove} {i + 1}</button>
      </div>; })}
      <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || (d.funds?.length ?? 0) >= LIST_LIMIT} onClick={() => set({ funds: [...(d.funds ?? []), { id: newId(), kind: 'sponsorship', source: '', amount: 0, date: null, note: '' }] })}>{t.addFund}</button>
    </fieldset>}
    {show('other') && eventType === 'baby-shower' && <>
      <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.games}</legend><p className="text-sm">{t.gameHint}</p>
        {(d.games ?? []).map((g, i) => { const update = (patch: Partial<Game>) => set({ games: d.games!.map(x => x.id === g.id ? { ...x, ...patch } : x) }); return <div key={g.id} className={row}>
          <label className="grid gap-1">{t.game} {i + 1}<input className={input} required maxLength={120} value={g.name} onChange={e => update({ name: e.target.value })} /></label>
          <label className="grid gap-1">{t.note} {i + 1}<input className={input} maxLength={300} value={g.note} onChange={e => update({ note: e.target.value })} /></label>
          <button type="button" className="app-button app-button--outline min-h-11" onClick={() => set({ games: d.games!.filter(x => x.id !== g.id) })}>{t.remove} {i + 1}</button>
        </div>; })}
        <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || (d.games?.length ?? 0) >= LIST_LIMIT} onClick={() => set({ games: [...(d.games ?? []), { id: newId(), name: '', note: '' }] })}>{t.addGame}</button>
      </fieldset>
    </>}

    {show('other') && keys?.includes('days') && (() => {
      const days = d.days ?? [], volunteers = d.volunteers ?? [];
      const dayLabel = (date: string | null) => date ? new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)) : t.wholeEvent;
      const setDays = (next: EventDay[]) => onChange(withDays(d, next));
      const nextDate = () => { const last = days.at(-1)?.date ?? plan.eventDate ?? today(); if (!days.length) return last; const n = new Date(`${last}T12:00:00Z`); n.setUTCDate(n.getUTCDate() + 1); return n.toISOString().slice(0, 10); };
      return <>
        <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.days}</legend><p className="text-sm">{t.daysHint}</p>
          {days.length > 1 && <p className="font-semibold">{t.daysCount.replace('{count}', String(days.length)).replace('{from}', dayLabel(days[0].date)).replace('{to}', dayLabel(days[days.length - 1].date))}</p>}
          {days.map((x, i) => { const update = (patch: Partial<EventDay>) => (patch.date !== undefined ? setDays : (next: EventDay[]) => set({ days: next }))(days.map(y => y.id === x.id ? { ...y, ...patch } : y)); return <div key={x.id} className={row}>
            <label className="grid gap-1">{t.dayDate} {i + 1}<input className={input} type="date" required value={x.date} onChange={e => { if (e.target.value && !days.some(y => y.id !== x.id && y.date === e.target.value)) update({ date: e.target.value }); }} /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1">{t.open} {i + 1}<input className={input} type="time" value={x.open} onChange={e => update({ open: e.target.value })} /></label>
              <label className="grid gap-1">{t.close} {i + 1}<input className={input} type="time" value={x.close} onChange={e => update({ close: e.target.value })} /></label>
            </div>
            <label className="grid gap-1">{t.dayNote} {i + 1}<input className={input} maxLength={200} value={x.note} onChange={e => update({ note: e.target.value })} /></label>
            <button type="button" className="app-button app-button--outline min-h-11" onClick={() => setDays(days.filter(y => y.id !== x.id))}>{t.remove} {i + 1}</button>
          </div>; })}
          <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || days.length >= DAYS_LIMIT} onClick={() => setDays([...days, { id: newId(), date: nextDate(), open: days.at(-1)?.open ?? '', close: days.at(-1)?.close ?? '', note: '' }])}>{t.addDay}</button>
        </fieldset>
        <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.volunteers}</legend><p className="text-sm">{t.volunteersHint}</p>
          {volunteers.length > 0 && <div className="grid gap-1"><h3 className="font-semibold">{t.coverage}</h3><ul className="grid gap-1">
            {volunteerCoverage(days, volunteers).map(r => <li key={r.id} className={`rounded-xl border bg-white p-2 text-sm${r.confirmed === 0 ? ' font-semibold' : ''}`}>{dayLabel(r.date)}: {r.confirmed + r.pending === 0 ? t.noVolunteers : t.coverageRow.replace('{confirmed}', String(r.confirmed)).replace('{pending}', String(r.pending))}</li>)}
          </ul></div>}
          {!days.length && volunteers.length > 0 && <p className="text-sm">{t.addDaysFirst}</p>}
          {volunteers.map((x, i) => { const update = (patch: Partial<Volunteer>) => set({ volunteers: volunteers.map(y => y.id === x.id ? { ...y, ...patch } : y) }); return <div key={x.id} className={row}>
            <label className="grid gap-1">{t.volunteerName} {i + 1}<input className={input} required maxLength={120} value={x.name} onChange={e => update({ name: e.target.value })} /></label>
            <label className="grid gap-1">{t.volunteerContact} {i + 1}<input className={input} maxLength={120} autoComplete="off" value={x.contact} onChange={e => update({ contact: e.target.value })} /></label>
            <label className="grid gap-1">{t.task} {i + 1}<select className={input} value={x.task} onChange={e => update({ task: e.target.value as Volunteer['task'] })}>{volunteerTasks.map(k => <option key={k} value={k}>{t.tasks[k]}</option>)}</select></label>
            {days.length > 0 && <fieldset className="grid gap-1"><legend className="text-sm">{t.shifts} {i + 1}</legend><div className="flex flex-wrap gap-2">
              {days.map(day => <label key={day.id} className="flex min-h-11 items-center gap-2 rounded-xl border px-2"><input type="checkbox" checked={x.days.includes(day.id)} onChange={e => update({ days: e.target.checked ? [...x.days, day.id] : x.days.filter(y => y !== day.id) })} />{dayLabel(day.date)}</label>)}
            </div></fieldset>}
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={x.confirmed} onChange={e => update({ confirmed: e.target.checked })} />{t.confirmed} {i + 1}</label>
            <button type="button" className="app-button app-button--outline min-h-11" onClick={() => set({ volunteers: volunteers.filter(y => y.id !== x.id) })}>{t.remove} {i + 1}</button>
          </div>; })}
          <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || volunteers.length >= LIST_LIMIT} onClick={() => set({ volunteers: [...volunteers, { id: newId(), name: '', contact: '', task: 'entrance', days: [], confirmed: false }] })}>{t.addVolunteer}</button>
        </fieldset>
      </>;
    })()}
    {hasIncome && <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.income}</legend><p className="text-sm">{t.incomeHint}</p>
      {workspace && (() => { const x = incomeTotals(d.income ?? [], workspaceTotals(workspace).committed); return <>
        <dl className="grid grid-cols-2 gap-2">
          <div className={row}><dt className="text-sm">{t.expectedIncome}</dt><dd className="font-semibold">{money(x.expected)}</dd></div>
          <div className={row}><dt className="text-sm">{t.collectedIncome}</dt><dd className="font-semibold">{money(x.collected)}</dd></div>
          <div className={row}><dt className="text-sm">{t.committedCosts}</dt><dd className="font-semibold">{money(x.committed)}</dd></div>
          <div className={row}><dt className="text-sm">{t.expectedResult}</dt><dd className="font-semibold">{money(x.result)}</dd></div>
        </dl>
        <p className="font-semibold">{x.missing > 0 ? t.breakEvenMissing.replace('{amount}', money(x.missing)) : t.breakEvenOk}</p>
      </>; })()}
      {(d.income ?? []).map((x, i) => { const update = (patch: Partial<Income>) => set({ income: d.income!.map(y => y.id === x.id ? { ...y, ...patch } : y) }); return <div key={x.id} className={row}>
        <label className="grid gap-1">{t.incomeKind} {i + 1}<select className={input} value={x.kind} onChange={e => update({ kind: e.target.value as Income['kind'] })}>{incomeKinds.map(k => <option key={k} value={k}>{t.incomeKinds[k]}</option>)}</select></label>
        <label className="grid gap-1">{t.incomeSource} {i + 1}<input className={input} required maxLength={200} value={x.source} onChange={e => update({ source: e.target.value })} /></label>
        <label className="grid gap-1">{t.amount} {i + 1}<input className={input} type="number" min="0.01" max="99999999.99" step="0.01" value={x.amount || ''} onChange={e => update({ amount: num(e.target.value) })} /></label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={x.received} onChange={e => update({ received: e.target.checked })} />{t.incomeReceived} {i + 1}</label>
        <label className="grid gap-1">{t.date} {i + 1}<input className={input} type="date" value={x.date ?? ''} onChange={e => update({ date: e.target.value || null })} /></label>
        <label className="grid gap-1">{t.note} {i + 1}<input className={input} maxLength={300} value={x.note} onChange={e => update({ note: e.target.value })} /></label>
        <button type="button" className="app-button app-button--outline min-h-11" onClick={() => set({ income: d.income!.filter(y => y.id !== x.id) })}>{t.remove} {i + 1}</button>
      </div>; })}
      <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || (d.income?.length ?? 0) >= LIST_LIMIT} onClick={() => set({ income: [...(d.income ?? []), { id: newId(), kind: 'tickets', source: '', amount: 0, date: null, note: '', received: false }] })}>{t.addIncome}</button>
    </fieldset>}
    {show('other') && eventType === 'club-night' && <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.bookings}</legend><p className="text-sm">{t.bookingHint}</p>
      {(() => { const b = d.booking ?? { url: '', note: '' }, valid = validBookingUrl(b.url.trim()); return <>
        <label className="grid gap-1">{t.bookingUrl}<input className={input} type="url" inputMode="url" maxLength={500} placeholder="https://" aria-invalid={!valid} value={b.url} onChange={e => set({ booking: { ...b, url: e.target.value.trim() } })} /></label>
        {!valid && <p role="alert" className="text-sm">{t.bookingInvalid}</p>}
        <label className="grid gap-1">{t.bookingNote}<input className={input} maxLength={300} value={b.note} onChange={e => set({ booking: { ...b, note: e.target.value } })} /></label>
        {valid && b.url && <a className="app-button app-button--outline min-h-11 w-fit" href={b.url} target="_blank" rel="noopener noreferrer">{t.openBooking}</a>}
      </>; })()}
    </fieldset>}
    {gifts && <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.gifts}</legend><p className="text-sm">{t.giftHint}</p>
        {(d.gifts ?? []).map((g, i) => { const update = (patch: Partial<Gift>) => set({ gifts: d.gifts!.map(x => x.id === g.id ? { ...x, ...patch } : x) }); return <div key={g.id} className={row}>
          <label className="grid gap-1">{t.giftItem} {i + 1}<input className={input} required maxLength={200} value={g.item} onChange={e => update({ item: e.target.value })} /></label>
          <label className="grid gap-1">{t.giver} {i + 1}<input className={input} maxLength={120} value={g.giver} onChange={e => update({ giver: e.target.value })} /></label>
          <label className="grid gap-1">{t.giftStatus} {i + 1}<select className={input} value={g.status} onChange={e => update({ status: e.target.value as Gift['status'] })}>{(Object.keys(t.giftStatuses) as Gift['status'][]).map(k => <option key={k} value={k}>{t.giftStatuses[k]}</option>)}</select></label>
          <button type="button" className="app-button app-button--outline min-h-11" onClick={() => set({ gifts: d.gifts!.filter(x => x.id !== g.id) })}>{t.remove} {i + 1}</button>
        </div>; })}
        <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || (d.gifts?.length ?? 0) >= LIST_LIMIT} onClick={() => set({ gifts: [...(d.gifts ?? []), { id: newId(), item: '', giver: '', status: 'wanted' }] })}>{t.addGift}</button>
      </fieldset>}
    {gifts && <fieldset className="grid min-w-0 gap-3"><legend className="font-semibold">{t.collective}</legend><p className="text-sm">{t.collectiveHint}</p>
      {(() => { const g = d.groupGift ?? { description: '', target: null }, c = d.contributions ?? [], totals = groupGiftTotals(g, c); return <>
        <label className="grid gap-1">{t.giftDescription}<input className={input} maxLength={200} value={g.description} onChange={e => set({ groupGift: { ...g, description: e.target.value } })} /></label>
        <label className="grid gap-1">{t.target}<input className={input} type="number" min="0.01" max="99999999.99" step="0.01" value={g.target ?? ''} onChange={e => set({ groupGift: { ...g, target: e.target.value ? num(e.target.value) || null : null } })} /></label>
        <dl className="grid grid-cols-2 gap-2">
          <div className={row}><dt className="text-sm">{t.collected}</dt><dd className="font-semibold">{money(totals.paid)}</dd></div>
          <div className={row}><dt className="text-sm">{t.promisedQuota}</dt><dd className="font-semibold">{money(totals.promised)}</dd></div>
          {totals.missing !== null && <div className={row}><dt className="text-sm">{t.missing}</dt><dd className="font-semibold">{money(totals.missing)}</dd></div>}
        </dl>
        {c.map((x, i) => { const update = (patch: Partial<Contribution>) => set({ contributions: c.map(y => y.id === x.id ? { ...y, ...patch } : y) }); return <div key={x.id} className={row}>
          <label className="grid gap-1">{t.contributor} {i + 1}<input className={input} required maxLength={120} value={x.name} onChange={e => update({ name: e.target.value })} /></label>
          <label className="grid gap-1">{t.amount} {i + 1}<input className={input} type="number" min="0.01" max="99999999.99" step="0.01" value={x.amount || ''} onChange={e => update({ amount: num(e.target.value) })} /></label>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={x.paid} onChange={e => update({ paid: e.target.checked })} />{t.paidQuota} {i + 1}</label>
          <button type="button" className="app-button app-button--outline min-h-11" onClick={() => set({ contributions: c.filter(y => y.id !== x.id) })}>{t.remove} {i + 1}</button>
        </div>; })}
        <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled || c.length >= LIST_LIMIT} onClick={() => set({ contributions: [...c, { id: newId(), name: '', amount: 0, paid: false }] })}>{t.addContribution}</button>
      </>; })()}
    </fieldset>}
    {split && <SplitExpenses split={d.split ?? emptySplit()} locale={locale} currency={workspace?.currency ?? 'EUR'} disabled={disabled} onChange={split => set({ split })} />}
    {split && <SplitLinkShare eventId={eventId} locale={locale} disabled={disabled} />}
    {needsWorkspace && failed && <p role="alert">{t.summaryError}</p>}
  </section>;
}
