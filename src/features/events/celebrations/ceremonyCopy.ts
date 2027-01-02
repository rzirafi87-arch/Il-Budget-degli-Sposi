import type { CelebrationLocale } from './model';

/**
 * Graduation, First Communion, Confirmation and Baptism copy for the private planner.
 * Sources: docs/eventi/materiali_20261223/eventi/{graduation,communion,confirmation}
 * (titles, name labels, subtitles, scenarios, tasks and invitation openings) and the
 * reviewed choices in src/features/events/editorial/approved-content.ts. Role and
 * field labels without a source text are new proposals pending editorial review.
 */
export const ceremonyTypes = ['graduation', 'communion', 'confirmation', 'baptism'] as const;
export type CeremonyType = typeof ceremonyTypes[number];
export function isCeremonyType(value: unknown): value is CeremonyType {
  return typeof value === 'string' && (ceremonyTypes as readonly string[]).includes(value);
}
type TaskId = 'prepare' | 'invite' | 'replies' | 'final' | 'party' | 'close';
type EventCopy = {
  title: string; intro: string; scenario: string; celebrant: string; organizer: string; name: string; date: string; dateHint: string; venue: string;
  scenarios: Record<string, string>; tasks: Record<TaskId, string>;
  /** Invitation opening: [self, other with {name}]. */
  invite: readonly [string, string];
};
type Copy = Record<CeremonyType, EventCopy>;

const shared = {
  it: { replies: 'Raccogli le conferme e aggiorna i partecipanti.', party: 'Apri il programma e controlla i recapiti utili.', close: 'Registra i saldi e prepara i ringraziamenti.' },
  en: { replies: 'Collect replies and update the participant list.', party: 'Open the schedule and check useful contacts.', close: 'Record final payments and prepare thank-you messages.' },
  fr: { replies: 'Recueillez les réponses et actualisez la liste.', party: 'Ouvrez le programme et vérifiez les contacts utiles.', close: 'Enregistrez les soldes et préparez les remerciements.' },
  es: { replies: 'Recoge las respuestas y actualiza la lista.', party: 'Abre el programa y revisa los contactos útiles.', close: 'Registra los pagos finales y prepara los agradecimientos.' },
  de: { replies: 'Sammle Zusagen und aktualisiere die Teilnehmendenliste.', party: 'Öffne den Ablauf und prüfe wichtige Kontakte.', close: 'Erfasse die Schlusszahlungen und bereite Danksagungen vor.' },
} as const;

const copy: Record<CelebrationLocale, Copy> = {
  it: {
    graduation: { title: 'Laurea', scenario: 'Come vuoi organizzare la giornata?', intro: 'Tieni distinti proclamazione e festa. Puoi salvare l’orario quando l’università lo annuncia.', celebrant: 'Mi laureo e festeggio', organizer: 'Organizzo per chi si laurea', name: 'Nome di chi si laurea', date: 'Data della festa', dateHint: 'Lascia vuoto se non è ancora definita. Aggiungi la proclamazione nel programma.', venue: 'Luogo della festa',
      scenarios: { toast: 'Brindisi vicino all’università', dinner: 'Cena con familiari e amici', hall: 'Festa in locale' },
      tasks: { prepare: 'Concorda luogo e formula della festa.', invite: 'Verifica posti e ingresso per la proclamazione.', replies: shared.it.replies, final: 'Conferma il numero definitivo al locale.', party: shared.it.party, close: shared.it.close },
      invite: ['Festeggio la mia laurea e mi farebbe piacere averti con me!', 'Festeggiamo la laurea di {name} e ci farebbe piacere averti con noi.'] },
    communion: { title: 'Prima Comunione', scenario: 'Come vuoi organizzare la giornata?', intro: 'Organizza celebrazione e pranzo. Nel programma inserisci chiesa, pranzo e ritrovi.', celebrant: 'Ricevo io la Prima Comunione', organizer: 'Organizzo come genitore o familiare', name: 'Nome di chi fa la Prima Comunione', date: 'Data della celebrazione', dateHint: 'Lascia vuoto se è ancora da confermare con la comunità.', venue: 'Chiesa o luogo della celebrazione',
      scenarios: { home: 'Pranzo a casa', restaurant: 'Pranzo al ristorante' },
      tasks: { prepare: 'Conferma data e ritrovo con la comunità.', invite: 'Prepara gli inviti per celebrazione e pranzo.', replies: shared.it.replies, final: 'Conferma pasti e posti con chi ospita il pranzo.', party: shared.it.party, close: shared.it.close },
      invite: ['Con gioia vi invitiamo alla Prima Comunione di {name}.', 'Con gioia vi invitiamo alla Prima Comunione di {name}.'] },
    baptism: { title: 'Battesimo', scenario: 'Dopo la celebrazione, dove festeggiate?', intro: 'Organizza celebrazione e festa. Nel programma inserisci chiesa, padrini e ritrovo.', celebrant: 'Organizzo come genitore', organizer: 'Organizzo come familiare', name: 'Nome del bambino o della bambina', date: 'Data del battesimo', dateHint: 'Lascia vuoto se è ancora da confermare con la parrocchia.', venue: 'Chiesa o parrocchia',
      scenarios: { home: 'Rinfresco a casa', restaurant: 'Pranzo al ristorante', hall: 'Festa in sala' },
      tasks: { prepare: 'Concorda data, documenti e incontro con la parrocchia.', invite: 'Scegli padrino e madrina e prepara gli inviti.', replies: shared.it.replies, final: 'Conferma pasti, torta e bomboniere.', party: shared.it.party, close: shared.it.close },
      invite: ['Con gioia vi invitiamo al Battesimo di {name}.', 'Con gioia vi invitiamo al Battesimo di {name}.'] },
    confirmation: { title: 'Cresima', scenario: 'Come vuoi organizzare la giornata?', intro: 'Organizza la cerimonia e il ritrovo secondo gli accordi con la comunità.', celebrant: 'Ricevo io la Cresima', organizer: 'Organizzo per un’altra persona', name: 'Nome di chi riceve la Cresima', date: 'Data della cerimonia', dateHint: 'Lascia vuoto finché non è concordata con la comunità.', venue: 'Chiesa o luogo della cerimonia',
      scenarios: { ceremony: 'Sola cerimonia', lunch: 'Cerimonia con pranzo', aperitif: 'Cerimonia con aperitivo' },
      tasks: { prepare: 'Concorda con la comunità data e dettagli della cerimonia.', invite: 'Annota gli incontri e i ruoli concordati, come Padrino o Madrina.', replies: shared.it.replies, final: 'Ricontrolla orari, ritrovo e accessi.', party: shared.it.party, close: shared.it.close },
      invite: ['Mi farebbe piacere averti con me il giorno della mia Cresima.', 'Ci farebbe piacere averti con noi per la Cresima di {name}.'] },
  },
  en: {
    graduation: { title: 'Graduation', scenario: 'How would you like to plan the day?', intro: 'Keep the ceremony and party separate. Save the time when the university announces it.', celebrant: 'I am graduating and celebrating', organizer: 'I am organizing for the graduate', name: 'Name of the graduate', date: 'Party date', dateHint: 'Leave blank if not decided yet. Add the graduation ceremony to the programme.', venue: 'Party venue',
      scenarios: { toast: 'Toast near the university', dinner: 'Dinner with family and friends', hall: 'Party at a venue' },
      tasks: { prepare: 'Agree on the party venue and format.', invite: 'Check seats and access for the graduation ceremony.', replies: shared.en.replies, final: 'Confirm final numbers with the venue.', party: shared.en.party, close: shared.en.close },
      invite: ['I’m celebrating my graduation and I’d love you to join me!', 'We’re celebrating {name}’s graduation and would love you to join us.'] },
    communion: { title: 'First Communion', scenario: 'How would you like to plan the day?', intro: 'Plan the ceremony and lunch. Add the church, lunch and meeting points to the programme.', celebrant: 'I am receiving First Communion', organizer: 'I am organizing as a parent or relative', name: 'Name of the person receiving First Communion', date: 'Ceremony date', dateHint: 'Leave blank if it still needs confirming with the community.', venue: 'Church or ceremony venue',
      scenarios: { home: 'Lunch at home', restaurant: 'Restaurant lunch' },
      tasks: { prepare: 'Confirm the date and meeting point with the community.', invite: 'Prepare invitations for the ceremony and lunch.', replies: shared.en.replies, final: 'Confirm meals and seating with the lunch host.', party: shared.en.party, close: shared.en.close },
      invite: ['We warmly invite you to celebrate the First Communion of {name}.', 'We warmly invite you to celebrate the First Communion of {name}.'] },
    baptism: { title: 'Baptism', scenario: 'Where will you celebrate after the ceremony?', intro: 'Plan the ceremony and the party. Add the church, godparents and meeting point to the programme.', celebrant: 'I am organizing as a parent', organizer: 'I am organizing as a relative', name: 'Name of the baby', date: 'Baptism date', dateHint: 'Leave blank if it still needs confirming with the parish.', venue: 'Church or parish',
      scenarios: { home: 'Reception at home', restaurant: 'Restaurant lunch', hall: 'Party at a venue' },
      tasks: { prepare: 'Agree the date, documents and meeting with the parish.', invite: 'Choose the godparents and prepare the invitations.', replies: shared.en.replies, final: 'Confirm meals, cake and favours.', party: shared.en.party, close: shared.en.close },
      invite: ['We warmly invite you to the Baptism of {name}.', 'We warmly invite you to the Baptism of {name}.'] },
    confirmation: { title: 'Confirmation', scenario: 'How would you like to plan the day?', intro: 'Plan the ceremony and gathering with your community.', celebrant: 'I am being confirmed', organizer: 'I am organizing for someone else', name: 'Name of the person being confirmed', date: 'Ceremony date', dateHint: 'Leave blank until it is agreed with the community.', venue: 'Church or ceremony venue',
      scenarios: { ceremony: 'Ceremony only', lunch: 'Ceremony and lunch', aperitif: 'Ceremony and refreshments' },
      tasks: { prepare: 'Agree on the ceremony date and details with the community.', invite: 'Record agreed meetings and roles, such as the sponsor.', replies: shared.en.replies, final: 'Recheck times, meeting point and access.', party: shared.en.party, close: shared.en.close },
      invite: ['I would love you to join me on my Confirmation day.', 'We would love you to join us for {name}’s Confirmation.'] },
  },
  fr: {
    graduation: { title: 'Remise de diplôme', scenario: 'Comment souhaitez-vous organiser la journée ?', intro: 'Distinguez la remise du diplôme et la fête. Enregistrez l’horaire quand l’université l’annonce.', celebrant: 'J’obtiens mon diplôme et je fête', organizer: 'J’organise pour la personne diplômée', name: 'Prénom de la personne diplômée', date: 'Date de la fête', dateHint: 'Laissez vide si elle n’est pas encore fixée. Ajoutez la cérémonie au programme.', venue: 'Lieu de la fête',
      scenarios: { toast: 'Verre près de l’université', dinner: 'Dîner avec les proches', hall: 'Fête dans un établissement' },
      tasks: { prepare: 'Convenez du lieu et du format de la fête.', invite: 'Vérifiez les places et l’accès à la cérémonie.', replies: shared.fr.replies, final: 'Confirmez le nombre définitif au lieu d’accueil.', party: shared.fr.party, close: shared.fr.close },
      invite: ['Je fête mon diplôme et j’aimerais beaucoup vous avoir à mes côtés !', 'Nous fêtons le diplôme de {name} et serions heureux de vous accueillir.'] },
    communion: { title: 'Première communion', scenario: 'Comment souhaitez-vous organiser la journée ?', intro: 'Organisez la célébration et le repas. Ajoutez l’église, le repas et les rendez-vous au programme.', celebrant: 'Je fais ma première communion', organizer: 'J’organise comme parent ou proche', name: 'Prénom de la personne qui fait sa première communion', date: 'Date de la célébration', dateHint: 'Laissez vide si elle reste à confirmer avec la communauté.', venue: 'Église ou lieu de la célébration',
      scenarios: { home: 'Repas à la maison', restaurant: 'Repas au restaurant' },
      tasks: { prepare: 'Confirmez la date et le rendez-vous avec la communauté.', invite: 'Préparez les invitations à la cérémonie et au repas.', replies: shared.fr.replies, final: 'Confirmez les repas et les places avec le lieu d’accueil.', party: shared.fr.party, close: shared.fr.close },
      invite: ['Nous avons la joie de vous inviter à la première communion de {name}.', 'Nous avons la joie de vous inviter à la première communion de {name}.'] },
    baptism: { title: 'Baptême', scenario: 'Où fêtez-vous après la célébration ?', intro: 'Organisez la célébration et la fête. Ajoutez l’église, le parrain, la marraine et le rendez-vous au programme.', celebrant: 'J’organise comme parent', organizer: 'J’organise comme proche', name: 'Prénom du bébé', date: 'Date du baptême', dateHint: 'Laissez vide si elle reste à confirmer avec la paroisse.', venue: 'Église ou paroisse',
      scenarios: { home: 'Réception à la maison', restaurant: 'Repas au restaurant', hall: 'Fête en salle' },
      tasks: { prepare: 'Convenez de la date, des documents et de la rencontre avec la paroisse.', invite: 'Choisissez parrain et marraine et préparez les invitations.', replies: shared.fr.replies, final: 'Confirmez les repas, le gâteau et les dragées.', party: shared.fr.party, close: shared.fr.close },
      invite: ['Nous avons la joie de vous inviter au baptême de {name}.', 'Nous avons la joie de vous inviter au baptême de {name}.'] },
    confirmation: { title: 'Confirmation', scenario: 'Comment souhaitez-vous organiser la journée ?', intro: 'Organisez la cérémonie et la rencontre avec votre communauté.', celebrant: 'Je reçois la confirmation', organizer: 'J’organise pour une autre personne', name: 'Nom de la personne qui reçoit la confirmation', date: 'Date de la cérémonie', dateHint: 'Laissez vide tant qu’elle n’est pas convenue avec la communauté.', venue: 'Église ou lieu de la cérémonie',
      scenarios: { ceremony: 'Cérémonie seule', lunch: 'Cérémonie et déjeuner', aperitif: 'Cérémonie et apéritif' },
      tasks: { prepare: 'Convenez de la date et des détails avec la communauté.', invite: 'Notez les rencontres et les rôles convenus, comme parrain ou marraine.', replies: shared.fr.replies, final: 'Revérifiez les horaires, le rendez-vous et les accès.', party: shared.fr.party, close: shared.fr.close },
      invite: ['Je serais heureux de vous avoir à mes côtés le jour de ma confirmation.', 'Nous serions heureux de vous accueillir pour la confirmation de {name}.'] },
  },
  es: {
    graduation: { title: 'Graduación', scenario: '¿Cómo quieres organizar el día?', intro: 'Separa la ceremonia y la fiesta. Guarda la hora cuando la anuncie la universidad.', celebrant: 'Me gradúo y lo celebro', organizer: 'Organizo para quien se gradúa', name: 'Nombre de quien se gradúa', date: 'Fecha de la fiesta', dateHint: 'Déjala vacía si aún no está definida. Añade la ceremonia al programa.', venue: 'Lugar de la fiesta',
      scenarios: { toast: 'Brindis cerca de la universidad', dinner: 'Cena con familiares y amigos', hall: 'Fiesta en un local' },
      tasks: { prepare: 'Acuerda el lugar y el formato de la fiesta.', invite: 'Comprueba las plazas y el acceso a la ceremonia.', replies: shared.es.replies, final: 'Confirma el número definitivo con el local.', party: shared.es.party, close: shared.es.close },
      invite: ['¡Celebro mi graduación y me encantaría que me acompañaras!', 'Celebramos la graduación de {name} y nos gustaría que nos acompañaras.'] },
    communion: { title: 'Primera Comunión', scenario: '¿Cómo quieres organizar el día?', intro: 'Organiza la celebración y la comida. Añade la iglesia, la comida y los puntos de encuentro al programa.', celebrant: 'Recibo yo la Primera Comunión', organizer: 'Organizo como madre, padre o familiar', name: 'Nombre de quien recibe la Primera Comunión', date: 'Fecha de la celebración', dateHint: 'Déjala vacía si aún debe confirmarse con la comunidad.', venue: 'Iglesia o lugar de la celebración',
      scenarios: { home: 'Comida en casa', restaurant: 'Comida en restaurante' },
      tasks: { prepare: 'Confirma la fecha y el punto de encuentro con la comunidad.', invite: 'Prepara las invitaciones para la ceremonia y la comida.', replies: shared.es.replies, final: 'Confirma los menús y las plazas con el anfitrión.', party: shared.es.party, close: shared.es.close },
      invite: ['Con alegría os invitamos a la Primera Comunión de {name}.', 'Con alegría os invitamos a la Primera Comunión de {name}.'] },
    baptism: { title: 'Bautizo', scenario: '¿Dónde lo celebráis después de la ceremonia?', intro: 'Organiza la ceremonia y la fiesta. Añade la iglesia, los padrinos y el punto de encuentro al programa.', celebrant: 'Organizo como madre o padre', organizer: 'Organizo como familiar', name: 'Nombre del bebé', date: 'Fecha del bautizo', dateHint: 'Déjala vacía si aún debe confirmarse con la parroquia.', venue: 'Iglesia o parroquia',
      scenarios: { home: 'Aperitivo en casa', restaurant: 'Comida en restaurante', hall: 'Fiesta en salón' },
      tasks: { prepare: 'Acuerda la fecha, los documentos y la reunión con la parroquia.', invite: 'Elige a los padrinos y prepara las invitaciones.', replies: shared.es.replies, final: 'Confirma menús, tarta y recuerdos.', party: shared.es.party, close: shared.es.close },
      invite: ['Con alegría os invitamos al bautizo de {name}.', 'Con alegría os invitamos al bautizo de {name}.'] },
    confirmation: { title: 'Confirmación', scenario: '¿Cómo quieres organizar el día?', intro: 'Organiza la ceremonia y el encuentro con tu comunidad.', celebrant: 'Recibo yo la Confirmación', organizer: 'Organizo para otra persona', name: 'Nombre de quien recibe la Confirmación', date: 'Fecha de la ceremonia', dateHint: 'Déjala vacía hasta acordarla con la comunidad.', venue: 'Iglesia o lugar de la ceremonia',
      scenarios: { ceremony: 'Solo ceremonia', lunch: 'Ceremonia y comida', aperitif: 'Ceremonia y aperitivo' },
      tasks: { prepare: 'Acuerda la fecha y los detalles con la comunidad.', invite: 'Anota los encuentros y los roles acordados, como padrino o madrina.', replies: shared.es.replies, final: 'Revisa horarios, punto de encuentro y accesos.', party: shared.es.party, close: shared.es.close },
      invite: ['Me gustaría que me acompañaras el día de mi Confirmación.', 'Nos gustaría que nos acompañaras en la Confirmación de {name}.'] },
  },
  de: {
    graduation: { title: 'Studienabschluss', scenario: 'Wie möchtest du den Tag gestalten?', intro: 'Plane Abschlussfeier und Party getrennt. Speichere die Uhrzeit, sobald die Universität sie bekannt gibt.', celebrant: 'Ich schließe ab und feiere', organizer: 'Ich organisiere für die Person mit Abschluss', name: 'Name der Person mit Studienabschluss', date: 'Datum der Feier', dateHint: 'Leer lassen, wenn es noch offen ist. Trage die Abschlusszeremonie ins Programm ein.', venue: 'Ort der Feier',
      scenarios: { toast: 'Anstoßen nahe der Universität', dinner: 'Essen mit Familie und Freunden', hall: 'Feier in einer Location' },
      tasks: { prepare: 'Vereinbare Ort und Format der Feier.', invite: 'Prüfe Plätze und Zugang zur Abschlusszeremonie.', replies: shared.de.replies, final: 'Bestätige die endgültige Personenzahl mit der Location.', party: shared.de.party, close: shared.de.close },
      invite: ['Ich feiere meinen Studienabschluss und würde mich freuen, wenn du dabei bist!', 'Wir feiern den Studienabschluss von {name} und freuen uns, wenn du dabei bist.'] },
    communion: { title: 'Erstkommunion', scenario: 'Wie möchtest du den Tag gestalten?', intro: 'Plane Feier und Essen. Trage Kirche, Essen und Treffpunkte ins Programm ein.', celebrant: 'Ich gehe selbst zur Erstkommunion', organizer: 'Ich organisiere als Elternteil oder Angehörige', name: 'Name der Person, die zur Erstkommunion geht', date: 'Datum der Feier', dateHint: 'Leer lassen, wenn es noch mit der Gemeinde abzustimmen ist.', venue: 'Kirche oder Ort der Feier',
      scenarios: { home: 'Essen zu Hause', restaurant: 'Essen im Restaurant' },
      tasks: { prepare: 'Bestätige Datum und Treffpunkt mit der Gemeinde.', invite: 'Bereite Einladungen für Zeremonie und Essen vor.', replies: shared.de.replies, final: 'Bestätige Mahlzeiten und Plätze mit dem Gastgeber.', party: shared.de.party, close: shared.de.close },
      invite: ['Wir laden euch herzlich zur Erstkommunion von {name} ein.', 'Wir laden euch herzlich zur Erstkommunion von {name} ein.'] },
    baptism: { title: 'Taufe', scenario: 'Wo feiert ihr nach der Taufe?', intro: 'Plane Taufe und Feier. Trage Kirche, Paten und Treffpunkt ins Programm ein.', celebrant: 'Ich organisiere als Elternteil', organizer: 'Ich organisiere als Angehörige', name: 'Name des Kindes', date: 'Datum der Taufe', dateHint: 'Leer lassen, wenn es noch mit der Pfarrei abzustimmen ist.', venue: 'Kirche oder Pfarrei',
      scenarios: { home: 'Empfang zu Hause', restaurant: 'Essen im Restaurant', hall: 'Feier im Saal' },
      tasks: { prepare: 'Vereinbare Datum, Unterlagen und Gespräch mit der Pfarrei.', invite: 'Wähle die Paten und bereite die Einladungen vor.', replies: shared.de.replies, final: 'Bestätige Essen, Torte und Gastgeschenke.', party: shared.de.party, close: shared.de.close },
      invite: ['Wir laden euch herzlich zur Taufe von {name} ein.', 'Wir laden euch herzlich zur Taufe von {name} ein.'] },
    confirmation: { title: 'Firmung', scenario: 'Wie möchtest du den Tag gestalten?', intro: 'Plane Zeremonie und Beisammensein mit deiner Gemeinde.', celebrant: 'Ich werde gefirmt', organizer: 'Ich organisiere für eine andere Person', name: 'Name der Person, die gefirmt wird', date: 'Datum der Zeremonie', dateHint: 'Leer lassen, bis es mit der Gemeinde vereinbart ist.', venue: 'Kirche oder Ort der Zeremonie',
      scenarios: { ceremony: 'Nur Zeremonie', lunch: 'Zeremonie mit Essen', aperitif: 'Zeremonie mit kleinem Empfang' },
      tasks: { prepare: 'Vereinbare Datum und Einzelheiten mit der Gemeinde.', invite: 'Notiere vereinbarte Treffen und Rollen, etwa Firmpate oder Firmpatin.', replies: shared.de.replies, final: 'Prüfe Uhrzeiten, Treffpunkt und Zugänge erneut.', party: shared.de.party, close: shared.de.close },
      invite: ['Ich würde mich freuen, wenn du bei meiner Firmung dabei bist.', 'Wir freuen uns, wenn du bei der Firmung von {name} dabei bist.'] },
  },
};
export function getCeremonyCopy(locale: string): Copy {
  return copy[locale as CelebrationLocale] || copy.it;
}
