export type EditorialLabel = Record<'it' | 'en' | 'fr' | 'es' | 'de', string>;
export type EditorialTask = { id: string; anchor: 'party' | 'ceremony' | 'manual'; offset: number | null; label: EditorialLabel; scenarios?: string[] };
/** `day` counts from the event date (multi-day programmes); `time` is null when the editorial programme leaves it open. */
export type EditorialMoment = { stage: string; day: number; time: string | null; anchor: string; private: boolean; label: EditorialLabel };
export type EditorialBudgetRow = { category: string; quantity: number; unitAmount: number; planned: number };
export type EditorialScenario = {
  key: string; label: EditorialLabel; moments: EditorialMoment[];
  budget: { currency: string; cap: number; participants: number; rows: EditorialBudgetRow[] };
};
export type EditorialPlan = { title: EditorialLabel; scenarioMap: Record<string, string>; tasks: EditorialTask[]; scenarios: EditorialScenario[] };
export type EditorialPlans = Record<string, EditorialPlan>;
export type EditorialMessages = { reminder: EditorialLabel; thanks: EditorialLabel };
