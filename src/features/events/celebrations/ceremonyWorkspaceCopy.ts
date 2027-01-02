import type { CelebrationLocale } from './model';

// Labels for the ceremony details of the private planner: a separate reply for the
// ceremony, meals for the party and, for First Communion, two families sharing costs.
type Moment = { ceremony: string; party: string };
export type CeremonyWorkspaceCopy = {
  moments: Record<'graduation' | 'communion' | 'confirmation' | 'baptism', Moment>;
  replyFor: string; menu: string; menus: Record<'pending' | 'adult' | 'child' | 'none', string>;
  attendance: string; adultMeals: string; childMeals: string; noMeal: string; mealPending: string;
  share: string; shares: Record<'common' | 'family_a' | 'family_b', string>; shareTitle: string; shareHint: string;
};
const copies: Record<CelebrationLocale, CeremonyWorkspaceCopy> = {
  it: {
    moments: { baptism: { ceremony: 'Battesimo in chiesa', party: 'Rinfresco o pranzo' }, graduation: { ceremony: 'Proclamazione', party: 'Festa' }, communion: { ceremony: 'Celebrazione in chiesa', party: 'Pranzo o festa' }, confirmation: { ceremony: 'Celebrazione in chiesa', party: 'Pranzo o festa' } },
    replyFor: 'Risposta per', menu: 'Pasto', menus: { pending: 'Da definire', adult: 'Menu adulto', child: 'Menu bambino', none: 'Nessun pasto' },
    attendance: 'Presenze e pasti', adultMeals: 'Menu adulti', childMeals: 'Menu bambini', noMeal: 'Senza pasto', mealPending: 'Pasto da definire',
    share: 'Chi paga', shares: { common: 'Divisa a metà tra le due famiglie', family_a: 'Prima famiglia', family_b: 'Seconda famiglia' },
    shareTitle: 'Quote delle due famiglie', shareHint: 'Se festeggiate insieme a un’altra famiglia, indica chi paga ogni spesa: quelle condivise sono divise a metà.',
  },
  en: {
    moments: { baptism: { ceremony: 'Baptism at church', party: 'Reception or lunch' }, graduation: { ceremony: 'Graduation ceremony', party: 'Party' }, communion: { ceremony: 'Church service', party: 'Lunch or party' }, confirmation: { ceremony: 'Church service', party: 'Lunch or party' } },
    replyFor: 'Reply for', menu: 'Meal', menus: { pending: 'To be decided', adult: 'Adult menu', child: 'Child menu', none: 'No meal' },
    attendance: 'Attendance and meals', adultMeals: 'Adult menus', childMeals: 'Child menus', noMeal: 'No meal', mealPending: 'Meal to be decided',
    share: 'Who pays', shares: { common: 'Split equally between the two families', family_a: 'First family', family_b: 'Second family' },
    shareTitle: 'Shares of the two families', shareHint: 'If you celebrate with another family, choose who pays each expense: shared ones are split in half.',
  },
  fr: {
    moments: { baptism: { ceremony: 'Baptême à l’église', party: 'Réception ou repas' }, graduation: { ceremony: 'Remise du diplôme', party: 'Fête' }, communion: { ceremony: 'Célébration à l’église', party: 'Repas ou fête' }, confirmation: { ceremony: 'Célébration à l’église', party: 'Repas ou fête' } },
    replyFor: 'Réponse pour', menu: 'Repas', menus: { pending: 'À définir', adult: 'Menu adulte', child: 'Menu enfant', none: 'Pas de repas' },
    attendance: 'Présences et repas', adultMeals: 'Menus adultes', childMeals: 'Menus enfants', noMeal: 'Sans repas', mealPending: 'Repas à définir',
    share: 'Qui paie', shares: { common: 'Partagée à parts égales entre les deux familles', family_a: 'Première famille', family_b: 'Deuxième famille' },
    shareTitle: 'Parts des deux familles', shareHint: 'Si vous fêtez avec une autre famille, indiquez qui paie chaque dépense : les dépenses partagées sont divisées par deux.',
  },
  es: {
    moments: { baptism: { ceremony: 'Bautizo en la iglesia', party: 'Aperitivo o comida' }, graduation: { ceremony: 'Acto de graduación', party: 'Fiesta' }, communion: { ceremony: 'Celebración en la iglesia', party: 'Comida o fiesta' }, confirmation: { ceremony: 'Celebración en la iglesia', party: 'Comida o fiesta' } },
    replyFor: 'Respuesta para', menu: 'Comida', menus: { pending: 'Por decidir', adult: 'Menú de adulto', child: 'Menú infantil', none: 'Sin comida' },
    attendance: 'Asistencia y comidas', adultMeals: 'Menús de adulto', childMeals: 'Menús infantiles', noMeal: 'Sin comida', mealPending: 'Comida por decidir',
    share: 'Quién paga', shares: { common: 'A partes iguales entre las dos familias', family_a: 'Primera familia', family_b: 'Segunda familia' },
    shareTitle: 'Cuotas de las dos familias', shareHint: 'Si celebráis con otra familia, indica quién paga cada gasto: los compartidos se dividen a la mitad.',
  },
  de: {
    moments: { baptism: { ceremony: 'Taufe in der Kirche', party: 'Empfang oder Essen' }, graduation: { ceremony: 'Abschlussfeier der Uni', party: 'Party' }, communion: { ceremony: 'Gottesdienst', party: 'Essen oder Feier' }, confirmation: { ceremony: 'Gottesdienst', party: 'Essen oder Feier' } },
    replyFor: 'Antwort für', menu: 'Essen', menus: { pending: 'Noch offen', adult: 'Menü für Erwachsene', child: 'Kindermenü', none: 'Kein Essen' },
    attendance: 'Teilnahme und Essen', adultMeals: 'Menüs für Erwachsene', childMeals: 'Kindermenüs', noMeal: 'Ohne Essen', mealPending: 'Essen noch offen',
    share: 'Wer zahlt', shares: { common: 'Je zur Hälfte zwischen beiden Familien', family_a: 'Erste Familie', family_b: 'Zweite Familie' },
    shareTitle: 'Anteile der beiden Familien', shareHint: 'Wenn ihr mit einer anderen Familie feiert, wähle, wer jede Ausgabe zahlt: gemeinsame Ausgaben werden halbiert.',
  },
};
export const ceremonyWorkspaceCopies = copies;
export const ceremonyWorkspaceCopy = (locale: string): CeremonyWorkspaceCopy => copies[locale as CelebrationLocale] || copies.it;
