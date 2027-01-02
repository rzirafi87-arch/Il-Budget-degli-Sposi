import type { CelebrationType } from './model';
import { showsGifts } from './details';

/** The pages of a festa, in the order of the wedding menu. Each one is /<lingua>/festa/<sezione>. */
export const festaSections = ['dashboard', 'budget', 'idee', 'contabilita', 'checklist', 'invitati', 'pagina-evento', 'fornitori', 'location', 'regali'] as const;
export type FestaSection = (typeof festaSections)[number];

export function isFestaSection(value: unknown): value is FestaSection {
  return typeof value === 'string' && (festaSections as readonly string[]).includes(value);
}

/** The pages a festa shows: no event page for a proposal, no gift list where the festa has none. */
export function festaSectionsFor(type: CelebrationType): FestaSection[] {
  return festaSections.filter(s => !(s === 'pagina-evento' && type === 'proposal') && !(s === 'regali' && !showsGifts({ eventType: type, details: undefined })));
}

export function festaPath(locale: string, section: FestaSection) {
  return `/${locale}/festa/${section}`;
}

const labels: Record<'it' | 'en' | 'fr' | 'es' | 'de', Record<FestaSection, string>> = {
  it: { dashboard: 'Dashboard', budget: 'Budget', idee: 'Idea di Budget', contabilita: 'Contabilità', checklist: 'Checklist', invitati: 'Invitati', 'pagina-evento': 'Pagina evento', fornitori: 'Fornitori', location: 'Location', regali: 'Lista regali' },
  en: { dashboard: 'Dashboard', budget: 'Budget', idee: 'Budget ideas', contabilita: 'Accounting', checklist: 'Checklist', invitati: 'Guests', 'pagina-evento': 'Event page', fornitori: 'Suppliers', location: 'Venues', regali: 'Gift list' },
  fr: { dashboard: 'Tableau de bord', budget: 'Budget', idee: 'Idées de budget', contabilita: 'Comptabilité', checklist: 'Checklist', invitati: 'Invités', 'pagina-evento': 'Page de l’événement', fornitori: 'Prestataires', location: 'Lieux', regali: 'Liste de cadeaux' },
  es: { dashboard: 'Panel', budget: 'Presupuesto', idee: 'Ideas de presupuesto', contabilita: 'Contabilidad', checklist: 'Checklist', invitati: 'Invitados', 'pagina-evento': 'Página del evento', fornitori: 'Proveedores', location: 'Lugares', regali: 'Lista de regalos' },
  de: { dashboard: 'Übersicht', budget: 'Budget', idee: 'Budgetideen', contabilita: 'Buchhaltung', checklist: 'Checkliste', invitati: 'Gäste', 'pagina-evento': 'Veranstaltungsseite', fornitori: 'Dienstleister', location: 'Locations', regali: 'Geschenkliste' },
};

export function festaLabel(locale: string, section: FestaSection) {
  return (labels[locale as keyof typeof labels] ?? labels.en)[section];
}
