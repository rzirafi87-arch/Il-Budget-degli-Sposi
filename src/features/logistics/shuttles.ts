/**
 * Guest buses and shuttles for the wedding (Rocco, 1 January 2027: "Bus e navette").
 * One plan per event, saved in public.event_logistics.shuttles through /api/my/logistics/shuttles.
 * A plan lists the runs (outbound, between ceremony and reception, return), each with its
 * vehicle, seats, company, stops and times, and the guests riding each run from which stop.
 * Costs can be copied into the wedding budget ("Trasporti" > "Navette ospiti"): the app never
 * books or pays anything. In Italy buses with a driver are hired only from companies licensed
 * for "noleggio con conducente" (NCC bus), listed in the regional registers.
 */

export type ShuttleLeg = 'outbound' | 'between' | 'return';
export type ShuttleVehicle = 'bus' | 'minibus' | 'van' | 'car';
export type ShuttleStop = { id: string; place: string; time: string; note: string };
export type ShuttleRun = {
  id: string;
  label: string;
  leg: ShuttleLeg;
  vehicle: ShuttleVehicle;
  seats: number;
  company: string;
  contact: string;
  cost: number | null;
  expenseId: string | null;
  stops: ShuttleStop[];
};
/** A guest on a run, getting on (outbound/between) or off (return) at one of its stops. */
export type ShuttleRider = { guestId: string; runId: string; stopId: string | null };
export type ShuttlePlan = { version: 1; runs: ShuttleRun[]; riders: ShuttleRider[] };

export const legs: readonly ShuttleLeg[] = ['outbound', 'between', 'return'];
export const vehicles: readonly ShuttleVehicle[] = ['bus', 'minibus', 'van', 'car'];
/** Usual seats for each vehicle, used as the starting value of a new run. */
export const defaultSeats: Record<ShuttleVehicle, number> = { bus: 54, minibus: 19, van: 8, car: 4 };

export const BUDGET_CATEGORY = 'Trasporti';
export const BUDGET_SUBCATEGORY = 'Navette ospiti';

export const LIMITS = { runs: 20, stops: 12, riders: 2000, text: 120, note: 300, seats: 99 } as const;

export class ShuttlePlanError extends Error {
  constructor(readonly code: 'INVALID_SHUTTLE_PLAN') {
    super(code);
  }
}

export function emptyShuttlePlan(): ShuttlePlan {
  return { version: 1, runs: [], riders: [] };
}

const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIME = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
// Control characters are never valid in the saved texts.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

function fail(): never {
  throw new ShuttlePlanError('INVALID_SHUTTLE_PLAN');
}
function obj(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) fail();
  return v as Record<string, unknown>;
}
function arr(v: unknown, max: number): unknown[] {
  if (!Array.isArray(v) || v.length > max) fail();
  return v;
}
function text(v: unknown, max: number): string {
  if (typeof v !== 'string' || v.length > max || CONTROL.test(v)) fail();
  return v.trim();
}
function id(v: unknown): string {
  if (typeof v !== 'string' || !ID.test(v)) fail();
  return v;
}
function oneOf<T extends string>(v: unknown, list: readonly T[]): T {
  if (typeof v !== 'string' || !(list as readonly string[]).includes(v)) fail();
  return v as T;
}

/** Validates a plan sent by the browser. Unknown keys are dropped, anything malformed is refused. */
export function parseShuttlePlan(input: unknown): ShuttlePlan {
  const p = obj(input);
  const runIds = new Set<string>();
  const stopsOfRun = new Map<string, Set<string>>();
  const runs = arr(p.runs, LIMITS.runs).map((raw): ShuttleRun => {
    const r = obj(raw);
    const runId = id(r.id);
    if (runIds.has(runId)) fail();
    runIds.add(runId);
    const seats = r.seats;
    if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1 || seats > LIMITS.seats) fail();
    let cost: number | null = null;
    if (r.cost !== null && r.cost !== undefined) {
      if (typeof r.cost !== 'number' || !Number.isFinite(r.cost) || r.cost < 0 || r.cost > 1_000_000) fail();
      cost = Math.round(r.cost * 100) / 100;
    }
    let expenseId: string | null = null;
    if (r.expenseId !== null && r.expenseId !== undefined) {
      if (typeof r.expenseId !== 'string' || !UUID.test(r.expenseId)) fail();
      expenseId = r.expenseId;
    }
    const stopIds = new Set<string>();
    const stops = arr(r.stops, LIMITS.stops).map((rawStop): ShuttleStop => {
      const s = obj(rawStop);
      const stopId = id(s.id);
      if (stopIds.has(stopId)) fail();
      stopIds.add(stopId);
      const time = text(s.time, 5);
      if (time && !TIME.test(time)) fail();
      return { id: stopId, place: text(s.place, LIMITS.text), time, note: text(s.note, LIMITS.note) };
    });
    stopsOfRun.set(runId, stopIds);
    return {
      id: runId,
      label: text(r.label, LIMITS.text),
      leg: oneOf(r.leg, legs),
      vehicle: oneOf(r.vehicle, vehicles),
      seats,
      company: text(r.company, LIMITS.text),
      contact: text(r.contact, LIMITS.text),
      cost,
      expenseId,
      stops,
    };
  });
  const seen = new Set<string>();
  const riders = arr(p.riders, LIMITS.riders).map((raw): ShuttleRider => {
    const r = obj(raw);
    if (typeof r.guestId !== 'string' || !UUID.test(r.guestId)) fail();
    const runId = id(r.runId);
    if (!runIds.has(runId)) fail();
    const key = `${r.guestId}:${runId}`;
    if (seen.has(key)) fail();
    seen.add(key);
    let stopId: string | null = null;
    if (r.stopId !== null && r.stopId !== undefined) {
      stopId = id(r.stopId);
      if (!stopsOfRun.get(runId)?.has(stopId)) fail();
    }
    return { guestId: r.guestId, runId, stopId };
  });
  return { version: 1, runs, riders };
}

/** A stored plan read back from the database: an unreadable one starts empty instead of breaking the page. */
export function storedShuttlePlan(value: unknown): ShuttlePlan | null {
  if (!value || typeof value !== 'object' || Object.keys(value as object).length === 0) return null;
  try {
    return parseShuttlePlan(value);
  } catch {
    return emptyShuttlePlan();
  }
}

/** Removes the riders whose guest no longer exists (deleted from the guest list). */
export function withoutMissingGuests(plan: ShuttlePlan, guestIds: Iterable<string>): ShuttlePlan {
  const ids = new Set(guestIds);
  const riders = plan.riders.filter((r) => ids.has(r.guestId));
  return riders.length === plan.riders.length ? plan : { ...plan, riders };
}

export type RunSummary = { runId: string; riders: number; free: number; over: number; byStop: Record<string, number>; noStop: number };
export function runSummary(plan: ShuttlePlan, run: ShuttleRun): RunSummary {
  const riders = plan.riders.filter((r) => r.runId === run.id);
  const byStop: Record<string, number> = {};
  let noStop = 0;
  for (const r of riders) {
    if (r.stopId) byStop[r.stopId] = (byStop[r.stopId] ?? 0) + 1;
    else noStop += 1;
  }
  return { runId: run.id, riders: riders.length, free: Math.max(0, run.seats - riders.length), over: Math.max(0, riders.length - run.seats), byStop, noStop };
}

export type GuestTrip = { guestId: string; outbound: boolean; return: boolean; runs: string[] };
/**
 * Who has a seat to get there and to get back. Guests on an outbound (or between) run
 * without a return run are the usual mistake at the end of the night.
 */
export function guestTrips(plan: ShuttlePlan): Map<string, GuestTrip> {
  const legOf = new Map(plan.runs.map((r) => [r.id, r.leg]));
  const out = new Map<string, GuestTrip>();
  for (const r of plan.riders) {
    const trip = out.get(r.guestId) ?? { guestId: r.guestId, outbound: false, return: false, runs: [] };
    const leg = legOf.get(r.runId);
    if (leg === 'return') trip.return = true;
    else if (leg) trip.outbound = true;
    trip.runs.push(r.runId);
    out.set(r.guestId, trip);
  }
  return out;
}

export type ShuttleTotals = { runs: number; seats: number; riders: number; guests: number; cost: number; inBudget: number; missingReturn: number; missingOutbound: number; overbooked: number };
export function shuttleTotals(plan: ShuttlePlan): ShuttleTotals {
  const trips = [...guestTrips(plan).values()];
  const hasReturnRuns = plan.runs.some((r) => r.leg === 'return');
  const hasOutboundRuns = plan.runs.some((r) => r.leg !== 'return');
  return {
    runs: plan.runs.length,
    seats: plan.runs.reduce((s, r) => s + r.seats, 0),
    riders: plan.riders.length,
    guests: trips.length,
    cost: Math.round(plan.runs.reduce((s, r) => s + (r.cost ?? 0), 0) * 100) / 100,
    inBudget: Math.round(plan.runs.filter((r) => r.expenseId).reduce((s, r) => s + (r.cost ?? 0), 0) * 100) / 100,
    missingReturn: hasReturnRuns ? trips.filter((t) => t.outbound && !t.return).length : 0,
    missingOutbound: hasOutboundRuns ? trips.filter((t) => t.return && !t.outbound).length : 0,
    overbooked: plan.runs.filter((r) => runSummary(plan, r).over > 0).length,
  };
}

/** Stops in time order; stops without a time keep their place at the end. */
export function orderedStops(run: ShuttleRun): ShuttleStop[] {
  return [...run.stops].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
}

/** A new id that is valid for the stored plan. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Starting plan suggested from the chosen ceremony place and reception: one bus there,
 * one between the two places (only when they differ) and one back at the end of the night.
 */
export function suggestedRuns(input: { ceremony: string; reception: string; labels: Record<ShuttleLeg, string>; meeting: string }): ShuttleRun[] {
  const make = (leg: ShuttleLeg, stops: Omit<ShuttleStop, 'id'>[]): ShuttleRun => ({
    id: newId('run'), label: input.labels[leg], leg, vehicle: 'bus', seats: defaultSeats.bus, company: '', contact: '', cost: null, expenseId: null,
    stops: stops.map((s) => ({ ...s, id: newId('stop') })),
  });
  const ceremony = input.ceremony.trim();
  const reception = input.reception.trim();
  const runs = [make('outbound', [{ place: input.meeting, time: '', note: '' }, { place: ceremony, time: '', note: '' }])];
  if (ceremony && reception && ceremony.toLocaleLowerCase() !== reception.toLocaleLowerCase()) {
    runs.push(make('between', [{ place: ceremony, time: '', note: '' }, { place: reception, time: '', note: '' }]));
  }
  runs.push(make('return', [{ place: reception || ceremony, time: '', note: '' }, { place: input.meeting, time: '', note: '' }]));
  return runs;
}

/** Plain text of one run for the driver or for the guests (names only when asked). */
export function runText(plan: ShuttlePlan, run: ShuttleRun, names: Map<string, string>, opts: { withNames: boolean; noTime: string; noStop: string; seatsLine: string }): string {
  const lines = [run.label];
  const riders = plan.riders.filter((r) => r.runId === run.id);
  for (const stop of orderedStops(run)) {
    lines.push(`${stop.time || opts.noTime} · ${stop.place || '—'}${stop.note ? ` (${stop.note})` : ''}`);
    if (opts.withNames) {
      const here = riders.filter((r) => r.stopId === stop.id).map((r) => names.get(r.guestId) ?? '').filter(Boolean).sort();
      if (here.length) lines.push(`   ${here.join(', ')}`);
    }
  }
  if (opts.withNames) {
    const loose = riders.filter((r) => !r.stopId).map((r) => names.get(r.guestId) ?? '').filter(Boolean).sort();
    if (loose.length) lines.push(`${opts.noStop}: ${loose.join(', ')}`);
    lines.push(opts.seatsLine);
  }
  return lines.join('\n');
}
