import type { CelebrationType } from './model';

/**
 * National example budgets (29 December 2026 request): one indicative total per event type
 * and country, split across the event's guided expense categories.
 *
 * Italy is the base. Totals are estimates built from Italian price references of 2017-2026
 * (Federconsumatori via InvestireOggi for First Communion, Areasosta for graduation parties,
 * DiLei for 18th birthdays, Panorama for hen and stag trips, Il Post for village festivals)
 * and from usual per-guest restaurant and buffet prices. They are not averages of a survey.
 * Other countries reuse the same event shape, scaled by an approximate price level against
 * Italy and converted to the local currency, then rounded. Nothing here is saved: the user
 * may only copy the total into the event budget. Sources: docs/budget-di-esempio/FONTI.md.
 */
export type ExampleCountry = 'IT' | 'ES' | 'FR' | 'DE' | 'GB' | 'US' | 'AE' | 'JP' | 'MX' | 'BR' | 'IN';
type Base = { guests: number; total: number; split: Record<string, number> };
/** The 24 celebrations plus the three events with their own planners (29 December 2026). */
export type ExampleEventType = CelebrationType | 'wedding' | 'baptism' | 'eighteenth';

const base: Record<ExampleEventType, Base> = {
  // Wedding: Italian press of 2025-2026 puts the average above 23,000-25,000 euros (DiLei, matrimonio.com).
  wedding: { guests: 100, total: 25000, split: { venue: 10, food: 35, outfit: 10, photo: 8, decor: 6, music: 4, invites: 2, favors: 3, ring: 4, transport: 2, ceremony: 1, honeymoon: 15 } },
  baptism: { guests: 40, total: 2500, split: { ceremony: 2, outfit: 6, venue: 5, adultMeal: 48, childMeal: 4, cake: 8, decor: 6, photo: 10, gifts: 10, invites: 1 } },
  eighteenth: { guests: 60, total: 2500, split: { venue: 25, food: 30, drinks: 12, cake: 6, decor: 7, music: 12, photo: 5, invites: 1, outfit: 2 } },
  birthday: { guests: 30, total: 900, split: { venue: 20, food: 35, drinks: 12, cake: 8, decor: 7, music: 10, photo: 3, invites: 1, favors: 2, outfit: 2 } },
  fifty: { guests: 60, total: 3000, split: { venue: 20, food: 38, drinks: 10, cake: 6, decor: 7, music: 10, photo: 5, invites: 1, favors: 2, outfit: 1 } },
  'bachelor-party': { guests: 10, total: 3000, split: { meal: 30, activity: 25, transport: 15, accommodation: 20, materials: 5, extras: 5 } },
  'bachelorette-party': { guests: 10, total: 3000, split: { meal: 30, activity: 25, transport: 15, accommodation: 20, materials: 5, extras: 5 } },
  graduation: { guests: 30, total: 1200, split: { venue: 10, adultMeal: 45, drinks: 10, cake: 8, laurel: 5, papyrus: 4, photo: 8, music: 6, invites: 2, transport: 2 } },
  communion: { guests: 50, total: 6000, split: { venue: 3, adultMeal: 45, childMeal: 7, cake: 6, decor: 6, kids: 5, photo: 12, gifts: 10, outfit: 5, invites: 1 } },
  confirmation: { guests: 50, total: 5000, split: { ceremony: 2, outfit: 8, venue: 3, adultMeal: 45, childMeal: 5, cake: 6, decor: 6, photo: 12, transport: 1, gifts: 11, invites: 1 } },
  anniversary: { guests: 40, total: 3000, split: { venue: 10, food: 50, cake: 7, decor: 9, photo: 10, music: 8, transport: 2, invites: 2, ceremony: 2 } },
  'gender-reveal': { guests: 25, total: 800, split: { venue: 15, food: 30, drinks: 10, cake: 12, decor: 12, reveal: 10, photo: 6, invites: 1, favors: 4 } },
  'baby-shower': { guests: 25, total: 800, split: { venue: 15, food: 30, drinks: 10, cake: 12, decor: 13, activity: 6, favors: 6, photo: 6, invites: 2 } },
  retirement: { guests: 40, total: 2000, split: { venue: 12, food: 45, drinks: 10, cake: 6, decor: 5, present: 10, music: 6, photo: 4, invites: 2 } },
  'engagement-party': { guests: 50, total: 4000, split: { venue: 15, food: 40, drinks: 10, cake: 6, decor: 9, music: 8, photo: 7, outfit: 4, invites: 1 } },
  proposal: { guests: 2, total: 4500, split: { ring: 70, venue: 5, food: 8, cake: 1, decor: 6, music: 3, photo: 4, transport: 2, outfit: 1 } },
  corporate: { guests: 100, total: 15000, split: { venue: 18, food: 30, drinks: 6, audio: 12, speakers: 6, staff: 6, activity: 6, music: 3, decor: 4, materials: 3, invites: 1, transport: 3, permits: 2 } },
  'bar-mitzvah': { guests: 100, total: 20000, split: { ceremony: 4, outfit: 5, venue: 15, food: 40, cake: 3, music: 10, decor: 8, photo: 8, invites: 2, gifts: 3, transport: 2 } },
  quinceanera: { guests: 100, total: 15000, split: { ceremony: 4, outfit: 8, venue: 15, food: 38, cake: 4, music: 10, decor: 8, photo: 8, invites: 1, gifts: 2, transport: 2 } },
  'charity-gala': { guests: 150, total: 25000, split: { venue: 20, food: 35, drinks: 7, program: 10, audio: 9, decor: 7, staff: 5, invites: 2, ticketing: 2, permits: 3 } },
  'club-night': { guests: 300, total: 6000, split: { venue: 30, music: 25, audio: 12, drinks: 10, security: 8, staff: 5, decor: 3, promotion: 4, ticketing: 1, permits: 2 } },
  concert: { guests: 1000, total: 40000, split: { venue: 8, stage: 12, audio: 15, artists: 30, hospitality: 4, security: 8, medical: 2, staff: 5, promotion: 6, ticketing: 2, transport: 2, permits: 4, utilities: 2 } },
  fair: { guests: 2000, total: 30000, split: { venue: 15, stands: 30, audio: 6, utilities: 10, security: 8, medical: 3, staff: 8, promotion: 10, program: 5, permits: 5 } },
  'historical-reenactment': { guests: 1000, total: 20000, split: { costumes: 25, animals: 10, stage: 10, audio: 8, food: 12, security: 7, medical: 3, volunteers: 8, promotion: 7, transport: 4, permits: 6 } },
  'municipal-event': { guests: 1000, total: 25000, split: { venue: 5, stage: 12, audio: 15, speakers: 15, food: 8, security: 8, medical: 3, staff: 6, promotion: 8, fireworks: 12, permits: 8 } },
  'food-festival': { guests: 3000, total: 20000, split: { ingredients: 35, stands: 12, utilities: 8, drinks: 8, music: 8, audio: 6, volunteers: 5, security: 5, medical: 2, promotion: 5, permits: 6 } },
  'friends-trip': { guests: 6, total: 3600, split: { transport: 25, localTransport: 5, accommodation: 35, meal: 18, groceries: 5, activity: 7, nightlife: 4, insurance: 1 } },
};

/**
 * Approximate price level against Italy (World Bank / Eurostat price level indices, rounded)
 * and local currency units per euro (rates of late 2026, rounded). Indicative only.
 */
export const exampleCountries: Record<ExampleCountry, { currency: string; priceLevel: number; perEuro: number }> = {
  IT: { currency: 'EUR', priceLevel: 1, perEuro: 1 },
  ES: { currency: 'EUR', priceLevel: 0.9, perEuro: 1 },
  FR: { currency: 'EUR', priceLevel: 1.1, perEuro: 1 },
  DE: { currency: 'EUR', priceLevel: 1.1, perEuro: 1 },
  GB: { currency: 'GBP', priceLevel: 1.25, perEuro: 0.86 },
  US: { currency: 'USD', priceLevel: 1.4, perEuro: 1.15 },
  AE: { currency: 'AED', priceLevel: 1.1, perEuro: 4.2 },
  JP: { currency: 'JPY', priceLevel: 0.9, perEuro: 175 },
  MX: { currency: 'MXN', priceLevel: 0.6, perEuro: 21 },
  BR: { currency: 'BRL', priceLevel: 0.55, perEuro: 6.3 },
  IN: { currency: 'INR', priceLevel: 0.3, perEuro: 100 },
};
export function isExampleCountry(value: unknown): value is ExampleCountry {
  return typeof value === 'string' && Object.hasOwn(exampleCountries, value);
}

/** Two significant figures: 1234 -> 1200, 87654 -> 88000. Keeps the example from looking precise. */
export function roundNice(value: number): number {
  if (value <= 0) return 0;
  const step = 10 ** Math.max(0, Math.floor(Math.log10(value)) - 1);
  return Math.round(value / step) * step;
}

export type ExampleBudget = { country: ExampleCountry; currency: string; guests: number; total: number; low: number; high: number; rows: { category: string; amount: number }[] };
/** Example budget for the event's country; unknown or missing countries fall back to Italy. */
export function exampleBudget(type: ExampleEventType, country: string | null | undefined): ExampleBudget {
  const code = (country || '').toUpperCase();
  const key: ExampleCountry = isExampleCountry(code) ? code : 'IT';
  const { currency, priceLevel, perEuro } = exampleCountries[key];
  const shape = base[type];
  const total = roundNice(shape.total * priceLevel * perEuro);
  const rows = Object.entries(shape.split).filter(([, pct]) => pct > 0).map(([category, pct]) => ({ category, amount: roundNice(total * pct / 100) }));
  return { country: key, currency, guests: shape.guests, total, low: roundNice(total * 0.6), high: roundNice(total * 1.6), rows };
}
/** Currencies the celebration budget can store today (mutate_celebration_workspace). */
export const storableCurrencies = ['EUR', 'GBP', 'USD', 'MXN', 'JPY', 'CNY', 'INR'] as const;
