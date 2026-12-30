/**
 * Honeymoon planner (Matrimonio > Viaggio di nozze), 30 December 2026.
 * One plan per event, saved in public.honeymoon_plans through /api/my/honeymoon.
 * Costs can be copied into the wedding budget ("Viaggio di nozze" category of /api/my/expenses);
 * guest contributions stay in the gift list (type "honeymoon"): the app never moves money.
 * Destination figures are rough estimates for two people from Italy, checked against
 * Italian 2025-2026 press coverage of honeymoon spending (Matrimonio.com report: about 6,750 euro
 * abroad, 2,450 in Italy). Popularity: Veratour study of confirmed 2026 honeymoon bookings (USA 56%,
 * of which classic tour 20.4% and USA + Caribbean 14.2%; Japan 18%; East Asia 22.7%; southern and
 * east Africa 9.5%; Indian Ocean 6.5%; Caribbean 5.3%) and the Matrimonio.com ranking (Maldives, USA,
 * Japan, Africa, then Italy). Months: Turisanda's month-by-month honeymoon calendar. Entry rules change, so the page
 * always sends people to the official Viaggiare Sicuri site before booking.
 */

export type HoneymoonStyle = 'relax' | 'balanced' | 'adventure';
export type CostKind = 'flight' | 'stay' | 'transport' | 'activity' | 'food' | 'insurance' | 'documents' | 'extra';
export type CostStatus = 'estimate' | 'booked' | 'paid';
export type DocKey =
  | 'idCard' | 'passport' | 'tickets' | 'esta' | 'evisa' | 'visaArrival' | 'vaccines'
  | 'drivingPermit' | 'insurance' | 'ehic' | 'cards' | 'register';

export type HoneymoonStop = { id: string; place: string; nights: number; note: string };
export type HoneymoonCost = {
  id: string; kind: CostKind; label: string; amount: number; status: CostStatus;
  stopId: string | null; expenseId: string | null;
};
export type CustomDoc = { id: string; label: string; due: string | null; done: boolean };
export type HoneymoonPlan = {
  version: 1;
  budget: number | null;
  departure: string | null;
  days: number;
  style: HoneymoonStyle;
  destinationIds: string[];
  stops: HoneymoonStop[];
  costs: HoneymoonCost[];
  docsDone: DocKey[];
  customDocs: CustomDoc[];
};

export const styles: readonly HoneymoonStyle[] = ['relax', 'balanced', 'adventure'];
export const costKinds: readonly CostKind[] = ['flight', 'stay', 'transport', 'activity', 'food', 'insurance', 'documents', 'extra'];
export const costStatuses: readonly CostStatus[] = ['estimate', 'booked', 'paid'];
export const docKeys: readonly DocKey[] = ['idCard', 'passport', 'tickets', 'esta', 'evisa', 'visaArrival', 'vaccines', 'drivingPermit', 'insurance', 'ehic', 'cards', 'register'];

/** Budget category and subcategories of the wedding budget (src/constants/budgetCategories.ts). */
export const BUDGET_CATEGORY = 'Viaggio di nozze';
export function budgetSubcategory(kind: CostKind): string {
  if (kind === 'insurance') return 'Assicurazioni';
  if (kind === 'documents') return 'Visti / Documenti';
  if (kind === 'activity' || kind === 'food' || kind === 'extra') return 'Extra';
  return 'Quota viaggio';
}

export const LIMITS = { stops: 30, costs: 120, customDocs: 40, text: 200, note: 500, days: 90, nights: 90, amount: 1_000_000 } as const;

export function emptyHoneymoonPlan(): HoneymoonPlan {
  return { version: 1, budget: null, departure: null, days: 10, style: 'balanced', destinationIds: [], stops: [], costs: [], docsDone: [], customDocs: [] };
}

export class HoneymoonPlanError extends Error {
  constructor(readonly code: string) { super(code); }
}

const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function obj(value: unknown, code: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HoneymoonPlanError(code);
  return value as Record<string, unknown>;
}
function text(value: unknown, max: number, code: string, required = false): string {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw new HoneymoonPlanError(code);
  const trimmed = value.trim();
  if (trimmed.length > max || (required && !trimmed)) throw new HoneymoonPlanError(code);
  return trimmed;
}
function int(value: unknown, min: number, max: number, code: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw new HoneymoonPlanError(code);
  return value;
}
function money(value: unknown, code: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > LIMITS.amount) throw new HoneymoonPlanError(code);
  return Math.round(value * 100) / 100;
}
function id(value: unknown, seen: Set<string>, code: string): string {
  if (typeof value !== 'string' || !ID.test(value) || seen.has(value)) throw new HoneymoonPlanError(code);
  seen.add(value);
  return value;
}
function list(value: unknown, max: number, code: string): unknown[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > max) throw new HoneymoonPlanError(code);
  return value;
}
function oneOf<T extends string>(value: unknown, allowed: readonly T[], code: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) throw new HoneymoonPlanError(code);
  return value as T;
}

/** Validates a plan sent by the browser and returns a clean copy (unknown keys dropped). */
export function parseHoneymoonPlan(value: unknown): HoneymoonPlan {
  const input = obj(value, 'HONEYMOON_PLAN_INVALID');
  const budget = input.budget === null || input.budget === undefined ? null : money(input.budget, 'HONEYMOON_BUDGET_INVALID');
  const departure = input.departure === null || input.departure === undefined || input.departure === '' ? null : input.departure;
  if (departure !== null && !isDay(departure)) throw new HoneymoonPlanError('HONEYMOON_DEPARTURE_INVALID');
  const days = int(input.days ?? 10, 1, LIMITS.days, 'HONEYMOON_DAYS_INVALID');
  const style = oneOf(input.style ?? 'balanced', styles, 'HONEYMOON_STYLE_INVALID');
  const destinationIds = [...new Set(list(input.destinationIds, 20, 'HONEYMOON_DESTINATIONS_INVALID').map((d) => {
    if (typeof d !== 'string' || !destinationById.has(d)) throw new HoneymoonPlanError('HONEYMOON_DESTINATIONS_INVALID');
    return d;
  }))];
  const stopIds = new Set<string>();
  const stops = list(input.stops, LIMITS.stops, 'HONEYMOON_STOPS_INVALID').map((raw) => {
    const s = obj(raw, 'HONEYMOON_STOP_INVALID');
    return {
      id: id(s.id, stopIds, 'HONEYMOON_STOP_INVALID'),
      place: text(s.place, LIMITS.text, 'HONEYMOON_STOP_INVALID', true),
      nights: int(s.nights ?? 1, 0, LIMITS.nights, 'HONEYMOON_STOP_INVALID'),
      note: text(s.note, LIMITS.note, 'HONEYMOON_STOP_INVALID'),
    };
  });
  const costIds = new Set<string>();
  const costs = list(input.costs, LIMITS.costs, 'HONEYMOON_COSTS_INVALID').map((raw) => {
    const c = obj(raw, 'HONEYMOON_COST_INVALID');
    const stopId = c.stopId === null || c.stopId === undefined || c.stopId === '' ? null : c.stopId;
    if (stopId !== null && (typeof stopId !== 'string' || !stopIds.has(stopId))) throw new HoneymoonPlanError('HONEYMOON_COST_INVALID');
    const expenseId = c.expenseId === null || c.expenseId === undefined ? null : c.expenseId;
    if (expenseId !== null && (typeof expenseId !== 'string' || !UUID.test(expenseId))) throw new HoneymoonPlanError('HONEYMOON_COST_INVALID');
    return {
      id: id(c.id, costIds, 'HONEYMOON_COST_INVALID'),
      kind: oneOf(c.kind, costKinds, 'HONEYMOON_COST_INVALID'),
      label: text(c.label, LIMITS.text, 'HONEYMOON_COST_INVALID'),
      amount: money(c.amount ?? 0, 'HONEYMOON_COST_INVALID'),
      status: oneOf(c.status ?? 'estimate', costStatuses, 'HONEYMOON_COST_INVALID'),
      stopId: stopId as string | null,
      expenseId: expenseId as string | null,
    };
  });
  const docsDone = [...new Set(list(input.docsDone, docKeys.length, 'HONEYMOON_DOCS_INVALID').map((d) => oneOf(d, docKeys, 'HONEYMOON_DOCS_INVALID')))];
  const docIds = new Set<string>();
  const customDocs = list(input.customDocs, LIMITS.customDocs, 'HONEYMOON_DOCS_INVALID').map((raw) => {
    const d = obj(raw, 'HONEYMOON_DOCS_INVALID');
    const due = d.due === null || d.due === undefined || d.due === '' ? null : d.due;
    if (due !== null && !isDay(due)) throw new HoneymoonPlanError('HONEYMOON_DOCS_INVALID');
    if (typeof d.done !== 'boolean') throw new HoneymoonPlanError('HONEYMOON_DOCS_INVALID');
    return { id: id(d.id, docIds, 'HONEYMOON_DOCS_INVALID'), label: text(d.label, LIMITS.text, 'HONEYMOON_DOCS_INVALID', true), due: due as string | null, done: d.done };
  });
  return { version: 1, budget, departure: departure as string | null, days, style, destinationIds, stops, costs, docsDone, customDocs };
}

/** Reads a stored plan, falling back to an empty one if it is damaged (never blocks the page). */
export function storedHoneymoonPlan(value: unknown): HoneymoonPlan {
  try { return parseHoneymoonPlan(value ?? {}); } catch { return emptyHoneymoonPlan(); }
}

export type Region = 'italy' | 'europe' | 'ocean' | 'asia' | 'americas' | 'africa' | 'middleEast' | 'oceania';
export type Destination = {
  id: string;
  region: Region;
  /** Months with the best weather, 1-12. */
  bestMonths: number[];
  /** Rough daily cost on the ground for two people, mid-range (stay, meals, local moves), in euro. */
  dailyCouple: number;
  /** Rough return flights for two people from Italy, in euro. */
  flightsCouple: number;
  flightHours: number;
  styles: HoneymoonStyle[];
  docs: DocKey[];
  /** How often Italian couples pick it: 3 = among the top choices, 0 = no data. */
  popularity?: 0 | 1 | 2 | 3;
  /** Departure months in which tour operators list it among the honeymoon favourites. */
  topMonths?: number[];
  names: Record<'it' | 'en' | 'fr' | 'es' | 'de', string>;
};

const EU: DocKey[] = ['idCard'];
export const destinations: readonly Destination[] = [
  { id: 'italy-south', region: 'italy', bestMonths: [5, 6, 7, 8, 9, 10], dailyCouple: 230, flightsCouple: 200, flightHours: 1.5, styles: ['relax', 'balanced'], docs: EU, popularity: 2, topMonths: [6, 7, 8, 9],
    names: { it: 'Italia: Sicilia, Puglia o Costiera', en: 'Italy: Sicily, Apulia or Amalfi Coast', fr: 'Italie : Sicile, Pouilles ou côte amalfitaine', es: 'Italia: Sicilia, Apulia o Costa Amalfitana', de: 'Italien: Sizilien, Apulien oder Amalfiküste' } },
  { id: 'greece', region: 'europe', bestMonths: [5, 6, 7, 8, 9, 10], dailyCouple: 210, flightsCouple: 350, flightHours: 2.5, styles: ['relax', 'balanced'], docs: EU, popularity: 0,
    names: { it: 'Isole greche', en: 'Greek islands', fr: 'Îles grecques', es: 'Islas griegas', de: 'Griechische Inseln' } },
  { id: 'canary', region: 'europe', bestMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], dailyCouple: 190, flightsCouple: 350, flightHours: 4.5, styles: ['relax', 'balanced'], docs: EU,
    names: { it: 'Isole Canarie', en: 'Canary Islands', fr: 'Îles Canaries', es: 'Islas Canarias', de: 'Kanarische Inseln' } },
  { id: 'portugal-azores', region: 'europe', bestMonths: [5, 6, 7, 8, 9], dailyCouple: 190, flightsCouple: 500, flightHours: 4.5, styles: ['balanced', 'adventure'], docs: EU,
    names: { it: 'Portogallo e Azzorre', en: 'Portugal and the Azores', fr: 'Portugal et Açores', es: 'Portugal y Azores', de: 'Portugal und Azoren' } },
  { id: 'iceland', region: 'europe', bestMonths: [6, 7, 8], dailyCouple: 420, flightsCouple: 600, flightHours: 4, styles: ['adventure'], docs: [...EU, 'drivingPermit'], popularity: 0, topMonths: [7],
    names: { it: 'Islanda on the road', en: 'Iceland road trip', fr: 'Islande en road trip', es: 'Islandia en coche', de: 'Island-Rundreise' } },
  { id: 'maldives', region: 'ocean', bestMonths: [11, 12, 1, 2, 3, 4], dailyCouple: 700, flightsCouple: 1400, flightHours: 10, styles: ['relax'], docs: ['passport', 'tickets', 'insurance'], popularity: 2, topMonths: [1, 11, 12],
    names: { it: 'Maldive', en: 'Maldives', fr: 'Maldives', es: 'Maldivas', de: 'Malediven' } },
  { id: 'seychelles', region: 'ocean', bestMonths: [4, 5, 10, 11], dailyCouple: 650, flightsCouple: 1500, flightHours: 11, styles: ['relax', 'balanced'], docs: ['passport', 'tickets', 'evisa', 'insurance'], popularity: 1, topMonths: [5, 10],
    names: { it: 'Seychelles', en: 'Seychelles', fr: 'Seychelles', es: 'Seychelles', de: 'Seychellen' } },
  { id: 'mauritius', region: 'ocean', bestMonths: [5, 6, 7, 8, 9, 10, 11], dailyCouple: 450, flightsCouple: 1500, flightHours: 12, styles: ['relax', 'balanced'], docs: ['passport', 'tickets', 'insurance'], popularity: 1, topMonths: [3, 12],
    names: { it: 'Mauritius', en: 'Mauritius', fr: 'Île Maurice', es: 'Mauricio', de: 'Mauritius' } },
  { id: 'polynesia', region: 'oceania', bestMonths: [5, 6, 7, 8, 9, 10], dailyCouple: 800, flightsCouple: 2800, flightHours: 22, styles: ['relax'], docs: ['passport', 'tickets', 'esta', 'insurance'], popularity: 1, topMonths: [2, 7, 9],
    names: { it: 'Polinesia francese', en: 'French Polynesia', fr: 'Polynésie française', es: 'Polinesia Francesa', de: 'Französisch-Polynesien' } },
  { id: 'thailand', region: 'asia', bestMonths: [11, 12, 1, 2, 3], dailyCouple: 200, flightsCouple: 1300, flightHours: 13, styles: ['balanced', 'adventure'], docs: ['passport', 'tickets', 'evisa', 'insurance', 'vaccines'], popularity: 1, topMonths: [1, 11],
    names: { it: 'Thailandia', en: 'Thailand', fr: 'Thaïlande', es: 'Tailandia', de: 'Thailand' } },
  { id: 'bali', region: 'asia', bestMonths: [5, 6, 7, 8, 9], dailyCouple: 220, flightsCouple: 1500, flightHours: 17, styles: ['relax', 'balanced'], docs: ['passport', 'tickets', 'visaArrival', 'insurance', 'vaccines'], popularity: 1, topMonths: [4, 5, 8],
    names: { it: 'Bali e Indonesia', en: 'Bali and Indonesia', fr: 'Bali et Indonésie', es: 'Bali e Indonesia', de: 'Bali und Indonesien' } },
  { id: 'japan', region: 'asia', bestMonths: [3, 4, 5, 10, 11], dailyCouple: 380, flightsCouple: 1500, flightHours: 14, styles: ['balanced', 'adventure'], docs: ['passport', 'tickets', 'insurance', 'drivingPermit'], popularity: 3, topMonths: [3, 10],
    names: { it: 'Giappone', en: 'Japan', fr: 'Japon', es: 'Japón', de: 'Japan' } },
  { id: 'usa', region: 'americas', bestMonths: [4, 5, 6, 9, 10], dailyCouple: 420, flightsCouple: 1300, flightHours: 10, styles: ['balanced', 'adventure'], docs: ['passport', 'tickets', 'esta', 'insurance', 'drivingPermit'], popularity: 3, topMonths: [4, 9],
    names: { it: 'Stati Uniti on the road', en: 'USA road trip', fr: 'Road trip aux États-Unis', es: 'Estados Unidos en coche', de: 'USA-Rundreise' } },
  { id: 'mexico', region: 'americas', bestMonths: [11, 12, 1, 2, 3, 4], dailyCouple: 250, flightsCouple: 1300, flightHours: 12, styles: ['relax', 'adventure'], docs: ['passport', 'tickets', 'insurance'], popularity: 1, topMonths: [2],
    names: { it: 'Messico e Yucatán', en: 'Mexico and Yucatán', fr: 'Mexique et Yucatán', es: 'México y Yucatán', de: 'Mexiko und Yucatán' } },
  { id: 'caribbean', region: 'americas', bestMonths: [12, 1, 2, 3, 4], dailyCouple: 300, flightsCouple: 1200, flightHours: 10, styles: ['relax'], docs: ['passport', 'tickets', 'insurance'], popularity: 2,
    names: { it: 'Caraibi', en: 'Caribbean', fr: 'Caraïbes', es: 'Caribe', de: 'Karibik' } },
  { id: 'costa-rica', region: 'americas', bestMonths: [12, 1, 2, 3, 4], dailyCouple: 260, flightsCouple: 1300, flightHours: 15, styles: ['adventure'], docs: ['passport', 'tickets', 'insurance', 'vaccines'], popularity: 0, topMonths: [12],
    names: { it: 'Costa Rica', en: 'Costa Rica', fr: 'Costa Rica', es: 'Costa Rica', de: 'Costa Rica' } },
  { id: 'safari-zanzibar', region: 'africa', bestMonths: [6, 7, 8, 9, 10, 1, 2], dailyCouple: 480, flightsCouple: 1300, flightHours: 9, styles: ['adventure', 'relax'], docs: ['passport', 'tickets', 'evisa', 'vaccines', 'insurance'], popularity: 2, topMonths: [6, 7],
    names: { it: 'Safari in Kenya o Tanzania e Zanzibar', en: 'Kenya or Tanzania safari and Zanzibar', fr: 'Safari au Kenya ou en Tanzanie et Zanzibar', es: 'Safari en Kenia o Tanzania y Zanzíbar', de: 'Safari in Kenia oder Tansania und Sansibar' } },
  { id: 'south-africa', region: 'africa', bestMonths: [10, 11, 12, 1, 2, 3, 4], dailyCouple: 300, flightsCouple: 1400, flightHours: 12, styles: ['adventure', 'balanced'], docs: ['passport', 'tickets', 'insurance', 'drivingPermit'], popularity: 1, topMonths: [10, 12],
    names: { it: 'Sudafrica', en: 'South Africa', fr: 'Afrique du Sud', es: 'Sudáfrica', de: 'Südafrika' } },
  { id: 'dubai-oman', region: 'middleEast', bestMonths: [11, 12, 1, 2, 3], dailyCouple: 360, flightsCouple: 600, flightHours: 6, styles: ['relax', 'balanced'], docs: ['passport', 'tickets', 'insurance'], popularity: 0, topMonths: [1, 11],
    names: { it: 'Dubai e Oman', en: 'Dubai and Oman', fr: 'Dubaï et Oman', es: 'Dubái y Omán', de: 'Dubai und Oman' } },
  { id: 'australia', region: 'oceania', bestMonths: [9, 10, 11, 3, 4, 5], dailyCouple: 380, flightsCouple: 2000, flightHours: 22, styles: ['adventure', 'balanced'], docs: ['passport', 'tickets', 'evisa', 'insurance', 'drivingPermit'], popularity: 0, topMonths: [6, 8],
    names: { it: 'Australia', en: 'Australia', fr: 'Australie', es: 'Australia', de: 'Australien' } },
  { id: 'usa-caribbean', region: 'americas', bestMonths: [4, 5, 10, 11, 12], dailyCouple: 380, flightsCouple: 1500, flightHours: 10, styles: ['balanced', 'relax'], docs: ['passport', 'tickets', 'esta', 'insurance'], popularity: 3, topMonths: [4, 5, 10, 11],
    names: { it: 'Stati Uniti e mare ai Caraibi', en: 'USA and a Caribbean beach', fr: 'États-Unis et plage aux Caraïbes', es: 'Estados Unidos y playa en el Caribe', de: 'USA und Karibikstrand' } },
  { id: 'canada', region: 'americas', bestMonths: [6, 7, 8, 9, 10], dailyCouple: 380, flightsCouple: 1300, flightHours: 9, styles: ['adventure', 'balanced'], docs: ['passport', 'tickets', 'evisa', 'insurance', 'drivingPermit'], popularity: 0, topMonths: [6, 10],
    names: { it: 'Canada', en: 'Canada', fr: 'Canada', es: 'Canadá', de: 'Kanada' } },
  { id: 'vietnam', region: 'asia', bestMonths: [2, 3, 4, 11, 12], dailyCouple: 180, flightsCouple: 1200, flightHours: 14, styles: ['adventure', 'balanced'], docs: ['passport', 'tickets', 'evisa', 'insurance', 'vaccines'], popularity: 1, topMonths: [3],
    names: { it: 'Vietnam', en: 'Vietnam', fr: 'Viêt Nam', es: 'Vietnam', de: 'Vietnam' } },
  { id: 'sri-lanka-maldives', region: 'asia', bestMonths: [12, 1, 2, 3, 4], dailyCouple: 380, flightsCouple: 1300, flightHours: 12, styles: ['balanced', 'relax'], docs: ['passport', 'tickets', 'evisa', 'insurance', 'vaccines'], popularity: 1, topMonths: [2],
    names: { it: 'Sri Lanka e Maldive', en: 'Sri Lanka and the Maldives', fr: 'Sri Lanka et Maldives', es: 'Sri Lanka y Maldivas', de: 'Sri Lanka und Malediven' } },
];
const destinationById = new Map(destinations.map((d) => [d.id, d]));
export function destinationFor(idValue: string): Destination | undefined { return destinationById.get(idValue); }
export function destinationName(d: Destination, locale: string): string {
  return d.names[(locale in d.names ? locale : 'it') as keyof Destination['names']];
}

export type Suggestion = {
  destination: Destination;
  estimate: number;
  inSeason: boolean;
  withinBudget: boolean | null;
  styleMatch: boolean;
  /** Among the destinations Italian couples choose most (Veratour 2025-2026 bookings, Matrimonio.com report). */
  popular: boolean;
  /** Listed by tour operators among the favourites for this departure month. */
  topForMonth: boolean;
  score: number;
};

export function monthOf(day: string | null): number | null {
  return day && isDay(day) ? Number(day.slice(5, 7)) : null;
}

export function estimateTrip(d: Destination, days: number): number {
  return Math.round((d.flightsCouple + d.dailyCouple * days) / 50) * 50;
}

/** Ranks destinations by season, budget and style. Short trips penalise long-haul flights. */
export function suggestDestinations(plan: Pick<HoneymoonPlan, 'budget' | 'days' | 'style' | 'departure'>, limit = 6): Suggestion[] {
  const month = monthOf(plan.departure);
  return destinations.map((destination) => {
    const estimate = estimateTrip(destination, plan.days);
    const inSeason = month === null ? true : destination.bestMonths.includes(month);
    const withinBudget = plan.budget === null || plan.budget <= 0 ? null : estimate <= plan.budget * 1.05;
    const styleMatch = destination.styles.includes(plan.style);
    const popular = (destination.popularity ?? 0) >= 2;
    const topForMonth = month !== null && (destination.topMonths ?? []).includes(month);
    let score = 0;
    score += [0, 0.5, 1, 1.5][destination.popularity ?? 0];
    if (topForMonth) score += 1.5;
    if (inSeason) score += 3;
    if (withinBudget === true) score += 3;
    if (withinBudget === false) score -= plan.budget !== null && estimate > plan.budget * 1.4 ? 4 : 2;
    if (styleMatch) score += 2;
    if (plan.days < 8 && destination.flightHours > 9) score -= 2;
    if (plan.days >= 14 && destination.flightHours > 9) score += 1;
    if (withinBudget === true && plan.budget) score += Math.min(1, estimate / plan.budget);
    return { destination, estimate, inSeason, withinBudget, styleMatch, popular, topForMonth, score };
  }).sort((a, b) => b.score - a.score || a.estimate - b.estimate).slice(0, limit);
}

export type DocItem = { key: DocKey; due: string | null; done: boolean; overdue: boolean };
/** Days before departure by which each document should be ready. */
export const docLeadDays: Record<DocKey, number> = {
  passport: 90, idCard: 60, tickets: 60, vaccines: 45, esta: 30, evisa: 30, visaArrival: 14,
  drivingPermit: 30, insurance: 21, ehic: 14, cards: 7, register: 7,
};

function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Document checklist for the chosen destinations, earliest deadline first. */
export function documentChecklist(plan: HoneymoonPlan, today: string): DocItem[] {
  const keys = new Set<DocKey>(['tickets', 'insurance', 'cards']);
  const chosen = plan.destinationIds.map(destinationFor).filter((d): d is Destination => Boolean(d));
  let outsideEu = chosen.length === 0;
  for (const d of chosen) {
    for (const k of d.docs) keys.add(k);
    if (!d.docs.includes('idCard')) outsideEu = true;
  }
  if (chosen.length === 0) keys.add('passport');
  if (chosen.some((d) => d.docs.includes('idCard'))) keys.add('ehic');
  if (outsideEu) keys.add('register');
  if (keys.has('passport')) keys.delete('idCard');
  return docKeys.filter((k) => keys.has(k)).map((key) => {
    const due = plan.departure ? addDays(plan.departure, -docLeadDays[key]) : null;
    const done = plan.docsDone.includes(key);
    return { key, due, done, overdue: !done && due !== null && due < today };
  }).sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || docKeys.indexOf(a.key) - docKeys.indexOf(b.key));
}

export type Totals = { planned: number; booked: number; paid: number; nights: number; remaining: number | null };
export function planTotals(plan: HoneymoonPlan): Totals {
  const sum = (status?: CostStatus) => plan.costs.filter((c) => !status || c.status === status).reduce((s, c) => s + c.amount, 0);
  const planned = Math.round(sum() * 100) / 100;
  return {
    planned,
    booked: Math.round((sum('booked') + sum('paid')) * 100) / 100,
    paid: Math.round(sum('paid') * 100) / 100,
    nights: plan.stops.reduce((s, x) => s + x.nights, 0),
    remaining: plan.budget === null ? null : Math.round((plan.budget - planned) * 100) / 100,
  };
}

/** A new id that is valid for the stored plan. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Departure suggested from the wedding date: the day after. */
export function defaultDeparture(eventDate: string | null): string | null {
  return eventDate && isDay(eventDate.slice(0, 10)) ? addDays(eventDate.slice(0, 10), 1) : null;
}

export const OFFICIAL_TRAVEL_INFO = 'https://www.viaggiaresicuri.it/';
