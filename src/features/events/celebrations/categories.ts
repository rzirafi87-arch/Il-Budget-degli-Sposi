import { isPreweddingType, type CelebrationLocale, type CelebrationType } from './model';

/**
 * Guided expense categories for the private celebration planners.
 * Expenses store the stable key (for example "venue"); expenses saved before
 * this list existed keep their free-text category and are shown unchanged.
 * Pre-wedding keys follow docs/eventi/materiali_20261223 (budget rows of
 * bachelor-party and bachelorette-party), as do graduation, communion and
 * confirmation keys; party keys follow the birthday and fifty budget references. "other" lets the user type a custom category.
 */
export const OTHER_CATEGORY = 'other';
const partyCategories = ['venue', 'food', 'drinks', 'cake', 'decor', 'music', 'photo', 'invites', 'favors', 'outfit', OTHER_CATEGORY] as const;
const preweddingCategories = ['meal', 'activity', 'transport', 'accommodation', 'materials', 'extras', OTHER_CATEGORY] as const;
const graduationCategories = ['venue', 'food', 'adultMeal', 'drinks', 'cake', 'laurel', 'photo', 'music', 'invites', OTHER_CATEGORY] as const;
const communionCategories = ['venue', 'adultMeal', 'childMeal', 'cake', 'decor', 'photo', 'gifts', 'outfit', 'invites', OTHER_CATEGORY] as const;
const confirmationCategories = ['ceremony', 'outfit', 'venue', 'adultMeal', 'childMeal', 'cake', 'decor', 'photo', 'transport', 'gifts', 'invites', OTHER_CATEGORY] as const;
// Anniversary keys follow the three budgets of docs/eventi/materiali_20261223/eventi/anniversary/budget.
const anniversaryCategories = ['venue', 'food', 'cake', 'decor', 'photo', 'music', 'transport', 'invites', 'ceremony', OTHER_CATEGORY] as const;
type CategoryKey = typeof partyCategories[number] | typeof preweddingCategories[number] | typeof graduationCategories[number] | typeof communionCategories[number] | typeof confirmationCategories[number] | typeof anniversaryCategories[number];

const labels: Record<CategoryKey, Record<CelebrationLocale, string>> = {
  venue: { it: 'Location', en: 'Venue', fr: 'Lieu', es: 'Lugar', de: 'Veranstaltungsort' },
  food: { it: 'Cibo e catering', en: 'Food and catering', fr: 'Repas et traiteur', es: 'Comida y catering', de: 'Essen und Catering' },
  drinks: { it: 'Bevande', en: 'Drinks', fr: 'Boissons', es: 'Bebidas', de: 'Getränke' },
  cake: { it: 'Torta e dolci', en: 'Cake and sweets', fr: 'Gâteau et desserts', es: 'Tarta y dulces', de: 'Torte und Süßes' },
  decor: { it: 'Allestimento e fiori', en: 'Decorations and flowers', fr: 'Décoration et fleurs', es: 'Decoración y flores', de: 'Dekoration und Blumen' },
  music: { it: 'Musica e intrattenimento', en: 'Music and entertainment', fr: 'Musique et animation', es: 'Música y animación', de: 'Musik und Unterhaltung' },
  photo: { it: 'Foto e video', en: 'Photo and video', fr: 'Photo et vidéo', es: 'Foto y vídeo', de: 'Foto und Video' },
  invites: { it: 'Inviti e stampa', en: 'Invitations and printing', fr: 'Invitations et impression', es: 'Invitaciones e imprenta', de: 'Einladungen und Druck' },
  favors: { it: 'Bomboniere e regali', en: 'Favours and gifts', fr: 'Cadeaux pour les invités', es: 'Recuerdos y regalos', de: 'Gastgeschenke' },
  outfit: { it: 'Abito e beauty', en: 'Outfit and beauty', fr: 'Tenue et beauté', es: 'Vestuario y belleza', de: 'Outfit und Styling' },
  meal: { it: 'Pranzo o cena', en: 'Meal', fr: 'Repas', es: 'Comida o cena', de: 'Essen' },
  activity: { it: 'Attività', en: 'Activities', fr: 'Activités', es: 'Actividades', de: 'Aktivitäten' },
  transport: { it: 'Trasporti', en: 'Transport', fr: 'Transport', es: 'Transporte', de: 'Transport' },
  accommodation: { it: 'Alloggio', en: 'Accommodation', fr: 'Hébergement', es: 'Alojamiento', de: 'Unterkunft' },
  materials: { it: 'Gadget e materiali', en: 'Props and materials', fr: 'Accessoires et matériel', es: 'Accesorios y materiales', de: 'Accessoires und Material' },
  extras: { it: 'Extra', en: 'Extras', fr: 'Extras', es: 'Extras', de: 'Extras' },
  adultMeal: { it: 'Pasti adulti', en: 'Adult meals', fr: 'Repas adultes', es: 'Menús de adultos', de: 'Essen für Erwachsene' },
  childMeal: { it: 'Pasti bambini', en: 'Children’s meals', fr: 'Repas enfants', es: 'Menús infantiles', de: 'Kinderessen' },
  laurel: { it: 'Corona d’alloro', en: 'Laurel wreath', fr: 'Couronne de laurier', es: 'Corona de laurel', de: 'Lorbeerkranz' },
  ceremony: { it: 'Cerimonia e offerta', en: 'Ceremony and offering', fr: 'Cérémonie et offrande', es: 'Ceremonia y donativo', de: 'Zeremonie und Spende' },
  gifts: { it: 'Bomboniere e ricordi', en: 'Keepsakes and favours', fr: 'Dragées et souvenirs', es: 'Recordatorios y detalles', de: 'Gastgeschenke und Andenken' },
  other: { it: 'Altro', en: 'Other', fr: 'Autre', es: 'Otro', de: 'Sonstiges' },
};

export function expenseCategories(type: CelebrationType): readonly CategoryKey[] {
  if (type === 'graduation') return graduationCategories;
  if (type === 'communion') return communionCategories;
  if (type === 'confirmation') return confirmationCategories;
  if (type === 'anniversary') return anniversaryCategories;
  return isPreweddingType(type) ? preweddingCategories : partyCategories;
}
export function isGuidedCategory(type: CelebrationType, value: string): boolean {
  return value !== OTHER_CATEGORY && (expenseCategories(type) as readonly string[]).includes(value);
}
/** Label for a stored category: guided keys are translated, custom text is returned as typed. */
export function categoryLabel(value: string, locale: string): string {
  const entry = Object.hasOwn(labels, value) ? labels[value as CategoryKey] : null;
  return entry ? entry[(locale in entry ? locale : 'it') as CelebrationLocale] : value;
}
/** Totals by stored category, in the order of first appearance. Quotes and rejected rows are not committed. */
export function categoryTotals(expenses: readonly { category: string; amount: number; paid: number; status: string }[]) {
  const cents = (n: number) => Math.round(n * 100);
  const rows = new Map<string, { committed: number; quoted: number; paid: number }>();
  for (const e of expenses) {
    if (e.status === 'rejected') continue;
    const row = rows.get(e.category) ?? { committed: 0, quoted: 0, paid: 0 };
    if (e.status === 'quote') row.quoted += cents(e.amount); else row.committed += cents(e.amount);
    row.paid += cents(e.paid);
    rows.set(e.category, row);
  }
  return [...rows].map(([category, r]) => ({ category, committed: r.committed / 100, quoted: r.quoted / 100, paid: r.paid / 100 }));
}
