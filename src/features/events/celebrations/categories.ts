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
const partyCategories = ['venue', 'food', 'drinks', 'cake', 'decor', 'music', 'kids', 'photo', 'invites', 'favors', 'outfit', 'transport', OTHER_CATEGORY] as const;
const preweddingCategories = ['meal', 'activity', 'transport', 'accommodation', 'materials', 'extras', OTHER_CATEGORY] as const;
const graduationCategories = ['venue', 'food', 'adultMeal', 'drinks', 'cake', 'laurel', 'papyrus', 'photo', 'music', 'invites', 'transport', OTHER_CATEGORY] as const;
const communionCategories = ['venue', 'adultMeal', 'childMeal', 'cake', 'decor', 'kids', 'photo', 'gifts', 'outfit', 'invites', OTHER_CATEGORY] as const;
const confirmationCategories = ['ceremony', 'outfit', 'venue', 'adultMeal', 'childMeal', 'cake', 'decor', 'photo', 'transport', 'gifts', 'invites', OTHER_CATEGORY] as const;
// Anniversary keys follow the three budgets of docs/eventi/materiali_20261223/eventi/anniversary/budget.
const anniversaryCategories = ['venue', 'food', 'cake', 'decor', 'photo', 'music', 'transport', 'invites', 'ceremony', OTHER_CATEGORY] as const;
/**
 * Basic expenses of the event types that were still "coming soon". Each list merges the
 * budget rows of docs/eventi/materiali_20261223/eventi/<type>/budget with the cost items
 * that event-planning budget guides list as basic for that kind of event (research of
 * 26 December 2026: for example drinks, favours, the ring, insurance and permits, ticketing).
 * 27 December 2026: transport, children's entertainment, first aid, fireworks and other items
 * that the per-event analysis of that day found missing.
 */
const newEventCategories = {
  'gender-reveal': ['venue', 'food', 'drinks', 'cake', 'decor', 'reveal', 'photo', 'invites', 'favors', OTHER_CATEGORY],
  'baby-shower': ['venue', 'food', 'drinks', 'cake', 'decor', 'activity', 'favors', 'photo', 'invites', OTHER_CATEGORY],
  retirement: ['venue', 'food', 'drinks', 'cake', 'decor', 'present', 'music', 'photo', 'invites', OTHER_CATEGORY],
  'engagement-party': ['venue', 'food', 'drinks', 'cake', 'decor', 'music', 'photo', 'outfit', 'invites', OTHER_CATEGORY],
  proposal: ['ring', 'venue', 'food', 'cake', 'decor', 'music', 'photo', 'transport', 'outfit', 'invites', OTHER_CATEGORY],
  corporate: ['venue', 'food', 'drinks', 'audio', 'speakers', 'staff', 'activity', 'music', 'decor', 'materials', 'invites', 'transport', 'accommodation', 'permits', OTHER_CATEGORY],
  'bar-mitzvah': ['ceremony', 'outfit', 'venue', 'food', 'cake', 'music', 'decor', 'photo', 'invites', 'gifts', 'transport', OTHER_CATEGORY],
  quinceanera: ['ceremony', 'outfit', 'venue', 'food', 'cake', 'music', 'decor', 'photo', 'invites', 'gifts', 'transport', OTHER_CATEGORY],
  'charity-gala': ['venue', 'food', 'drinks', 'program', 'audio', 'decor', 'staff', 'invites', 'ticketing', 'permits', OTHER_CATEGORY],
  // Organised events (26 December 2026 request): typical cost items of club nights, concerts,
  // fairs, re-enactments, municipal events and food festivals. Proposal pending review.
  'club-night': ['venue', 'music', 'audio', 'drinks', 'security', 'staff', 'decor', 'promotion', 'ticketing', 'transport', 'permits', OTHER_CATEGORY],
  concert: ['venue', 'stage', 'audio', 'artists', 'hospitality', 'security', 'medical', 'staff', 'promotion', 'ticketing', 'transport', 'permits', 'utilities', OTHER_CATEGORY],
  fair: ['venue', 'stands', 'audio', 'utilities', 'security', 'medical', 'staff', 'promotion', 'program', 'permits', OTHER_CATEGORY],
  'historical-reenactment': ['costumes', 'animals', 'stage', 'audio', 'food', 'security', 'medical', 'volunteers', 'promotion', 'transport', 'permits', OTHER_CATEGORY],
  'municipal-event': ['venue', 'stage', 'audio', 'speakers', 'food', 'security', 'medical', 'staff', 'promotion', 'fireworks', 'permits', OTHER_CATEGORY],
  'food-festival': ['ingredients', 'stands', 'utilities', 'drinks', 'music', 'audio', 'volunteers', 'security', 'medical', 'promotion', 'fireworks', 'permits', OTHER_CATEGORY],
  // Trip with friends (28 December 2026): the usual items of a group trip budget.
  'friends-trip': ['transport', 'fuel', 'localTransport', 'accommodation', 'meal', 'groceries', 'activity', 'nightlife', 'insurance', OTHER_CATEGORY],
} as const;
type CategoryKey = typeof partyCategories[number] | typeof preweddingCategories[number] | typeof graduationCategories[number] | typeof communionCategories[number] | typeof confirmationCategories[number] | typeof anniversaryCategories[number] | typeof newEventCategories[keyof typeof newEventCategories][number];

const labels: Record<CategoryKey | 'honeymoon', Record<CelebrationLocale, string>> = {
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
  reveal: { it: 'Momento dell’annuncio', en: 'Reveal moment', fr: 'Moment de la révélation', es: 'Momento de la revelación', de: 'Moment der Enthüllung' },
  ring: { it: 'Anello', en: 'Ring', fr: 'Bague', es: 'Anillo', de: 'Ring' },
  present: { it: 'Regalo per chi festeggia', en: 'Gift for the guest of honour', fr: 'Cadeau pour la personne fêtée', es: 'Regalo para quien celebra', de: 'Geschenk für die gefeierte Person' },
  audio: { it: 'Audio, video e luci', en: 'Audio, video and lighting', fr: 'Son, vidéo et lumière', es: 'Sonido, vídeo e iluminación', de: 'Ton, Video und Licht' },
  speakers: { it: 'Relatori e ospiti', en: 'Speakers and guests', fr: 'Intervenants et invités', es: 'Ponentes e invitados', de: 'Referenten und Gäste' },
  staff: { it: 'Personale e accoglienza', en: 'Staff and welcome desk', fr: 'Personnel et accueil', es: 'Personal y recepción', de: 'Personal und Empfang' },
  program: { it: 'Programma e artisti', en: 'Programme and performers', fr: 'Programme et artistes', es: 'Programa y artistas', de: 'Programm und Künstler' },
  ticketing: { it: 'Biglietti e raccolta fondi', en: 'Tickets and fundraising', fr: 'Billetterie et collecte de fonds', es: 'Entradas y recaudación', de: 'Tickets und Spendensammlung' },
  permits: { it: 'Permessi, SIAE e assicurazione', en: 'Permits, music licences and insurance', fr: 'Autorisations, droits musicaux et assurance', es: 'Permisos, derechos musicales y seguro', de: 'Genehmigungen, Musikrechte und Versicherung' },
  gifts: { it: 'Bomboniere e ricordi', en: 'Keepsakes and favours', fr: 'Dragées et souvenirs', es: 'Recordatorios y detalles', de: 'Gastgeschenke und Andenken' },
  security: { it: 'Sicurezza e steward', en: 'Security and stewards', fr: 'Sécurité et stewards', es: 'Seguridad y auxiliares', de: 'Sicherheit und Ordner' },
  promotion: { it: 'Promozione e grafica', en: 'Promotion and design', fr: 'Promotion et graphisme', es: 'Promoción y diseño', de: 'Werbung und Grafik' },
  stage: { it: 'Palco e strutture', en: 'Stage and structures', fr: 'Scène et structures', es: 'Escenario y estructuras', de: 'Bühne und Aufbauten' },
  artists: { it: 'Artisti e compensi', en: 'Performers and fees', fr: 'Artistes et cachets', es: 'Artistas y cachés', de: 'Künstler und Gagen' },
  hospitality: { it: 'Ospitalità artisti', en: 'Performer hospitality', fr: 'Accueil des artistes', es: 'Hospitalidad de artistas', de: 'Künstlerbetreuung' },
  stands: { it: 'Stand e allestimenti', en: 'Stands and fittings', fr: 'Stands et aménagements', es: 'Stands y montaje', de: 'Stände und Aufbau' },
  utilities: { it: 'Allacci, servizi igienici e pulizie', en: 'Utilities, toilets and cleaning', fr: 'Raccordements, sanitaires et nettoyage', es: 'Suministros, aseos y limpieza', de: 'Anschlüsse, Toiletten und Reinigung' },
  costumes: { it: 'Costumi e figuranti', en: 'Costumes and performers', fr: 'Costumes et figurants', es: 'Trajes y figurantes', de: 'Kostüme und Darsteller' },
  volunteers: { it: 'Volontari e rimborsi', en: 'Volunteers and expenses', fr: 'Bénévoles et défraiements', es: 'Voluntarios y reembolsos', de: 'Freiwillige und Auslagen' },
  ingredients: { it: 'Materie prime', en: 'Ingredients', fr: 'Matières premières', es: 'Materias primas', de: 'Zutaten' },
  kids: { it: 'Animazione bambini', en: 'Children’s entertainment', fr: 'Animation enfants', es: 'Animación infantil', de: 'Kinderanimation' },
  papyrus: { it: 'Papiro e goliardia', en: 'Graduation poster and pranks', fr: 'Affiche de diplôme et farces', es: 'Pergamino y bromas', de: 'Abschlussplakat und Späße' },
  medical: { it: 'Soccorso sanitario', en: 'First aid and ambulance', fr: 'Secours et ambulance', es: 'Asistencia sanitaria', de: 'Sanitätsdienst' },
  fireworks: { it: 'Fuochi d’artificio', en: 'Fireworks', fr: 'Feux d’artifice', es: 'Fuegos artificiales', de: 'Feuerwerk' },
  animals: { it: 'Cavalli e veterinario', en: 'Horses and vet', fr: 'Chevaux et vétérinaire', es: 'Caballos y veterinario', de: 'Pferde und Tierarzt' },
  fuel: { it: 'Carburante, pedaggi e parcheggi', en: 'Fuel, tolls and parking', fr: 'Carburant, péages et parking', es: 'Combustible, peajes y aparcamiento', de: 'Sprit, Maut und Parken' },
  localTransport: { it: 'Spostamenti sul posto', en: 'Getting around', fr: 'Déplacements sur place', es: 'Desplazamientos en destino', de: 'Unterwegs vor Ort' },
  groceries: { it: 'Spesa e colazioni', en: 'Groceries and breakfasts', fr: 'Courses et petits-déjeuners', es: 'Compra y desayunos', de: 'Einkäufe und Frühstück' },
  nightlife: { it: 'Serate e locali', en: 'Nights out', fr: 'Soirées et sorties', es: 'Noches y locales', de: 'Abende und Ausgehen' },
  insurance: { it: 'Assicurazione di viaggio', en: 'Travel insurance', fr: 'Assurance voyage', es: 'Seguro de viaje', de: 'Reiseversicherung' },
  honeymoon: { it: 'Viaggio di nozze', en: 'Honeymoon', fr: 'Voyage de noces', es: 'Luna de miel', de: 'Flitterwochen' },
  other: { it: 'Altro', en: 'Other', fr: 'Autre', es: 'Otro', de: 'Sonstiges' },
};

export function expenseCategories(type: CelebrationType): readonly CategoryKey[] {
  if (type === 'graduation') return graduationCategories;
  if (type === 'communion') return communionCategories;
  if (type === 'confirmation' || type === 'baptism') return confirmationCategories;
  if (type === 'anniversary') return anniversaryCategories;
  if (Object.hasOwn(newEventCategories, type)) return newEventCategories[type as keyof typeof newEventCategories];
  return isPreweddingType(type) ? preweddingCategories : partyCategories;
}
export function isGuidedCategory(type: CelebrationType, value: string): boolean {
  return value !== OTHER_CATEGORY && (expenseCategories(type) as readonly string[]).includes(value);
}
/** Label for a stored category: guided keys are translated, custom text is returned as typed. */
export function categoryLabel(value: string, locale: string): string {
  const entry = Object.hasOwn(labels, value) ? labels[value as CategoryKey | 'honeymoon'] : null;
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
