// Guided expense names for the baptism budget. They are suggestions only: the
// cost keeps a free name, so saved plans and the server validation are unchanged.
type Suggestion = { scope: 'ceremony' | 'reception'; names: Record<'it' | 'en' | 'fr' | 'es' | 'de', string> };
const suggestions: Suggestion[] = [
  { scope: 'ceremony', names: { it: 'Candela battesimale', en: 'Baptismal candle', fr: 'Cierge de baptême', es: 'Vela bautismal', de: 'Taufkerze' } },
  { scope: 'ceremony', names: { it: 'Vestina o abito del battesimo', en: 'Christening gown or outfit', fr: 'Robe ou tenue de baptême', es: 'Faldón o traje de bautizo', de: 'Taufkleid oder Taufoutfit' } },
  { scope: 'ceremony', names: { it: 'Offerta alla parrocchia', en: 'Parish offering', fr: 'Offrande à la paroisse', es: 'Donativo a la parroquia', de: 'Spende an die Pfarrei' } },
  { scope: 'ceremony', names: { it: 'Fiori per la chiesa', en: 'Church flowers', fr: 'Fleurs pour l’église', es: 'Flores para la iglesia', de: 'Blumen für die Kirche' } },
  { scope: 'ceremony', names: { it: 'Fotografo', en: 'Photographer', fr: 'Photographe', es: 'Fotógrafo', de: 'Fotograf' } },
  { scope: 'ceremony', names: { it: 'Inviti', en: 'Invitations', fr: 'Invitations', es: 'Invitaciones', de: 'Einladungen' } },
  { scope: 'reception', names: { it: 'Affitto sala', en: 'Venue hire', fr: 'Location de salle', es: 'Alquiler de sala', de: 'Raummiete' } },
  { scope: 'reception', names: { it: 'Menu adulti', en: 'Adult menus', fr: 'Menus adultes', es: 'Menús de adultos', de: 'Menüs für Erwachsene' } },
  { scope: 'reception', names: { it: 'Menu bambini', en: 'Children’s menus', fr: 'Menus enfants', es: 'Menús infantiles', de: 'Kindermenüs' } },
  { scope: 'reception', names: { it: 'Torta', en: 'Cake', fr: 'Gâteau', es: 'Tarta', de: 'Torte' } },
  { scope: 'reception', names: { it: 'Bomboniere', en: 'Favours', fr: 'Dragées et cadeaux', es: 'Recuerdos', de: 'Gastgeschenke' } },
  { scope: 'reception', names: { it: 'Allestimento e decorazioni', en: 'Decorations', fr: 'Décoration', es: 'Decoración', de: 'Dekoration' } },
];
type Locale = keyof Suggestion['names'];
const pick = (locale: string): Locale => (['it', 'en', 'fr', 'es', 'de'].includes(locale) ? locale : 'it') as Locale;
export function costSuggestions(locale: string) {
  const lang = pick(locale);
  return suggestions.map(s => ({ name: s.names[lang], scope: s.scope }));
}
export function suggestedScope(locale: string, name: string) {
  const wanted = name.trim().toLocaleLowerCase(locale);
  return costSuggestions(locale).find(s => s.name.toLocaleLowerCase(locale) === wanted)?.scope ?? null;
}
const hints: Record<Locale, string> = {
  it: 'Scegli una voce suggerita o scrivi un nome tuo.',
  en: 'Pick a suggested item or type your own name.',
  fr: 'Choisissez un poste suggéré ou saisissez votre propre nom.',
  es: 'Elige una partida sugerida o escribe tu propio nombre.',
  de: 'Wähle einen vorgeschlagenen Posten oder gib einen eigenen Namen ein.',
};
export const costSuggestionHint = (locale: string) => hints[pick(locale)];
