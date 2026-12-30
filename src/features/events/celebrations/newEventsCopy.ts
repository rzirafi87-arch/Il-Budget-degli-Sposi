import type { CelebrationLocale, CelebrationPlan } from './model';
import { organizedEventDefinitions, organizedEventTypes } from './organizedEventsCopy';

/**
 * Copy for the event types that were still "coming soon": gender reveal, baby shower,
 * retirement, engagement party, proposal, corporate event, Bar/Bat Mitzvah, quinceañera
 * and charity or cultural gala.
 * Titles, subtitles, name labels, formats, tasks and most invitation openings come from
 * docs/eventi/materiali_20261223/eventi/<type>/profilo.json (tasks 1+2 → prepare, 3 → invite,
 * 5 → replies, 4+6 → final, 7 → party, 8 → close). Role labels and the corporate, gala and
 * Bar/Bat Mitzvah openings are new proposals pending editorial review: the materials use
 * placeholders the planner does not collect. Formats reuse the stored scenario keys of the
 * existing celebrations, with event-specific labels.
 */
export const newEventTypes = ['gender-reveal', 'baby-shower', 'retirement', 'engagement-party', 'proposal', 'corporate', 'bar-mitzvah', 'quinceanera', 'charity-gala', ...organizedEventTypes] as const;
export type NewEventType = typeof newEventTypes[number];
export function isNewEventType(value: unknown): value is NewEventType {
  return typeof value === 'string' && (newEventTypes as readonly string[]).includes(value);
}
type TaskId = 'prepare' | 'invite' | 'replies' | 'final' | 'party' | 'close';
export type NewEventCopy = {
  title: string; intro: string; name: string; celebrant: string; organizer: string;
  scenarios: Partial<Record<CelebrationPlan['scenario'], string>>;
  tasks: Record<TaskId, string>;
  /** Invitation opening: [own event, organized for {name}]. */
  invite: readonly [string, string];
};
type NewEventDefinition = { scenarios: readonly CelebrationPlan['scenario'][]; copy: Record<CelebrationLocale, NewEventCopy> };

const comingSoonDefinitions = {
 "gender-reveal": {
  "scenarios": [
   "home",
   "day-out",
   "hall"
  ],
  "copy": {
   "it": {
    "title": "Gender reveal",
    "intro": "Organizza un annuncio raccolto e condividi solo i dettagli scelti.",
    "name": "Nomi da mostrare nell’invito",
    "celebrant": "Siamo i futuri genitori",
    "organizer": "Organizzo per i futuri genitori",
    "scenarios": {
     "home": "Annuncio a casa",
     "day-out": "Merenda in giardino",
     "hall": "Incontro in un locale"
    },
    "tasks": {
     "prepare": "Concorda cosa condividere e con chi. Scegli il gesto dell’annuncio e il referente.",
     "invite": "Conferma luogo e alternativa al coperto.",
     "replies": "Raccogli le conferme e aggiorna i partecipanti.",
     "final": "Verifica che i messaggi non anticipino l’annuncio. Prepara il promemoria con i dettagli confermati.",
     "party": "Apri il programma e controlla i recapiti utili.",
     "close": "Registra i saldi e prepara i ringraziamenti."
    },
    "invite": [
     "Ci piacerebbe averti con noi per condividere una notizia speciale.",
     "Ti invitiamo a condividere un momento speciale con {name}."
    ]
   },
   "en": {
    "title": "Gender reveal",
    "intro": "Plan a gathering and share only the details you choose.",
    "name": "Names to show on the invitation",
    "celebrant": "We are the parents-to-be",
    "organizer": "I am organizing for the parents-to-be",
    "scenarios": {
     "home": "Announcement at home",
     "day-out": "Garden gathering",
     "hall": "Gathering at a venue"
    },
    "tasks": {
     "prepare": "Agree on what to share and with whom. Choose the announcement moment and contact person.",
     "invite": "Confirm the venue and indoor alternative.",
     "replies": "Collect replies and update the participant list.",
     "final": "Check that messages do not reveal the announcement. Prepare the reminder with confirmed details.",
     "party": "Open the schedule and check useful contacts.",
     "close": "Record final payments and prepare thank-you messages."
    },
    "invite": [
     "We would love you to join us to share some special news.",
     "You’re invited to share a special moment with {name}."
    ]
   },
   "fr": {
    "title": "Gender reveal",
    "intro": "Préparez une rencontre et partagez les détails choisis.",
    "name": "Prénoms à afficher sur l’invitation",
    "celebrant": "Nous sommes les futurs parents",
    "organizer": "J’organise pour les futurs parents",
    "scenarios": {
     "home": "Annonce à la maison",
     "day-out": "Goûter au jardin",
     "hall": "Rencontre dans un établissement"
    },
    "tasks": {
     "prepare": "Convenez des informations à partager et des destinataires. Choisissez le moment de l’annonce et le référent.",
     "invite": "Confirmez le lieu et la solution abritée.",
     "replies": "Recueillez les réponses et actualisez la liste.",
     "final": "Vérifiez que les messages ne dévoilent pas l’annonce. Préparez le rappel avec les informations confirmées.",
     "party": "Ouvrez le programme et vérifiez les contacts utiles.",
     "close": "Enregistrez les soldes et préparez les remerciements."
    },
    "invite": [
     "Nous aimerions vous retrouver pour partager une nouvelle spéciale.",
     "Nous vous invitons à partager un moment spécial avec {name}."
    ]
   },
   "es": {
    "title": "Revelación del sexo del bebé",
    "intro": "Prepara un encuentro y comparte solo los detalles elegidos.",
    "name": "Nombres para la invitación",
    "celebrant": "Somos los futuros padres",
    "organizer": "Organizo para los futuros padres",
    "scenarios": {
     "home": "Anuncio en casa",
     "day-out": "Merienda en el jardín",
     "hall": "Encuentro en un local"
    },
    "tasks": {
     "prepare": "Acuerda qué compartir y con quién. Elige el momento del anuncio y la persona responsable.",
     "invite": "Confirma el lugar y la alternativa cubierta.",
     "replies": "Recoge las respuestas y actualiza la lista.",
     "final": "Comprueba que los mensajes no adelanten el anuncio. Prepara el recordatorio con los datos confirmados.",
     "party": "Abre el programa y revisa los contactos útiles.",
     "close": "Registra los pagos finales y prepara los agradecimientos."
    },
    "invite": [
     "Nos gustaría que nos acompañaras para compartir una noticia especial.",
     "Te invitamos a compartir un momento especial con {name}."
    ]
   },
   "de": {
    "title": "Gender Reveal",
    "intro": "Plane ein Treffen und teile nur die gewünschten Angaben.",
    "name": "Namen auf der Einladung",
    "celebrant": "Wir sind die werdenden Eltern",
    "organizer": "Ich organisiere für die werdenden Eltern",
    "scenarios": {
     "home": "Bekanntgabe zu Hause",
     "day-out": "Treffen im Garten",
     "hall": "Treffen in einer Location"
    },
    "tasks": {
     "prepare": "Vereinbare, welche Angaben mit wem geteilt werden. Wähle die Form der Bekanntgabe und die Kontaktperson.",
     "invite": "Bestätige Ort und überdachte Alternative.",
     "replies": "Sammle Zusagen und aktualisiere die Teilnehmendenliste.",
     "final": "Prüfe, dass Nachrichten die Bekanntgabe nicht vorwegnehmen. Bereite die Erinnerung mit den bestätigten Angaben vor.",
     "party": "Öffne den Ablauf und prüfe wichtige Kontakte.",
     "close": "Erfasse die Schlusszahlungen und bereite Danksagungen vor."
    },
    "invite": [
     "Wir möchten eine besondere Nachricht mit dir teilen.",
     "Wir laden dich zu einem besonderen Moment mit {name} ein."
    ]
   }
  }
 },
 "baby-shower": {
  "scenarios": [
   "home",
   "lunch",
   "hall"
  ],
  "copy": {
   "it": {
    "title": "Baby shower",
    "intro": "Un incontro da organizzare secondo i desideri di chi festeggia.",
    "name": "Nomi da mostrare nell’evento",
    "celebrant": "È la nostra festa",
    "organizer": "Organizzo per i futuri genitori",
    "scenarios": {
     "home": "Merenda a casa",
     "lunch": "Brunch con amici",
     "hall": "Incontro in sala"
    },
    "tasks": {
     "prepare": "Concorda formula e durata con chi festeggia. Conferma spazio e servizio per gli ospiti.",
     "invite": "Scegli le attività desiderate e i materiali.",
     "replies": "Raccogli le conferme e aggiorna i partecipanti.",
     "final": "Verifica tempi, sedute e indicazioni per l’arrivo. Prepara il promemoria con i dettagli confermati.",
     "party": "Apri il programma e controlla i recapiti utili.",
     "close": "Registra i saldi e prepara i ringraziamenti."
    },
    "invite": [
     "Ci piacerebbe ritrovarci con te per il nostro Baby shower.",
     "Ti invitiamo al Baby shower per {name}."
    ]
   },
   "en": {
    "title": "Baby shower",
    "intro": "A gathering shaped around the wishes of those celebrating.",
    "name": "Names to display for the event",
    "celebrant": "It is our own celebration",
    "organizer": "I am hosting for the parents-to-be",
    "scenarios": {
     "home": "Afternoon gathering at home",
     "lunch": "Brunch with friends",
     "hall": "Gathering in a hall"
    },
    "tasks": {
     "prepare": "Agree on format and duration with those celebrating. Confirm the venue and refreshments.",
     "invite": "Choose the desired activities and materials.",
     "replies": "Collect replies and update the participant list.",
     "final": "Check timing, seating and arrival details. Prepare the reminder with confirmed details.",
     "party": "Open the schedule and check useful contacts.",
     "close": "Record final payments and prepare thank-you messages."
    },
    "invite": [
     "We would love you to join us for our baby shower.",
     "You’re invited to a baby shower for {name}."
    ]
   },
   "fr": {
    "title": "Baby shower",
    "intro": "Une rencontre selon les envies des personnes fêtées.",
    "name": "Prénoms à afficher pour l’événement",
    "celebrant": "C’est notre fête",
    "organizer": "J’organise pour les futurs parents",
    "scenarios": {
     "home": "Goûter à la maison",
     "lunch": "Brunch entre amis",
     "hall": "Rencontre en salle"
    },
    "tasks": {
     "prepare": "Convenez du format et de la durée avec les personnes fêtées. Confirmez le lieu et la restauration.",
     "invite": "Choisissez les activités souhaitées et le matériel.",
     "replies": "Recueillez les réponses et actualisez la liste.",
     "final": "Vérifiez les horaires, les places assises et l’arrivée. Préparez le rappel avec les informations confirmées.",
     "party": "Ouvrez le programme et vérifiez les contacts utiles.",
     "close": "Enregistrez les soldes et préparez les remerciements."
    },
    "invite": [
     "Nous aimerions vous retrouver pour notre baby shower.",
     "Nous vous invitons à la baby shower pour {name}."
    ]
   },
   "es": {
    "title": "Baby shower",
    "intro": "Un encuentro según los deseos de quienes celebran.",
    "name": "Nombres para mostrar en el evento",
    "celebrant": "Es nuestra fiesta",
    "organizer": "Organizo para los futuros padres",
    "scenarios": {
     "home": "Merienda en casa",
     "lunch": "Brunch con amigos",
     "hall": "Encuentro en una sala"
    },
    "tasks": {
     "prepare": "Acuerda formato y duración con quienes celebran. Confirma el espacio y el servicio para invitados.",
     "invite": "Elige las actividades deseadas y los materiales.",
     "replies": "Recoge las respuestas y actualiza la lista.",
     "final": "Revisa horarios, asientos e indicaciones de llegada. Prepara el recordatorio con los datos confirmados.",
     "party": "Abre el programa y revisa los contactos útiles.",
     "close": "Registra los pagos finales y prepara los agradecimientos."
    },
    "invite": [
     "Nos gustaría que nos acompañaras en nuestro baby shower.",
     "Te invitamos al baby shower de {name}."
    ]
   },
   "de": {
    "title": "Babyparty",
    "intro": "Ein Treffen nach den Wünschen der gefeierten Personen.",
    "name": "Anzeigenamen für die Veranstaltung",
    "celebrant": "Es ist unsere Feier",
    "organizer": "Ich organisiere für die werdenden Eltern",
    "scenarios": {
     "home": "Treffen zu Hause",
     "lunch": "Brunch mit Freunden",
     "hall": "Treffen in einem Saal"
    },
    "tasks": {
     "prepare": "Vereinbare Format und Dauer mit den gefeierten Personen. Bestätige Ort und Verpflegung.",
     "invite": "Wähle gewünschte Aktivitäten und Materialien.",
     "replies": "Sammle Zusagen und aktualisiere die Teilnehmendenliste.",
     "final": "Prüfe Zeiten, Sitzplätze und Ankunftshinweise. Bereite die Erinnerung mit den bestätigten Angaben vor.",
     "party": "Öffne den Ablauf und prüfe wichtige Kontakte.",
     "close": "Erfasse die Schlusszahlungen und bereite Danksagungen vor."
    },
    "invite": [
     "Wir freuen uns, wenn du bei unserer Babyparty dabei bist.",
     "Wir laden dich zur Babyparty für {name} ein."
    ]
   }
  }
 },
 "retirement": {
  "scenarios": [
   "aperitif",
   "dinner",
   "family"
  ],
  "copy": {
   "it": {
    "title": "Festa di pensionamento",
    "intro": "Organizza il saluto e i ricordi con tempi semplici.",
    "name": "Nome di chi festeggia",
    "celebrant": "Festeggio la mia pensione",
    "organizer": "Organizzo per un collega o un familiare",
    "scenarios": {
     "aperitif": "Saluto sul lavoro",
     "dinner": "Cena con colleghi e amici",
     "family": "Festa con familiari e amici"
    },
    "tasks": {
     "prepare": "Concorda il tipo di saluto con chi festeggia. Prenota lo spazio e concorda il menù.",
     "invite": "Raccogli i messaggi che possono essere condivisi.",
     "replies": "Raccogli le conferme e aggiorna i partecipanti.",
     "final": "Conferma l’ordine dei saluti e il referente. Prepara il promemoria con i dettagli confermati.",
     "party": "Apri il programma e controlla i recapiti utili.",
     "close": "Registra i saldi e prepara i ringraziamenti."
    },
    "invite": [
     "Mi piacerebbe festeggiare con te l’inizio di una nuova fase.",
     "Ci ritroviamo per festeggiare il pensionamento di {name}."
    ]
   },
   "en": {
    "title": "Retirement party",
    "intro": "Plan the farewell and memories at an easy pace.",
    "name": "Name of the person celebrating",
    "celebrant": "I am celebrating my retirement",
    "organizer": "For a colleague or relative",
    "scenarios": {
     "aperitif": "Workplace farewell",
     "dinner": "Dinner with colleagues and friends",
     "family": "Family and friends celebration"
    },
    "tasks": {
     "prepare": "Agree on the farewell format with the person celebrating. Book the venue and agree on the menu.",
     "invite": "Collect messages that may be shared.",
     "replies": "Collect replies and update the participant list.",
     "final": "Confirm the order of speeches and the contact person. Prepare the reminder with confirmed details.",
     "party": "Open the schedule and check useful contacts.",
     "close": "Record final payments and prepare thank-you messages."
    },
    "invite": [
     "I would love you to celebrate this new chapter with me.",
     "We’re getting together to celebrate {name}’s retirement."
    ]
   },
   "fr": {
    "title": "Fête de départ à la retraite",
    "intro": "Préparez le départ et les souvenirs en toute simplicité.",
    "name": "Prénom de la personne fêtée",
    "celebrant": "Je fête ma retraite",
    "organizer": "Pour un collègue ou un proche",
    "scenarios": {
     "aperitif": "Départ au travail",
     "dinner": "Dîner avec collègues et amis",
     "family": "Fête avec les proches"
    },
    "tasks": {
     "prepare": "Convenez du format avec la personne fêtée. Réservez le lieu et convenez du menu.",
     "invite": "Recueillez les messages autorisés à être partagés.",
     "replies": "Recueillez les réponses et actualisez la liste.",
     "final": "Confirmez l’ordre des interventions et le référent. Préparez le rappel avec les informations confirmées.",
     "party": "Ouvrez le programme et vérifiez les contacts utiles.",
     "close": "Enregistrez les soldes et préparez les remerciements."
    },
    "invite": [
     "J’aimerais fêter avec vous le début de cette nouvelle étape.",
     "Nous nous retrouvons pour fêter le départ à la retraite de {name}."
    ]
   },
   "es": {
    "title": "Fiesta de jubilación",
    "intro": "Organiza la despedida y los recuerdos con sencillez.",
    "name": "Nombre de quien celebra",
    "celebrant": "Celebro mi jubilación",
    "organizer": "Para un compañero o familiar",
    "scenarios": {
     "aperitif": "Despedida en el trabajo",
     "dinner": "Cena con compañeros y amigos",
     "family": "Fiesta con familiares y amigos"
    },
    "tasks": {
     "prepare": "Acuerda el tipo de despedida con quien celebra. Reserva el espacio y acuerda el menú.",
     "invite": "Recoge los mensajes que se pueden compartir.",
     "replies": "Recoge las respuestas y actualiza la lista.",
     "final": "Confirma el orden de las intervenciones y el referente. Prepara el recordatorio con los datos confirmados.",
     "party": "Abre el programa y revisa los contactos útiles.",
     "close": "Registra los pagos finales y prepara los agradecimientos."
    },
    "invite": [
     "Me gustaría celebrar contigo el comienzo de esta nueva etapa.",
     "Nos reunimos para celebrar la jubilación de {name}."
    ]
   },
   "de": {
    "title": "Abschiedsfeier zum Ruhestand",
    "intro": "Plane Abschied und Erinnerungen in einem passenden Rahmen.",
    "name": "Name der gefeierten Person",
    "celebrant": "Ich feiere meinen Ruhestand",
    "organizer": "Für Kollegen oder Angehörige",
    "scenarios": {
     "aperitif": "Abschied am Arbeitsplatz",
     "dinner": "Essen mit Kollegen und Freunden",
     "family": "Feier mit Familie und Freunden"
    },
    "tasks": {
     "prepare": "Stimme die Form des Abschieds mit der gefeierten Person ab. Reserviere den Ort und vereinbare das Menü.",
     "invite": "Sammle Nachrichten, die geteilt werden dürfen.",
     "replies": "Sammle Zusagen und aktualisiere die Teilnehmendenliste.",
     "final": "Bestätige die Reihenfolge der Beiträge und die Kontaktperson. Bereite die Erinnerung mit den bestätigten Angaben vor.",
     "party": "Öffne den Ablauf und prüfe wichtige Kontakte.",
     "close": "Erfasse die Schlusszahlungen und bereite Danksagungen vor."
    },
    "invite": [
     "Ich möchte den Beginn dieses neuen Abschnitts mit dir feiern.",
     "Wir treffen uns, um den Ruhestand von {name} zu feiern."
    ]
   }
  }
 },
 "engagement-party": {
  "scenarios": [
   "home",
   "dinner",
   "hall"
  ],
  "copy": {
   "it": {
    "title": "Festa di fidanzamento",
    "intro": "Condividete il fidanzamento con una festa della vostra misura.",
    "name": "Nomi della coppia",
    "celebrant": "Festeggiamo il nostro fidanzamento",
    "organizer": "Organizzo per la coppia",
    "scenarios": {
     "home": "Incontro a casa",
     "dinner": "Cena con le famiglie",
     "hall": "Festa con amici"
    },
    "tasks": {
     "prepare": "Concorda con la coppia la festa e l’annuncio. Conferma luogo, tavolo e formula.",
     "invite": "Prepara l’invito senza una data di nozze obbligatoria.",
     "replies": "Raccogli le conferme e aggiorna i partecipanti.",
     "final": "Concorda eventuali interventi e fotografie. Prepara il promemoria con i dettagli confermati.",
     "party": "Apri il programma e controlla i recapiti utili.",
     "close": "Registra i saldi e prepara i ringraziamenti."
    },
    "invite": [
     "Ci siamo fidanzati e ci piacerebbe festeggiare con te.",
     "Ti invitiamo a festeggiare il fidanzamento di {name}."
    ]
   },
   "en": {
    "title": "Engagement party",
    "intro": "Celebrate your engagement in your own way.",
    "name": "Couple’s names",
    "celebrant": "We are celebrating our engagement",
    "organizer": "I am organizing for the couple",
    "scenarios": {
     "home": "Gathering at home",
     "dinner": "Dinner with the families",
     "hall": "Party with friends"
    },
    "tasks": {
     "prepare": "Agree on the party and announcement with the couple. Confirm venue, table and format.",
     "invite": "Prepare the invitation without requiring a wedding date.",
     "replies": "Collect replies and update the participant list.",
     "final": "Agree on any speeches and photos. Prepare the reminder with confirmed details.",
     "party": "Open the schedule and check useful contacts.",
     "close": "Record final payments and prepare thank-you messages."
    },
    "invite": [
     "We’re engaged and would love to celebrate with you.",
     "You’re invited to celebrate the engagement of {name}."
    ]
   },
   "fr": {
    "title": "Fête de fiançailles",
    "intro": "Fêtez vos fiançailles à votre manière.",
    "name": "Prénoms du couple",
    "celebrant": "Nous fêtons nos fiançailles",
    "organizer": "J’organise pour le couple",
    "scenarios": {
     "home": "Rencontre à la maison",
     "dinner": "Dîner avec les familles",
     "hall": "Fête avec les amis"
    },
    "tasks": {
     "prepare": "Convenez de la fête et de l’annonce avec le couple. Confirmez le lieu, la table et la formule.",
     "invite": "Préparez l’invitation sans imposer de date de mariage.",
     "replies": "Recueillez les réponses et actualisez la liste.",
     "final": "Convenez des éventuelles interventions et photos. Préparez le rappel avec les informations confirmées.",
     "party": "Ouvrez le programme et vérifiez les contacts utiles.",
     "close": "Enregistrez les soldes et préparez les remerciements."
    },
    "invite": [
     "Nous nous sommes fiancés et aimerions fêter cela avec vous.",
     "Nous vous invitons à fêter les fiançailles de {name}."
    ]
   },
   "es": {
    "title": "Fiesta de compromiso",
    "intro": "Celebrad vuestro compromiso a vuestra manera.",
    "name": "Nombres de la pareja",
    "celebrant": "Celebramos nuestro compromiso",
    "organizer": "Organizo para la pareja",
    "scenarios": {
     "home": "Encuentro en casa",
     "dinner": "Cena con las familias",
     "hall": "Fiesta con amigos"
    },
    "tasks": {
     "prepare": "Acuerda la fiesta y el anuncio con la pareja. Confirma el lugar, la mesa y el formato.",
     "invite": "Prepara la invitación sin exigir una fecha de boda.",
     "replies": "Recoge las respuestas y actualiza la lista.",
     "final": "Acuerda las intervenciones y las fotografías opcionales. Prepara el recordatorio con los datos confirmados.",
     "party": "Abre el programa y revisa los contactos útiles.",
     "close": "Registra los pagos finales y prepara los agradecimientos."
    },
    "invite": [
     "Nos hemos comprometido y nos gustaría celebrarlo contigo.",
     "Te invitamos a celebrar el compromiso de {name}."
    ]
   },
   "de": {
    "title": "Verlobungsfeier",
    "intro": "Feiert eure Verlobung so, wie es zu euch passt.",
    "name": "Namen des Paares",
    "celebrant": "Wir feiern unsere Verlobung",
    "organizer": "Ich organisiere für das Paar",
    "scenarios": {
     "home": "Treffen zu Hause",
     "dinner": "Essen mit den Familien",
     "hall": "Feier mit Freunden"
    },
    "tasks": {
     "prepare": "Stimme Feier und Bekanntgabe mit dem Paar ab. Bestätige Ort, Tisch und Format.",
     "invite": "Bereite die Einladung ohne verpflichtenden Hochzeitstermin vor.",
     "replies": "Sammle Zusagen und aktualisiere die Teilnehmendenliste.",
     "final": "Vereinbare gegebenenfalls Beiträge und Fotos. Bereite die Erinnerung mit den bestätigten Angaben vor.",
     "party": "Öffne den Ablauf und prüfe wichtige Kontakte.",
     "close": "Erfasse die Schlusszahlungen und bereite Danksagungen vor."
    },
    "invite": [
     "Wir haben uns verlobt und möchten mit dir feiern.",
     "Wir laden dich zur Verlobungsfeier von {name} ein."
    ]
   }
  }
 },
 "proposal": {
  "scenarios": [
   "home",
   "dinner",
   "toast"
  ],
  "copy": {
   "it": {
    "title": "Proposta di matrimonio",
    "intro": "Prepara un momento riservato, con i dettagli che contano per voi.",
    "name": "Titolo privato del progetto",
    "celebrant": "Faccio io la proposta",
    "organizer": "Aiuto chi fa la proposta",
    "scenarios": {
     "home": "Momento privato",
     "dinner": "Cena in un luogo scelto",
     "toast": "Proposta e ritrovo successivo"
    },
    "tasks": {
     "prepare": "Scegli un contesto adatto alle preferenze della coppia. Verifica luogo e alternativa in privato.",
     "invite": "Conferma gli eventuali collaboratori autorizzati.",
     "replies": "Verifica in privato gli accordi con chi collabora.",
     "final": "Concorda quando interrompere o rinviare il programma.",
     "party": "Apri il programma e controlla i recapiti utili.",
     "close": "Registra i saldi e prepara i ringraziamenti."
    },
    "invite": [
     "Ti chiedo un aiuto riservato per un momento che sto preparando.",
     "Messaggio riservato per chi collabora al progetto di {name}."
    ]
   },
   "en": {
    "title": "Marriage proposal",
    "intro": "Plan a private moment with the details that matter to you.",
    "name": "Private project title",
    "celebrant": "I am proposing",
    "organizer": "I am helping someone propose",
    "scenarios": {
     "home": "Private moment",
     "dinner": "Dinner at a chosen venue",
     "toast": "Proposal and later gathering"
    },
    "tasks": {
     "prepare": "Choose a setting that suits the couple’s preferences. Check the venue and alternative privately.",
     "invite": "Confirm any authorised helpers.",
     "replies": "Privately check arrangements with helpers.",
     "final": "Agree on when to stop or postpone the plan.",
     "party": "Open the schedule and check useful contacts.",
     "close": "Record final payments and prepare thank-you messages."
    },
    "invite": [
     "I would like your confidential help with a moment I’m planning.",
     "Private message for helpers working on {name}’s plan."
    ]
   },
   "fr": {
    "title": "Demande en mariage",
    "intro": "Préparez un moment privé avec les détails qui comptent pour vous.",
    "name": "Titre privé du projet",
    "celebrant": "C’est moi qui fais la demande",
    "organizer": "J’aide pour la demande",
    "scenarios": {
     "home": "Moment privé",
     "dinner": "Dîner dans un lieu choisi",
     "toast": "Demande et rencontre ensuite"
    },
    "tasks": {
     "prepare": "Choisissez un cadre adapté aux préférences du couple. Vérifiez le lieu et l’alternative en privé.",
     "invite": "Confirmez les personnes autorisées à aider.",
     "replies": "Vérifiez en privé les accords avec les personnes qui aident.",
     "final": "Convenez des conditions d’arrêt ou de report.",
     "party": "Ouvrez le programme et vérifiez les contacts utiles.",
     "close": "Enregistrez les soldes et préparez les remerciements."
    },
    "invite": [
     "Je vous demande une aide confidentielle pour un moment que je prépare.",
     "Message privé pour les personnes qui aident au projet de {name}."
    ]
   },
   "es": {
    "title": "Propuesta de matrimonio",
    "intro": "Prepara un momento privado con los detalles que os importan.",
    "name": "Título privado del proyecto",
    "celebrant": "Yo hago la propuesta",
    "organizer": "Ayudo a quien hace la propuesta",
    "scenarios": {
     "home": "Momento privado",
     "dinner": "Cena en un lugar elegido",
     "toast": "Propuesta y encuentro posterior"
    },
    "tasks": {
     "prepare": "Elige un contexto acorde con las preferencias de la pareja. Comprueba el lugar y la alternativa en privado.",
     "invite": "Confirma los colaboradores autorizados.",
     "replies": "Revisa en privado los acuerdos con quienes colaboran.",
     "final": "Acuerda cuándo detener o aplazar el plan.",
     "party": "Abre el programa y revisa los contactos útiles.",
     "close": "Registra los pagos finales y prepara los agradecimientos."
    },
    "invite": [
     "Te pido ayuda confidencial para un momento que estoy preparando.",
     "Mensaje privado para quienes colaboran en el plan de {name}."
    ]
   },
   "de": {
    "title": "Heiratsantrag",
    "intro": "Plane einen privaten Moment mit den Details, die euch wichtig sind.",
    "name": "Privater Projekttitel",
    "celebrant": "Ich mache den Antrag",
    "organizer": "Ich helfe beim Antrag",
    "scenarios": {
     "home": "Privater Moment",
     "dinner": "Essen an einem gewählten Ort",
     "toast": "Antrag mit anschließendem Treffen"
    },
    "tasks": {
     "prepare": "Wähle einen Rahmen, der zu den Wünschen des Paares passt. Prüfe Ort und Alternative vertraulich.",
     "invite": "Bestätige gegebenenfalls berechtigte Helfende.",
     "replies": "Prüfe Absprachen mit Helfenden vertraulich.",
     "final": "Vereinbare, wann der Plan beendet oder verschoben wird.",
     "party": "Öffne den Ablauf und prüfe wichtige Kontakte.",
     "close": "Erfasse die Schlusszahlungen und bereite Danksagungen vor."
    },
    "invite": [
     "Ich bitte dich um vertrauliche Hilfe bei einem geplanten Moment.",
     "Vertrauliche Nachricht für Helfende beim Plan von {name}."
    ]
   }
  }
 },
 "corporate": {
  "scenarios": [
   "day-out",
   "hall",
   "dinner"
  ],
  "copy": {
   "it": {
    "title": "Evento aziendale",
    "intro": "Obiettivi, partecipanti e programma in un unico piano.",
    "name": "Titolo dell’evento",
    "celebrant": "Organizzo per la mia azienda",
    "organizer": "Organizzo per un cliente",
    "scenarios": {
     "day-out": "Incontro del team",
     "hall": "Meeting o formazione",
     "dinner": "Celebrazione aziendale"
    },
    "tasks": {
     "prepare": "Definisci obiettivo, referente e budget da approvare. Conferma sede o collegamento e capienza.",
     "invite": "Chiudi agenda e interventi con i referenti.",
     "replies": "Raccogli le conferme e aggiorna i partecipanti.",
     "final": "Prova audio, materiali e accesso dei partecipanti. Prepara il promemoria con i dettagli confermati.",
     "party": "Apri il programma e controlla i recapiti utili.",
     "close": "Registra i saldi e prepara i ringraziamenti."
    },
    "invite": [
     "Ti invitiamo al nostro evento aziendale.",
     "{name} ti invita al suo evento aziendale."
    ]
   },
   "en": {
    "title": "Corporate event",
    "intro": "Goals, participants and schedule in one plan.",
    "name": "Event title",
    "celebrant": "For my company",
    "organizer": "For a client",
    "scenarios": {
     "day-out": "Team gathering",
     "hall": "Meeting or training",
     "dinner": "Company celebration"
    },
    "tasks": {
     "prepare": "Define the goal, contact person and budget for approval. Confirm the venue or connection and capacity.",
     "invite": "Finalise the agenda and contributions with contacts.",
     "replies": "Collect replies and update the participant list.",
     "final": "Test audio, materials and participant access. Prepare the reminder with confirmed details.",
     "party": "Open the schedule and check useful contacts.",
     "close": "Record final payments and prepare thank-you messages."
    },
    "invite": [
     "You’re invited to our company event.",
     "{name} invites you to their company event."
    ]
   },
   "fr": {
    "title": "Événement d’entreprise",
    "intro": "Objectifs, participants et programme dans un même plan.",
    "name": "Titre de l’événement",
    "celebrant": "Pour mon entreprise",
    "organizer": "Pour un client",
    "scenarios": {
     "day-out": "Rencontre d’équipe",
     "hall": "Réunion ou formation",
     "dinner": "Fête d’entreprise"
    },
    "tasks": {
     "prepare": "Définissez l’objectif, le référent et le budget à approuver. Confirmez le lieu ou la connexion et la capacité.",
     "invite": "Finalisez le programme et les interventions avec les référents.",
     "replies": "Recueillez les réponses et actualisez la liste.",
     "final": "Testez l’audio, les supports et l’accès des participants. Préparez le rappel avec les informations confirmées.",
     "party": "Ouvrez le programme et vérifiez les contacts utiles.",
     "close": "Enregistrez les soldes et préparez les remerciements."
    },
    "invite": [
     "Nous vous invitons à notre événement d’entreprise.",
     "{name} vous invite à son événement d’entreprise."
    ]
   },
   "es": {
    "title": "Evento de empresa",
    "intro": "Objetivos, participantes y programa en un solo plan.",
    "name": "Título del evento",
    "celebrant": "Para mi empresa",
    "organizer": "Para un cliente",
    "scenarios": {
     "day-out": "Encuentro de equipo",
     "hall": "Reunión o formación",
     "dinner": "Celebración de empresa"
    },
    "tasks": {
     "prepare": "Define el objetivo, el referente y el presupuesto por aprobar. Confirma la sede o la conexión y el aforo.",
     "invite": "Cierra la agenda y las intervenciones con los referentes.",
     "replies": "Recoge las respuestas y actualiza la lista.",
     "final": "Prueba el audio, los materiales y el acceso de participantes. Prepara el recordatorio con los datos confirmados.",
     "party": "Abre el programa y revisa los contactos útiles.",
     "close": "Registra los pagos finales y prepara los agradecimientos."
    },
    "invite": [
     "Te invitamos a nuestro evento de empresa.",
     "{name} te invita a su evento de empresa."
    ]
   },
   "de": {
    "title": "Firmenveranstaltung",
    "intro": "Ziele, Teilnehmende und Ablauf in einem Plan.",
    "name": "Veranstaltungstitel",
    "celebrant": "Für mein Unternehmen",
    "organizer": "Für einen Kunden",
    "scenarios": {
     "day-out": "Teamtreffen",
     "hall": "Meeting oder Schulung",
     "dinner": "Betriebsfeier"
    },
    "tasks": {
     "prepare": "Lege Ziel, Kontaktperson und freizugebendes Budget fest. Bestätige Veranstaltungsort oder Verbindung und Kapazität.",
     "invite": "Stimme Agenda und Beiträge mit den Verantwortlichen ab.",
     "replies": "Sammle Zusagen und aktualisiere die Teilnehmendenliste.",
     "final": "Teste Ton, Materialien und Zugang für Teilnehmende. Bereite die Erinnerung mit den bestätigten Angaben vor.",
     "party": "Öffne den Ablauf und prüfe wichtige Kontakte.",
     "close": "Erfasse die Schlusszahlungen und bereite Danksagungen vor."
    },
    "invite": [
     "Wir laden dich zu unserer Firmenveranstaltung ein.",
     "{name} lädt dich zu einer Firmenveranstaltung ein."
    ]
   }
  }
 },
 "bar-mitzvah": {
  "scenarios": [
   "ceremony",
   "lunch",
   "hall"
  ],
  "copy": {
   "it": {
    "title": "Bar/Bat Mitzvah",
    "intro": "Pianifica con la famiglia e la comunità, secondo gli accordi scelti.",
    "name": "Nome della persona festeggiata",
    "celebrant": "Festeggio io",
    "organizer": "Organizzo per un familiare",
    "scenarios": {
     "ceremony": "Celebrazione con la comunità",
     "lunch": "Celebrazione e pranzo",
     "hall": "Celebrazione e festa"
    },
    "tasks": {
     "prepare": "Concorda denominazione, data e programma con la comunità. Registra gli incontri e le indicazioni ricevute.",
     "invite": "Concorda il servizio dei pasti e i requisiti richiesti.",
     "replies": "Raccogli le conferme e aggiorna i partecipanti.",
     "final": "Prepara le indicazioni per ciascun momento. Prepara il promemoria con i dettagli confermati.",
     "party": "Apri il programma e controlla i recapiti utili.",
     "close": "Registra i saldi e prepara i ringraziamenti."
    },
    "invite": [
     "Mi farebbe piacere averti con me per il mio Bar/Bat Mitzvah.",
     "La nostra famiglia ti invita al Bar/Bat Mitzvah di {name}."
    ]
   },
   "en": {
    "title": "Bar/Bat Mitzvah",
    "intro": "Plan with the family and community according to your arrangements.",
    "name": "Name of the person celebrating",
    "celebrant": "My own celebration",
    "organizer": "For a family member",
    "scenarios": {
     "ceremony": "Community celebration",
     "lunch": "Celebration and meal",
     "hall": "Celebration and party"
    },
    "tasks": {
     "prepare": "Agree on the name, date and programme with the community. Record meetings and the guidance received.",
     "invite": "Agree on meal service and requested requirements.",
     "replies": "Collect replies and update the participant list.",
     "final": "Prepare details for each part of the celebration. Prepare the reminder with confirmed details.",
     "party": "Open the schedule and check useful contacts.",
     "close": "Record final payments and prepare thank-you messages."
    },
    "invite": [
     "I’d love you to join me for my Bar/Bat Mitzvah.",
     "Our family invites you to {name}’s Bar/Bat Mitzvah."
    ]
   },
   "fr": {
    "title": "Bar/Bat Mitzvah",
    "intro": "Organisez avec la famille et la communauté selon les accords retenus.",
    "name": "Prénom de la personne fêtée",
    "celebrant": "C’est ma fête",
    "organizer": "Pour un membre de la famille",
    "scenarios": {
     "ceremony": "Célébration avec la communauté",
     "lunch": "Célébration et repas",
     "hall": "Célébration et fête"
    },
    "tasks": {
     "prepare": "Convenez du nom, de la date et du programme avec la communauté. Notez les rencontres et les indications reçues.",
     "invite": "Convenez du service des repas et des exigences demandées.",
     "replies": "Recueillez les réponses et actualisez la liste.",
     "final": "Préparez les informations pour chaque moment. Préparez le rappel avec les informations confirmées.",
     "party": "Ouvrez le programme et vérifiez les contacts utiles.",
     "close": "Enregistrez les soldes et préparez les remerciements."
    },
    "invite": [
     "J’aimerais vous avoir à mes côtés pour ma Bar/Bat Mitzvah.",
     "Notre famille vous invite à la Bar/Bat Mitzvah de {name}."
    ]
   },
   "es": {
    "title": "Bar/Bat Mitzvá",
    "intro": "Planifica con la familia y la comunidad según lo acordado.",
    "name": "Nombre de la persona homenajeada",
    "celebrant": "Es mi celebración",
    "organizer": "Para un familiar",
    "scenarios": {
     "ceremony": "Celebración con la comunidad",
     "lunch": "Celebración y comida",
     "hall": "Celebración y fiesta"
    },
    "tasks": {
     "prepare": "Acuerda el nombre, la fecha y el programa con la comunidad. Registra los encuentros y las indicaciones recibidas.",
     "invite": "Acuerda el servicio de comidas y los requisitos solicitados.",
     "replies": "Recoge las respuestas y actualiza la lista.",
     "final": "Prepara las indicaciones para cada momento. Prepara el recordatorio con los datos confirmados.",
     "party": "Abre el programa y revisa los contactos útiles.",
     "close": "Registra los pagos finales y prepara los agradecimientos."
    },
    "invite": [
     "Me encantaría que me acompañaras en mi Bar/Bat Mitzvá.",
     "Nuestra familia te invita al Bar/Bat Mitzvá de {name}."
    ]
   },
   "de": {
    "title": "Bar/Bat Mizwa",
    "intro": "Plane mit Familie und Gemeinde nach euren Vereinbarungen.",
    "name": "Name der gefeierten Person",
    "celebrant": "Ich feiere selbst",
    "organizer": "Für ein Familienmitglied",
    "scenarios": {
     "ceremony": "Feier mit der Gemeinde",
     "lunch": "Feier mit Essen",
     "hall": "Feier mit anschließendem Fest"
    },
    "tasks": {
     "prepare": "Vereinbare Bezeichnung, Datum und Ablauf mit der Gemeinde. Erfasse Treffen und erhaltene Hinweise.",
     "invite": "Vereinbare Essensservice und gewünschte Anforderungen.",
     "replies": "Sammle Zusagen und aktualisiere die Teilnehmendenliste.",
     "final": "Bereite Hinweise für jeden Teil der Feier vor. Bereite die Erinnerung mit den bestätigten Angaben vor.",
     "party": "Öffne den Ablauf und prüfe wichtige Kontakte.",
     "close": "Erfasse die Schlusszahlungen und bereite Danksagungen vor."
    },
    "invite": [
     "Ich würde mich freuen, wenn du bei meiner Bar/Bat Mizwa dabei bist.",
     "Unsere Familie lädt dich zur Bar/Bat Mizwa von {name} ein."
    ]
   }
  }
 },
 "quinceanera": {
  "scenarios": [
   "family",
   "ceremony",
   "hall"
  ],
  "copy": {
   "it": {
    "title": "Quinceañera",
    "intro": "Una festa dei quindici anni costruita sulle scelte della famiglia.",
    "name": "Nome di chi festeggia",
    "celebrant": "Festeggio i miei quindici anni",
    "organizer": "Organizzo per un’altra persona",
    "scenarios": {
     "family": "Festa in famiglia",
     "ceremony": "Celebrazione e ricevimento",
     "hall": "Festa con ballo"
    },
    "tasks": {
     "prepare": "Scegli quali tradizioni includere nella festa. Concorda l’eventuale celebrazione con la comunità.",
     "invite": "Conferma luogo, menù e musica desiderata.",
     "replies": "Raccogli le conferme e aggiorna i partecipanti.",
     "final": "Prova solo i momenti che avete scelto. Prepara il promemoria con i dettagli confermati.",
     "party": "Apri il programma e controlla i recapiti utili.",
     "close": "Registra i saldi e prepara i ringraziamenti."
    },
    "invite": [
     "Festeggio i miei quindici anni e mi piacerebbe averti con me.",
     "Ti invitiamo a festeggiare la Quinceañera di {name}."
    ]
   },
   "en": {
    "title": "Quinceañera",
    "intro": "A fifteenth birthday celebration shaped by the family’s choices.",
    "name": "Name of the person celebrating",
    "celebrant": "I am turning fifteen",
    "organizer": "For someone else",
    "scenarios": {
     "family": "Family celebration",
     "ceremony": "Ceremony and reception",
     "hall": "Dance celebration"
    },
    "tasks": {
     "prepare": "Choose which traditions to include in the celebration. Agree on any ceremony with the community.",
     "invite": "Confirm the venue, menu and chosen music.",
     "replies": "Collect replies and update the participant list.",
     "final": "Rehearse only the moments you have chosen. Prepare the reminder with confirmed details.",
     "party": "Open the schedule and check useful contacts.",
     "close": "Record final payments and prepare thank-you messages."
    },
    "invite": [
     "I’m celebrating my fifteenth birthday and would love you to join me.",
     "You’re invited to celebrate {name}’s Quinceañera."
    ]
   },
   "fr": {
    "title": "Quinceañera",
    "intro": "Une fête des quinze ans selon les choix de la famille.",
    "name": "Prénom de la personne fêtée",
    "celebrant": "Je fête mes quinze ans",
    "organizer": "Pour une autre personne",
    "scenarios": {
     "family": "Fête en famille",
     "ceremony": "Cérémonie et réception",
     "hall": "Fête dansante"
    },
    "tasks": {
     "prepare": "Choisissez les traditions à inclure dans la fête. Convenez de l’éventuelle cérémonie avec la communauté.",
     "invite": "Confirmez le lieu, le menu et la musique choisie.",
     "replies": "Recueillez les réponses et actualisez la liste.",
     "final": "Répétez uniquement les moments que vous avez choisis. Préparez le rappel avec les informations confirmées.",
     "party": "Ouvrez le programme et vérifiez les contacts utiles.",
     "close": "Enregistrez les soldes et préparez les remerciements."
    },
    "invite": [
     "Je fête mes quinze ans et j’aimerais vous avoir à mes côtés.",
     "Nous vous invitons à fêter la Quinceañera de {name}."
    ]
   },
   "es": {
    "title": "Quinceañera",
    "intro": "Una fiesta de quince años según las decisiones de la familia.",
    "name": "Nombre de quien celebra",
    "celebrant": "Celebro mis quince años",
    "organizer": "Para otra persona",
    "scenarios": {
     "family": "Fiesta familiar",
     "ceremony": "Ceremonia y recepción",
     "hall": "Fiesta con baile"
    },
    "tasks": {
     "prepare": "Elige qué tradiciones incluir en la fiesta. Acuerda la celebración opcional con la comunidad.",
     "invite": "Confirma el lugar, el menú y la música elegida.",
     "replies": "Recoge las respuestas y actualiza la lista.",
     "final": "Ensaya solo los momentos que habéis elegido. Prepara el recordatorio con los datos confirmados.",
     "party": "Abre el programa y revisa los contactos útiles.",
     "close": "Registra los pagos finales y prepara los agradecimientos."
    },
    "invite": [
     "Celebro mis quince años y me encantaría que me acompañaras.",
     "Te invitamos a celebrar los quince años de {name}."
    ]
   },
   "de": {
    "title": "Quinceañera",
    "intro": "Eine Feier zum fünfzehnten Geburtstag nach den Wünschen der Familie.",
    "name": "Name der gefeierten Person",
    "celebrant": "Ich feiere meinen fünfzehnten Geburtstag",
    "organizer": "Für eine andere Person",
    "scenarios": {
     "family": "Familienfeier",
     "ceremony": "Zeremonie und Empfang",
     "hall": "Feier mit Tanz"
    },
    "tasks": {
     "prepare": "Wähle, welche Traditionen Teil der Feier sein sollen. Vereinbare gegebenenfalls die Zeremonie mit der Gemeinde.",
     "invite": "Bestätige Ort, Menü und gewünschte Musik.",
     "replies": "Sammle Zusagen und aktualisiere die Teilnehmendenliste.",
     "final": "Probt nur die von euch gewählten Programmpunkte. Bereite die Erinnerung mit den bestätigten Angaben vor.",
     "party": "Öffne den Ablauf und prüfe wichtige Kontakte.",
     "close": "Erfasse die Schlusszahlungen und bereite Danksagungen vor."
    },
    "invite": [
     "Ich feiere meinen fünfzehnten Geburtstag und freue mich, wenn du dabei bist.",
     "Wir laden dich zur Quinceañera von {name} ein."
    ]
   }
  }
 },
 "charity-gala": {
  "scenarios": [
   "aperitif",
   "dinner",
   "hall"
  ],
  "copy": {
   "it": {
    "title": "Evento culturale, benefico o gala",
    "intro": "Definisci la finalità e separa organizzazione, costi e raccolta.",
    "name": "Titolo dell’iniziativa",
    "celebrant": "Organizzo per la mia associazione",
    "organizer": "Organizzo per un altro ente",
    "scenarios": {
     "aperitif": "Incontro culturale",
     "dinner": "Cena benefica",
     "hall": "Serata di gala"
    },
    "tasks": {
     "prepare": "Conferma finalità e referente dell’iniziativa. Concorda sede, capienza e programma.",
     "invite": "Verifica i testi pubblici con i referenti coinvolti.",
     "replies": "Raccogli le conferme e aggiorna i partecipanti.",
     "final": "Conferma ruoli, tavoli e gestione della raccolta prevista. Prepara il promemoria con i dettagli confermati.",
     "party": "Apri il programma e controlla i recapiti utili.",
     "close": "Registra i saldi e prepara i ringraziamenti."
    },
    "invite": [
     "Ti invitiamo alla nostra iniziativa.",
     "{name} ti invita alla sua iniziativa."
    ]
   },
   "en": {
    "title": "Cultural, charity or gala event",
    "intro": "Define the purpose and keep planning, costs and fundraising separate.",
    "name": "Initiative title",
    "celebrant": "For my organization",
    "organizer": "For another organization",
    "scenarios": {
     "aperitif": "Cultural gathering",
     "dinner": "Charity dinner",
     "hall": "Gala evening"
    },
    "tasks": {
     "prepare": "Confirm the initiative’s purpose and contact person. Agree on the venue, capacity and programme.",
     "invite": "Check public wording with the relevant contacts.",
     "replies": "Collect replies and update the participant list.",
     "final": "Confirm roles, seating and any planned fundraising arrangements. Prepare the reminder with confirmed details.",
     "party": "Open the schedule and check useful contacts.",
     "close": "Record final payments and prepare thank-you messages."
    },
    "invite": [
     "You’re invited to our event.",
     "{name} invites you to their event."
    ]
   },
   "fr": {
    "title": "Événement culturel, caritatif ou gala",
    "intro": "Définissez la finalité et distinguez organisation, frais et collecte.",
    "name": "Titre de l’initiative",
    "celebrant": "Pour mon association",
    "organizer": "Pour un autre organisme",
    "scenarios": {
     "aperitif": "Rencontre culturelle",
     "dinner": "Dîner caritatif",
     "hall": "Soirée de gala"
    },
    "tasks": {
     "prepare": "Confirmez la finalité et le référent de l’initiative. Convenez du lieu, de la capacité et du programme.",
     "invite": "Vérifiez les textes publics avec les référents concernés.",
     "replies": "Recueillez les réponses et actualisez la liste.",
     "final": "Confirmez les rôles, les tables et l’organisation de la collecte prévue. Préparez le rappel avec les informations confirmées.",
     "party": "Ouvrez le programme et vérifiez les contacts utiles.",
     "close": "Enregistrez les soldes et préparez les remerciements."
    },
    "invite": [
     "Nous vous invitons à notre événement.",
     "{name} vous invite à son événement."
    ]
   },
   "es": {
    "title": "Evento cultural, benéfico o gala",
    "intro": "Define la finalidad y separa organización, gastos y recaudación.",
    "name": "Título de la iniciativa",
    "celebrant": "Para mi asociación",
    "organizer": "Para otra entidad",
    "scenarios": {
     "aperitif": "Encuentro cultural",
     "dinner": "Cena benéfica",
     "hall": "Noche de gala"
    },
    "tasks": {
     "prepare": "Confirma la finalidad y el referente de la iniciativa. Acuerda la sede, el aforo y el programa.",
     "invite": "Revisa los textos públicos con los referentes implicados.",
     "replies": "Recoge las respuestas y actualiza la lista.",
     "final": "Confirma los roles, las mesas y la gestión de la recaudación prevista. Prepara el recordatorio con los datos confirmados.",
     "party": "Abre el programa y revisa los contactos útiles.",
     "close": "Registra los pagos finales y prepara los agradecimientos."
    },
    "invite": [
     "Te invitamos a nuestro evento.",
     "{name} te invita a su evento."
    ]
   },
   "de": {
    "title": "Kultur-, Benefizveranstaltung oder Gala",
    "intro": "Lege den Zweck fest und trenne Planung, Kosten und Spendensammlung.",
    "name": "Titel der Initiative",
    "celebrant": "Für meinen Verein",
    "organizer": "Für eine andere Organisation",
    "scenarios": {
     "aperitif": "Kulturveranstaltung",
     "dinner": "Benefizessen",
     "hall": "Galaabend"
    },
    "tasks": {
     "prepare": "Bestätige Zweck und Kontaktperson der Initiative. Vereinbare Ort, Kapazität und Programm.",
     "invite": "Prüfe öffentliche Texte mit den zuständigen Kontaktpersonen.",
     "replies": "Sammle Zusagen und aktualisiere die Teilnehmendenliste.",
     "final": "Bestätige Rollen, Tische und eine gegebenenfalls geplante Spendensammlung. Bereite die Erinnerung mit den bestätigten Angaben vor.",
     "party": "Öffne den Ablauf und prüfe wichtige Kontakte.",
     "close": "Erfasse die Schlusszahlungen und bereite Danksagungen vor."
    },
    "invite": [
     "Wir laden dich zu unserer Veranstaltung ein.",
     "{name} lädt dich zu einer Veranstaltung ein."
    ]
   }
  }
 }
} as unknown as Record<Exclude<NewEventType, typeof organizedEventTypes[number]>, NewEventDefinition>;
export const newEventDefinitions: Record<NewEventType, NewEventDefinition> = { ...comingSoonDefinitions, ...organizedEventDefinitions };

const scenarioQuestion: Record<CelebrationLocale, string> = {
  it: 'Che formula preferite?', en: 'Which format do you prefer?', fr: 'Quelle formule préférez-vous ?', es: '¿Qué formato preferís?', de: 'Welches Format bevorzugt ihr?',
};
export function newEventScenarioQuestion(locale: string): string {
  return scenarioQuestion[(Object.hasOwn(scenarioQuestion, locale) ? locale : 'it') as CelebrationLocale];
}
export function getNewEventCopy(locale: string, type: NewEventType): NewEventCopy {
  const copy = newEventDefinitions[type].copy;
  return copy[(Object.hasOwn(copy, locale) ? locale : 'it') as CelebrationLocale];
}
