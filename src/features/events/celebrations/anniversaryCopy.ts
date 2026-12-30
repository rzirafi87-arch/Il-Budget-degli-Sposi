import type { CelebrationLocale } from './model';

/**
 * Wedding anniversary copy for the private planner.
 * Source: docs/eventi/materiali_20261223/eventi/anniversary (title, name label,
 * subtitle, scenarios, tasks and invitation openings). The years label, role labels
 * and the merged "prepare" and "invite" tasks are new proposals pending editorial review.
 * Years and any ceremony stay optional, as the materials require.
 */
type TaskId = 'prepare' | 'invite' | 'replies' | 'final' | 'party' | 'close';
export type AnniversaryScenario = 'dinner' | 'family' | 'vows';
export type AnniversaryCopy = {
  title: string; intro: string; scenario: string; celebrant: string; organizer: string; name: string; years: string;
  date: string; dateHint: string; venue: string;
  scenarios: Record<AnniversaryScenario, string>;
  tasks: Record<TaskId, string>;
  /** Replaces the "prepare" task when the couple renews their vows. */
  prepareVows: string;
  /** Invitation opening: [our own anniversary, another couple's with {name}]. */
  invite: readonly [string, string];
};

const copy: Record<CelebrationLocale, AnniversaryCopy> = {
  it: {
    title: 'Anniversario di matrimonio', intro: 'Una giornata per la vostra storia, con la formula che preferite. Numero di anni e rito sono facoltativi.',
    scenario: 'Come volete festeggiare?', celebrant: 'Festeggiamo il nostro anniversario', organizer: 'Organizzo per un’altra coppia',
    name: 'Nomi della coppia', years: 'Anni di matrimonio (facoltativo)', date: 'Data della festa', dateHint: 'Lascia vuoto se la data è da definire.', venue: 'Luogo della festa',
    scenarios: { dinner: 'Cena intima', family: 'Festa con la famiglia', vows: 'Rinnovo delle promesse e festa' },
    tasks: { prepare: 'Concorda la formula e prenota il tavolo o lo spazio scelto.', invite: 'Chiedi se raccogliere foto e messaggi, poi condividi l’invito.', replies: 'Raccogli le conferme e aggiorna i partecipanti.', final: 'Prepara il promemoria con i dettagli confermati.', party: 'Apri il programma e controlla i recapiti utili.', close: 'Registra i saldi e prepara i ringraziamenti.' },
    prepareVows: 'Concorda tempi e luogo del rinnovo delle promesse.',
    invite: ['Festeggiamo il nostro anniversario e ci piacerebbe averti con noi.', 'Ti invitiamo a festeggiare l’anniversario di {name}.'],
  },
  en: {
    title: 'Wedding anniversary', intro: 'A day for your story, in the way you choose. The number of years and any ceremony are optional.',
    scenario: 'How would you like to celebrate?', celebrant: 'We are celebrating our anniversary', organizer: 'I am organizing for another couple',
    name: 'Couple’s names', years: 'Years married (optional)', date: 'Celebration date', dateHint: 'Leave blank if the date is undecided.', venue: 'Venue',
    scenarios: { dinner: 'Intimate dinner', family: 'Family celebration', vows: 'Vow renewal and celebration' },
    tasks: { prepare: 'Agree on the format and book the chosen table or venue.', invite: 'Ask whether to collect photos and messages, then share the invitation.', replies: 'Collect replies and update the participant list.', final: 'Prepare the reminder with confirmed details.', party: 'Open the schedule and check useful contacts.', close: 'Record final payments and prepare thank-you messages.' },
    prepareVows: 'Agree on the time and place for the vow renewal.',
    invite: ['We’re celebrating our anniversary and would love you to join us.', 'You’re invited to celebrate {name}’s wedding anniversary.'],
  },
  fr: {
    title: 'Anniversaire de mariage', intro: 'Une journée pour votre histoire, selon vos envies. Le nombre d’années et la cérémonie sont facultatifs.',
    scenario: 'Comment souhaitez-vous fêter ?', celebrant: 'Nous fêtons notre anniversaire de mariage', organizer: 'J’organise pour un autre couple',
    name: 'Prénoms du couple', years: 'Années de mariage (facultatif)', date: 'Date de la fête', dateHint: 'Laissez vide si la date reste à définir.', venue: 'Lieu de la fête',
    scenarios: { dinner: 'Dîner intime', family: 'Fête en famille', vows: 'Renouvellement des vœux et fête' },
    tasks: { prepare: 'Convenez du format et réservez la table ou le lieu choisi.', invite: 'Demandez si des photos et messages sont souhaités, puis partagez l’invitation.', replies: 'Recueillez les réponses et actualisez la liste.', final: 'Préparez le rappel avec les informations confirmées.', party: 'Ouvrez le programme et vérifiez les contacts utiles.', close: 'Enregistrez les soldes et préparez les remerciements.' },
    prepareVows: 'Convenez du lieu et de l’horaire du renouvellement des vœux.',
    invite: ['Nous fêtons notre anniversaire de mariage et serions heureux de vous accueillir.', 'Nous vous invitons à fêter l’anniversaire de mariage de {name}.'],
  },
  es: {
    title: 'Aniversario de boda', intro: 'Un día para vuestra historia, a vuestra manera. El número de años y la ceremonia son opcionales.',
    scenario: '¿Cómo queréis celebrarlo?', celebrant: 'Celebramos nuestro aniversario', organizer: 'Organizo para otra pareja',
    name: 'Nombres de la pareja', years: 'Años de casados (opcional)', date: 'Fecha de la fiesta', dateHint: 'Deja vacío si la fecha está por definir.', venue: 'Lugar de la fiesta',
    scenarios: { dinner: 'Cena íntima', family: 'Fiesta familiar', vows: 'Renovación de votos y fiesta' },
    tasks: { prepare: 'Acuerda el formato y reserva la mesa o el espacio elegido.', invite: 'Pregunta si se desean recopilar fotos y mensajes y comparte la invitación.', replies: 'Recoge las respuestas y actualiza la lista.', final: 'Prepara el recordatorio con los datos confirmados.', party: 'Abre el programa y revisa los contactos útiles.', close: 'Registra los pagos finales y prepara los agradecimientos.' },
    prepareVows: 'Acuerda la hora y el lugar de la renovación de votos.',
    invite: ['Celebramos nuestro aniversario de boda y nos gustaría que nos acompañaras.', 'Te invitamos a celebrar el aniversario de boda de {name}.'],
  },
  de: {
    title: 'Hochzeitstag', intro: 'Ein Tag für eure Geschichte, so wie ihr ihn möchtet. Anzahl der Jahre und Zeremonie sind optional.',
    scenario: 'Wie möchtet ihr feiern?', celebrant: 'Wir feiern unseren Hochzeitstag', organizer: 'Ich organisiere für ein anderes Paar',
    name: 'Namen des Paares', years: 'Ehejahre (optional)', date: 'Datum der Feier', dateHint: 'Leer lassen, wenn das Datum noch offen ist.', venue: 'Ort der Feier',
    scenarios: { dinner: 'Essen im kleinen Kreis', family: 'Familienfeier', vows: 'Erneuerung des Eheversprechens und Feier' },
    tasks: { prepare: 'Stimme das Format ab und reserviere den gewählten Tisch oder Ort.', invite: 'Frage, ob Fotos und Nachrichten gesammelt werden sollen, und teile die Einladung.', replies: 'Sammle Zusagen und aktualisiere die Teilnehmendenliste.', final: 'Bereite die Erinnerung mit den bestätigten Angaben vor.', party: 'Öffne den Ablauf und prüfe wichtige Kontakte.', close: 'Erfasse die Schlusszahlungen und bereite Danksagungen vor.' },
    prepareVows: 'Vereinbare Ort und Zeit für die Erneuerung des Eheversprechens.',
    invite: ['Wir feiern unseren Hochzeitstag und freuen uns, wenn du dabei bist.', 'Wir laden dich zum Hochzeitstag von {name} ein.'],
  },
};
export const anniversaryCopies = copy;
export function getAnniversaryCopy(locale: string): AnniversaryCopy {
  return copy[locale as CelebrationLocale] || copy.it;
}
