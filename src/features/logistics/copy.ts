import type { DeadlineFlag, DeadlineKey, Rite, Status, Template } from './deadlines';
import type { ShuttleLeg, ShuttleVehicle } from './shuttles';

export type LogisticsLocale = 'it' | 'en' | 'fr' | 'es' | 'de';

export type ShuttleCopy = {
  eyebrow: string; title: string; intro: string; back: string;
  loading: string; saving: string; saved: string; saveError: string; loginNeeded: string; retry: string;
  summary: { runs: string; seats: string; guests: string; cost: string; inBudget: string; openBudget: string; missingReturn: string; missingOutbound: string; overbooked: string; allGood: string };
  start: { title: string; intro: string; suggest: string; meeting: string; blank: string };
  legs: Record<ShuttleLeg, string>;
  defaultLabels: Record<ShuttleLeg, string>;
  vehicles: Record<ShuttleVehicle, string>;
  run: {
    label: string; leg: string; vehicle: string; seats: string; company: string; contact: string; cost: string;
    stops: string; place: string; time: string; note: string; addStop: string; remove: string; removeRun: string;
    toBudget: string; inBudget: string; toBudgetError: string; riders: string; over: string; free: string;
    copyDriver: string; copyGuests: string; copied: string; copyFailed: string; noTime: string; noStop: string; seatsLine: string;
    bringBack: string; broughtBack: string;
  };
  addRun: string;
  guests: { title: string; intro: string; search: string; onlyAttending: string; none: string; noRuns: string; notOnRun: string; noStop: string; missingReturn: string; missingOutbound: string; error: string; open: string };
  ncc: string;
};

export type DeadlineCopy = {
  eyebrow: string; title: string; intro: string; back: string;
  loading: string; saving: string; saved: string; saveError: string; loginNeeded: string;
  noDate: string; setDate: string; weddingOn: string; daysToGo: string;
  rite: { title: string; intro: string; choose: string; fromCard: string } & Record<Rite, string>;
  options: { title: string } & Record<DeadlineFlag, string>;
  counts: Record<'overdue' | 'soon' | 'later' | 'done', string> & { payments: string };
  filters: { open: string; all: string; done: string };
  status: Record<Status, string>;
  due: string; notBefore: string; inDays: string; today: string; lateBy: string;
  groups: Record<Template['group'] | 'payment' | 'task' | 'custom', string>;
  items: Record<DeadlineKey, string>;
  openTimeline: string; openPayments: string; openShuttles: string;
  addCustom: string; customLabel: string; customDue: string; remove: string; markDone: string;
  calendar: string; calendarName: string; empty: string;
  check: string; sources: string;
};

const itShuttles: ShuttleCopy = {
  eyebrow: 'Bus e navette', title: 'Bus e navette per gli invitati', intro: 'Organizzate le corse di andata, tra chiesa e ricevimento e di ritorno: fermate, orari, posti e chi sale dove. Tutto si salva nel vostro matrimonio.', back: 'Torna alla dashboard',
  loading: 'Carico le navette…', saving: 'Salvataggio…', saved: 'Salvato', saveError: 'Non riesco a salvare. Riprova tra poco.', loginNeeded: 'Accedi e scegli il tuo matrimonio per organizzare le navette.', retry: 'Riprova',
  summary: { runs: 'Corse', seats: 'Posti', guests: 'Invitati con un posto', cost: 'Costo delle corse', inBudget: 'Già nel budget', openBudget: 'Apri il budget', missingReturn: '{n} invitati hanno l’andata ma non il ritorno.', missingOutbound: '{n} invitati hanno il ritorno ma non l’andata.', overbooked: '{n} corse hanno più persone che posti.', allGood: 'Andata e ritorno coperti per tutti.' },
  start: { title: 'Da dove partiamo?', intro: 'Vi proponiamo tre corse già pronte, usando la chiesa o la sala e la location che avete scelto. Poi cambiate tutto quello che serve.', suggest: 'Crea andata, spostamento e ritorno', meeting: 'Punto di ritrovo', blank: 'Inizia da una corsa vuota' },
  legs: { outbound: 'Andata', between: 'Dalla cerimonia al ricevimento', return: 'Ritorno' },
  defaultLabels: { outbound: 'Navetta di andata', between: 'Navetta dalla cerimonia al ricevimento', return: 'Navetta di ritorno' },
  vehicles: { bus: 'Pullman', minibus: 'Minibus', van: 'Pulmino 8-9 posti', car: 'Auto con autista' },
  run: {
    label: 'Nome della corsa', leg: 'Tratta', vehicle: 'Mezzo', seats: 'Posti', company: 'Ditta', contact: 'Telefono autista o ditta', cost: 'Costo',
    stops: 'Fermate e orari', place: 'Fermata', time: 'Ora', note: 'Nota', addStop: 'Aggiungi una fermata', remove: 'Togli', removeRun: 'Elimina la corsa',
    toBudget: 'Metti nel budget', inBudget: 'Nel budget', toBudgetError: 'Non riesco ad aggiungerla al budget.', riders: '{n} su {seats} posti', over: '{n} persone in più dei posti', free: '{n} posti liberi',
    copyDriver: 'Copia l’elenco per l’autista', copyGuests: 'Copia il messaggio per gli invitati', copied: 'Copiato: incollalo su WhatsApp o in un’email.', copyFailed: 'Non riesco a copiare: seleziona il testo a mano.', noTime: '--:--', noStop: 'Fermata da decidere', seatsLine: 'Passeggeri: {n} su {seats} posti',
    bringBack: 'Aggiungi al ritorno chi è venuto in navetta', broughtBack: '{n} invitati aggiunti al ritorno.',
  },
  addRun: 'Aggiungi una corsa',
  guests: { title: 'Chi sale dove', intro: 'Per ogni invitato scegliete la fermata in ogni corsa. Chi non usa la navetta resta su «—».', search: 'Cerca un invitato', onlyAttending: 'Solo chi ha confermato', none: 'Nessun invitato trovato. Aggiungeteli nella lista invitati.', noRuns: 'Create prima una corsa.', notOnRun: '—', noStop: 'Fermata da decidere', missingReturn: 'Manca il ritorno', missingOutbound: 'Manca l’andata', error: 'Non riesco a leggere la lista invitati.', open: 'Apri la lista invitati' },
  ncc: 'Pullman e minibus con autista si noleggiano solo da ditte con licenza di noleggio con conducente (NCC): chiedete il preventivo scritto e quante ore sono comprese, perché l’autista ha limiti di guida e di riposo. L’app non prenota né paga nulla.',
};

const enShuttles: ShuttleCopy = {
  eyebrow: 'Buses and shuttles', title: 'Guest buses and shuttles', intro: 'Plan the runs there, between ceremony and reception, and back: stops, times, seats and who gets on where. Everything is saved in your wedding.', back: 'Back to dashboard',
  loading: 'Loading shuttles…', saving: 'Saving…', saved: 'Saved', saveError: 'Could not save. Please try again shortly.', loginNeeded: 'Sign in and pick your wedding to plan the shuttles.', retry: 'Try again',
  summary: { runs: 'Runs', seats: 'Seats', guests: 'Guests with a seat', cost: 'Cost of the runs', inBudget: 'Already in the budget', openBudget: 'Open the budget', missingReturn: '{n} guests have a ride there but not back.', missingOutbound: '{n} guests have a ride back but not there.', overbooked: '{n} runs have more people than seats.', allGood: 'Everyone has a ride there and back.' },
  start: { title: 'Where do we start?', intro: 'We suggest three ready runs using the ceremony place and the reception you chose. Then change whatever you need.', suggest: 'Create there, transfer and back', meeting: 'Meeting point', blank: 'Start from an empty run' },
  legs: { outbound: 'There', between: 'Ceremony to reception', return: 'Back' },
  defaultLabels: { outbound: 'Shuttle there', between: 'Shuttle from ceremony to reception', return: 'Shuttle back' },
  vehicles: { bus: 'Coach', minibus: 'Minibus', van: 'Van (8-9 seats)', car: 'Car with driver' },
  run: {
    label: 'Run name', leg: 'Leg', vehicle: 'Vehicle', seats: 'Seats', company: 'Company', contact: 'Driver or company phone', cost: 'Cost',
    stops: 'Stops and times', place: 'Stop', time: 'Time', note: 'Note', addStop: 'Add a stop', remove: 'Remove', removeRun: 'Delete run',
    toBudget: 'Add to budget', inBudget: 'In the budget', toBudgetError: 'Could not add it to the budget.', riders: '{n} of {seats} seats', over: '{n} people over capacity', free: '{n} seats free',
    copyDriver: 'Copy the list for the driver', copyGuests: 'Copy the message for guests', copied: 'Copied: paste it in WhatsApp or an email.', copyFailed: 'Could not copy: select the text by hand.', noTime: '--:--', noStop: 'Stop to be decided', seatsLine: 'Passengers: {n} of {seats} seats',
    bringBack: 'Add everyone who came by shuttle to the return', broughtBack: '{n} guests added to the return.',
  },
  addRun: 'Add a run',
  guests: { title: 'Who gets on where', intro: 'For each guest pick the stop on each run. Guests not using the shuttle stay on “—”.', search: 'Search a guest', onlyAttending: 'Only confirmed guests', none: 'No guests found. Add them in the guest list.', noRuns: 'Create a run first.', notOnRun: '—', noStop: 'Stop to be decided', missingReturn: 'No ride back', missingOutbound: 'No ride there', error: 'Could not read the guest list.', open: 'Open the guest list' },
  ncc: 'In Italy coaches and minibuses with a driver are hired only from licensed companies (NCC): ask for a written quote and how many hours are included, because drivers have driving and rest limits. The app never books or pays anything.',
};

const frShuttles: ShuttleCopy = {
  ...enShuttles,
  eyebrow: 'Bus et navettes', title: 'Bus et navettes pour les invités', intro: 'Organisez l’aller, le trajet entre cérémonie et réception et le retour : arrêts, horaires, places et qui monte où. Tout est enregistré dans votre mariage.', back: 'Retour au tableau de bord',
  loading: 'Chargement des navettes…', saving: 'Enregistrement…', saved: 'Enregistré', saveError: 'Impossible d’enregistrer. Réessayez bientôt.', loginNeeded: 'Connectez-vous et choisissez votre mariage pour organiser les navettes.', retry: 'Réessayer',
  summary: { runs: 'Trajets', seats: 'Places', guests: 'Invités avec une place', cost: 'Coût des trajets', inBudget: 'Déjà dans le budget', openBudget: 'Ouvrir le budget', missingReturn: '{n} invités ont l’aller mais pas le retour.', missingOutbound: '{n} invités ont le retour mais pas l’aller.', overbooked: '{n} trajets ont plus de personnes que de places.', allGood: 'Aller et retour prévus pour tous.' },
  start: { title: 'Par où commencer ?', intro: 'Nous proposons trois trajets prêts avec le lieu de cérémonie et la réception choisis. Modifiez ensuite ce qu’il faut.', suggest: 'Créer aller, transfert et retour', meeting: 'Point de rendez-vous', blank: 'Commencer par un trajet vide' },
  legs: { outbound: 'Aller', between: 'Cérémonie → réception', return: 'Retour' },
  defaultLabels: { outbound: 'Navette aller', between: 'Navette cérémonie → réception', return: 'Navette retour' },
  vehicles: { bus: 'Autocar', minibus: 'Minibus', van: 'Van (8-9 places)', car: 'Voiture avec chauffeur' },
  run: { ...enShuttles.run, label: 'Nom du trajet', leg: 'Trajet', vehicle: 'Véhicule', seats: 'Places', company: 'Société', contact: 'Téléphone du chauffeur ou de la société', cost: 'Coût', stops: 'Arrêts et horaires', place: 'Arrêt', time: 'Heure', note: 'Note', addStop: 'Ajouter un arrêt', remove: 'Retirer', removeRun: 'Supprimer le trajet', toBudget: 'Ajouter au budget', inBudget: 'Dans le budget', toBudgetError: 'Impossible de l’ajouter au budget.', riders: '{n} sur {seats} places', over: '{n} personnes de trop', free: '{n} places libres', copyDriver: 'Copier la liste pour le chauffeur', copyGuests: 'Copier le message pour les invités', copied: 'Copié : collez-le dans WhatsApp ou un e-mail.', copyFailed: 'Copie impossible : sélectionnez le texte à la main.', noStop: 'Arrêt à décider', seatsLine: 'Passagers : {n} sur {seats} places', bringBack: 'Ajouter au retour ceux venus en navette', broughtBack: '{n} invités ajoutés au retour.' },
  addRun: 'Ajouter un trajet',
  guests: { title: 'Qui monte où', intro: 'Pour chaque invité, choisissez l’arrêt de chaque trajet. Ceux qui ne prennent pas la navette restent sur « — ».', search: 'Chercher un invité', onlyAttending: 'Seulement les confirmés', none: 'Aucun invité trouvé. Ajoutez-les dans la liste des invités.', noRuns: 'Créez d’abord un trajet.', notOnRun: '—', noStop: 'Arrêt à décider', missingReturn: 'Pas de retour', missingOutbound: 'Pas d’aller', error: 'Impossible de lire la liste des invités.', open: 'Ouvrir la liste des invités' },
  ncc: 'En Italie, autocars et minibus avec chauffeur se louent uniquement auprès de sociétés autorisées (NCC) : demandez un devis écrit et le nombre d’heures compris. L’application ne réserve et ne paie rien.',
};

const esShuttles: ShuttleCopy = {
  ...enShuttles,
  eyebrow: 'Autobuses y lanzaderas', title: 'Autobuses y lanzaderas para los invitados', intro: 'Organizad la ida, el traslado entre ceremonia y banquete y la vuelta: paradas, horarios, plazas y quién sube dónde. Todo se guarda en vuestra boda.', back: 'Volver al panel',
  loading: 'Cargando lanzaderas…', saving: 'Guardando…', saved: 'Guardado', saveError: 'No se pudo guardar. Inténtalo en un momento.', loginNeeded: 'Inicia sesión y elige tu boda para organizar las lanzaderas.', retry: 'Reintentar',
  summary: { runs: 'Trayectos', seats: 'Plazas', guests: 'Invitados con plaza', cost: 'Coste de los trayectos', inBudget: 'Ya en el presupuesto', openBudget: 'Abrir el presupuesto', missingReturn: '{n} invitados tienen ida pero no vuelta.', missingOutbound: '{n} invitados tienen vuelta pero no ida.', overbooked: '{n} trayectos tienen más personas que plazas.', allGood: 'Ida y vuelta cubiertas para todos.' },
  start: { title: '¿Por dónde empezamos?', intro: 'Os proponemos tres trayectos listos con el lugar de la ceremonia y el banquete elegidos. Luego cambiad lo que haga falta.', suggest: 'Crear ida, traslado y vuelta', meeting: 'Punto de encuentro', blank: 'Empezar con un trayecto vacío' },
  legs: { outbound: 'Ida', between: 'Ceremonia → banquete', return: 'Vuelta' },
  defaultLabels: { outbound: 'Lanzadera de ida', between: 'Lanzadera ceremonia → banquete', return: 'Lanzadera de vuelta' },
  vehicles: { bus: 'Autocar', minibus: 'Microbús', van: 'Furgoneta (8-9 plazas)', car: 'Coche con conductor' },
  run: { ...enShuttles.run, label: 'Nombre del trayecto', leg: 'Tramo', vehicle: 'Vehículo', seats: 'Plazas', company: 'Empresa', contact: 'Teléfono del conductor o la empresa', cost: 'Coste', stops: 'Paradas y horarios', place: 'Parada', time: 'Hora', note: 'Nota', addStop: 'Añadir una parada', remove: 'Quitar', removeRun: 'Eliminar el trayecto', toBudget: 'Añadir al presupuesto', inBudget: 'En el presupuesto', toBudgetError: 'No se pudo añadir al presupuesto.', riders: '{n} de {seats} plazas', over: '{n} personas de más', free: '{n} plazas libres', copyDriver: 'Copiar la lista para el conductor', copyGuests: 'Copiar el mensaje para los invitados', copied: 'Copiado: pégalo en WhatsApp o en un correo.', copyFailed: 'No se pudo copiar: selecciona el texto a mano.', noStop: 'Parada por decidir', seatsLine: 'Pasajeros: {n} de {seats} plazas', bringBack: 'Añadir a la vuelta a quien vino en lanzadera', broughtBack: '{n} invitados añadidos a la vuelta.' },
  addRun: 'Añadir un trayecto',
  guests: { title: 'Quién sube dónde', intro: 'Para cada invitado elegid la parada en cada trayecto. Quien no usa la lanzadera se queda en «—».', search: 'Buscar un invitado', onlyAttending: 'Solo confirmados', none: 'No hay invitados. Añadidlos en la lista de invitados.', noRuns: 'Cread primero un trayecto.', notOnRun: '—', noStop: 'Parada por decidir', missingReturn: 'Sin vuelta', missingOutbound: 'Sin ida', error: 'No se pudo leer la lista de invitados.', open: 'Abrir la lista de invitados' },
  ncc: 'En Italia los autocares y microbuses con conductor solo se alquilan a empresas con licencia (NCC): pedid presupuesto por escrito y cuántas horas incluye. La app no reserva ni paga nada.',
};

const deShuttles: ShuttleCopy = {
  ...enShuttles,
  eyebrow: 'Busse und Shuttles', title: 'Busse und Shuttles für die Gäste', intro: 'Plant Hinfahrt, Transfer zwischen Trauung und Feier und Rückfahrt: Haltestellen, Zeiten, Plätze und wer wo einsteigt. Alles wird in eurer Hochzeit gespeichert.', back: 'Zurück zum Dashboard',
  loading: 'Shuttles werden geladen…', saving: 'Wird gespeichert…', saved: 'Gespeichert', saveError: 'Speichern fehlgeschlagen. Bitte gleich erneut versuchen.', loginNeeded: 'Melde dich an und wähle deine Hochzeit, um die Shuttles zu planen.', retry: 'Erneut versuchen',
  summary: { runs: 'Fahrten', seats: 'Plätze', guests: 'Gäste mit Platz', cost: 'Kosten der Fahrten', inBudget: 'Schon im Budget', openBudget: 'Budget öffnen', missingReturn: '{n} Gäste haben eine Hinfahrt, aber keine Rückfahrt.', missingOutbound: '{n} Gäste haben eine Rückfahrt, aber keine Hinfahrt.', overbooked: '{n} Fahrten haben mehr Personen als Plätze.', allGood: 'Hin- und Rückfahrt für alle geplant.' },
  start: { title: 'Wo fangen wir an?', intro: 'Wir schlagen drei fertige Fahrten mit dem gewählten Trauungsort und der Feier-Location vor. Danach ändert ihr, was nötig ist.', suggest: 'Hinfahrt, Transfer und Rückfahrt anlegen', meeting: 'Treffpunkt', blank: 'Mit einer leeren Fahrt beginnen' },
  legs: { outbound: 'Hinfahrt', between: 'Trauung → Feier', return: 'Rückfahrt' },
  defaultLabels: { outbound: 'Shuttle Hinfahrt', between: 'Shuttle Trauung → Feier', return: 'Shuttle Rückfahrt' },
  vehicles: { bus: 'Reisebus', minibus: 'Kleinbus', van: 'Van (8-9 Plätze)', car: 'Auto mit Fahrer' },
  run: { ...enShuttles.run, label: 'Name der Fahrt', leg: 'Strecke', vehicle: 'Fahrzeug', seats: 'Plätze', company: 'Firma', contact: 'Telefon Fahrer oder Firma', cost: 'Kosten', stops: 'Haltestellen und Zeiten', place: 'Haltestelle', time: 'Uhrzeit', note: 'Notiz', addStop: 'Haltestelle hinzufügen', remove: 'Entfernen', removeRun: 'Fahrt löschen', toBudget: 'Ins Budget', inBudget: 'Im Budget', toBudgetError: 'Konnte nicht ins Budget übernommen werden.', riders: '{n} von {seats} Plätzen', over: '{n} Personen zu viel', free: '{n} Plätze frei', copyDriver: 'Liste für den Fahrer kopieren', copyGuests: 'Nachricht für die Gäste kopieren', copied: 'Kopiert: in WhatsApp oder eine E-Mail einfügen.', copyFailed: 'Kopieren nicht möglich: Text von Hand markieren.', noStop: 'Haltestelle offen', seatsLine: 'Fahrgäste: {n} von {seats} Plätzen', bringBack: 'Alle mit Shuttle-Hinfahrt zur Rückfahrt hinzufügen', broughtBack: '{n} Gäste zur Rückfahrt hinzugefügt.' },
  addRun: 'Fahrt hinzufügen',
  guests: { title: 'Wer steigt wo ein', intro: 'Wählt für jeden Gast die Haltestelle jeder Fahrt. Wer kein Shuttle nimmt, bleibt auf „—“.', search: 'Gast suchen', onlyAttending: 'Nur bestätigte Gäste', none: 'Keine Gäste gefunden. Fügt sie in der Gästeliste hinzu.', noRuns: 'Legt zuerst eine Fahrt an.', notOnRun: '—', noStop: 'Haltestelle offen', missingReturn: 'Keine Rückfahrt', missingOutbound: 'Keine Hinfahrt', error: 'Gästeliste konnte nicht gelesen werden.', open: 'Gästeliste öffnen' },
  ncc: 'In Italien werden Busse mit Fahrer nur bei lizenzierten Firmen (NCC) gemietet: schriftliches Angebot und enthaltene Stunden erfragen. Die App bucht und bezahlt nichts.',
};

const itDeadlines: DeadlineCopy = {
  eyebrow: 'Scadenziario', title: 'Scadenziario del matrimonio', intro: 'Tutte le scadenze in ordine di data, contate a ritroso dal giorno delle nozze: documenti, permessi, pagamenti ai fornitori, attività della timeline e i vostri promemoria.', back: 'Torna alla dashboard',
  loading: 'Carico le scadenze…', saving: 'Salvataggio…', saved: 'Salvato', saveError: 'Non riesco a salvare. Riprova tra poco.', loginNeeded: 'Accedi e scegli il tuo matrimonio per vedere le scadenze.',
  noDate: 'Inserite la data delle nozze nella dashboard per contare le scadenze.', setDate: 'Inserisci la data', weddingOn: 'Nozze il {date}', daysToGo: 'mancano {n} giorni',
  rite: { title: 'Rito', intro: 'I documenti cambiano tra nozze in chiesa (con effetti civili) e nozze in Comune.', choose: 'Scegliete il rito per vedere i documenti.', fromCard: 'Preso dalle vostre scelte nella dashboard.', civil: 'In Comune', religious: 'In chiesa' },
  options: { title: 'Cosa c’è nel vostro matrimonio', otherDiocese: 'Ci sposiamo in un’altra diocesi o uno di noi ha vissuto più di un anno altrove', fireworks: 'Fuochi d’artificio', drone: 'Foto o video con il drone' },
  counts: { overdue: 'In ritardo', soon: 'Nei prossimi 30 giorni', later: 'Più avanti', done: 'Fatte', payments: 'Da pagare ai fornitori' },
  filters: { open: 'Da fare', all: 'Tutte', done: 'Fatte' },
  status: { overdue: 'In ritardo', soon: 'A breve', later: 'Più avanti', notYet: 'Non ancora', done: 'Fatto' },
  due: 'Entro il {date}', notBefore: 'Non prima del {date}', inDays: 'tra {n} giorni', today: 'oggi', lateBy: 'in ritardo di {n} giorni',
  groups: { paperwork: 'Documenti', practical: 'Permessi e dettagli', shuttles: 'Navette', payment: 'Pagamento', task: 'Dalla timeline', custom: 'Vostro promemoria' },
  items: {
    rParish: 'Andate dal parroco della vostra parrocchia: fissate la data in chiesa e aprite la pratica del matrimonio.',
    rCourse: 'Corso per fidanzati: iscrivetevi e conservate l’attestato (vale anche se fatto anni prima).',
    rCertificates: 'Certificati di battesimo e cresima «a uso matrimonio» dalle parrocchie dove li avete ricevuti: valgono 6 mesi.',
    rCivilCert: 'Certificato contestuale in Comune (nascita, residenza, stato libero) se lo chiede la parrocchia: vale 6 mesi.',
    rFreeState: 'Stato libero ecclesiastico con due testimoni, se uno di voi ha vissuto più di un anno in un’altra diocesi dopo i 16 anni.',
    rExam: 'Colloquio con il parroco (esame dei fidanzati), ognuno per conto suo.',
    rBanns: 'Pubblicazioni in parrocchia: restano esposte 8 giorni, con due domeniche.',
    rCivilBanns: 'Con il modulo del parroco chiedete le pubblicazioni in Comune: restano 8 giorni e valgono 180 giorni. Marca da bollo da 16 €.',
    rNullaOsta: 'Ritirate in Comune il nulla osta (pronto 3 giorni dopo la fine delle pubblicazioni) e portatelo al parroco.',
    rCuria: 'Se vi sposate in un’altra diocesi: fate vistare i documenti in Curia e consegnateli alla parrocchia dove vi sposate.',
    rTranscript: 'Il parroco trascrive il matrimonio in Comune entro 5 giorni: chiedete l’estratto dell’atto per controllare.',
    cBook: 'Prenotate in Comune data e sala, o la location esterna abilitata dal Comune: i sabati finiscono presto.',
    cBanns: 'Chiedete le pubblicazioni all’ufficio di stato civile del Comune di residenza di uno dei due: restano 8 giorni e valgono 180 giorni. Marca da bollo da 16 €.',
    cWitnesses: 'Comunicate al Comune nomi e documenti dei due testimoni.',
    cFee: 'Pagate la tariffa della sala o della location esterna e tenete la ricevuta.',
    cExtract: 'Chiedete in Comune l’estratto dell’atto di matrimonio se vi serve (banca, lavoro, documenti).',
    xIds: 'Controllate che le carte d’identità di entrambi siano valide il giorno delle nozze e per il viaggio.',
    xProperty: 'Decidete comunione o separazione dei beni: la separazione si dichiara durante la celebrazione.',
    xSiae: 'Musica: chiedete al locale o al DJ chi paga i diritti SIAE e fatevi dare la ricevuta.',
    xFireworks: 'Fuochi d’artificio: ditta abilitata e autorizzazione della Questura (di solito la chiede la ditta).',
    xDrone: 'Drone: il pilota deve essere registrato su d-flight e rispettare le zone ENAC; mai sopra gli invitati.',
    sBook: 'Prenotate bus e navette da una ditta con licenza NCC e fatevi dare il preventivo scritto.',
    sGuests: 'Mandate agli invitati fermate e orari delle navette.',
    sDriver: 'Confermate all’autista orari, fermate ed elenco dei passeggeri.',
  },
  openTimeline: 'Apri la timeline', openPayments: 'Apri le spese', openShuttles: 'Apri le navette',
  addCustom: 'Aggiungi una scadenza', customLabel: 'Cosa fare', customDue: 'Entro il', remove: 'Togli', markDone: 'Fatto',
  calendar: 'Scarica nel calendario', calendarName: 'scadenze-matrimonio.ics', empty: 'Niente da fare qui.',
  check: 'Regole, tempi e costi cambiano da Comune a Comune e da diocesi a diocesi: chiedete sempre conferma all’ufficio di stato civile e alla vostra parrocchia.',
  sources: 'Fonti: Codice civile, artt. 93-99 (pubblicazioni); indicazioni dell’Arcidiocesi di Milano per l’istruttoria matrimoniale (2024).',
};

const enDeadlines: DeadlineCopy = {
  eyebrow: 'Wedding schedule', title: 'Wedding deadline schedule', intro: 'Every deadline in date order, counted back from the wedding day: paperwork, permits, supplier payments, timeline tasks and your own reminders.', back: 'Back to dashboard',
  loading: 'Loading deadlines…', saving: 'Saving…', saved: 'Saved', saveError: 'Could not save. Please try again shortly.', loginNeeded: 'Sign in and pick your wedding to see the deadlines.',
  noDate: 'Enter the wedding date in the dashboard to count the deadlines.', setDate: 'Enter the date', weddingOn: 'Wedding on {date}', daysToGo: '{n} days to go',
  rite: { title: 'Rite', intro: 'Paperwork differs between a church wedding (with civil effects) and a civil wedding.', choose: 'Pick the rite to see the paperwork.', fromCard: 'Taken from your choices in the dashboard.', civil: 'Civil', religious: 'Church' },
  options: { title: 'What your wedding includes', otherDiocese: 'We marry in another diocese or one of us lived over a year elsewhere', fireworks: 'Fireworks', drone: 'Drone photos or video' },
  counts: { overdue: 'Overdue', soon: 'Next 30 days', later: 'Later', done: 'Done', payments: 'Still to pay suppliers' },
  filters: { open: 'To do', all: 'All', done: 'Done' },
  status: { overdue: 'Overdue', soon: 'Soon', later: 'Later', notYet: 'Not yet', done: 'Done' },
  due: 'By {date}', notBefore: 'Not before {date}', inDays: 'in {n} days', today: 'today', lateBy: '{n} days late',
  groups: { paperwork: 'Paperwork', practical: 'Permits and details', shuttles: 'Shuttles', payment: 'Payment', task: 'From the timeline', custom: 'Your reminder' },
  items: {
    rParish: 'See your parish priest: set the church date and open the marriage file.',
    rCourse: 'Marriage preparation course: enrol and keep the certificate (valid even if taken years before).',
    rCertificates: 'Baptism and confirmation certificates “for marriage” from the parishes where you received them: valid 6 months.',
    rCivilCert: 'Civil status certificate from the Comune (birth, residence, free status) if the parish asks: valid 6 months.',
    rFreeState: 'Church free-status declaration with two witnesses, if one of you lived over a year in another diocese after age 16.',
    rExam: 'Interview with the parish priest, each of you separately.',
    rBanns: 'Church banns: displayed for 8 days including two Sundays.',
    rCivilBanns: 'With the priest’s form, request the civil banns at the Comune: displayed 8 days, valid 180 days. 16 € revenue stamp.',
    rNullaOsta: 'Collect the clearance (nulla osta) at the Comune, ready 3 days after the banns end, and bring it to the priest.',
    rCuria: 'Marrying in another diocese: have the documents stamped by the diocesan office and delivered to the wedding parish.',
    rTranscript: 'The priest registers the marriage with the Comune within 5 days: ask for the certificate extract to check.',
    cBook: 'Book the date and hall at the Comune, or an outside venue approved by the Comune: Saturdays go fast.',
    cBanns: 'Request the banns at the civil registry of the Comune where one of you lives: displayed 8 days, valid 180 days. 16 € revenue stamp.',
    cWitnesses: 'Give the Comune the names and IDs of your two witnesses.',
    cFee: 'Pay the hall or outside venue fee and keep the receipt.',
    cExtract: 'Ask the Comune for the marriage certificate extract if you need it (bank, work, documents).',
    xIds: 'Check both ID cards are valid on the wedding day and for the trip.',
    xProperty: 'Decide on joint or separate property: separation is declared during the ceremony.',
    xSiae: 'Music: ask the venue or DJ who pays the music rights (SIAE) and get the receipt.',
    xFireworks: 'Fireworks: licensed company and police (Questura) authorisation, usually requested by the company.',
    xDrone: 'Drone: the pilot must be registered on d-flight and respect ENAC zones; never over the guests.',
    sBook: 'Book buses and shuttles from a licensed company (NCC) and get a written quote.',
    sGuests: 'Send guests the shuttle stops and times.',
    sDriver: 'Confirm times, stops and the passenger list with the driver.',
  },
  openTimeline: 'Open the timeline', openPayments: 'Open expenses', openShuttles: 'Open shuttles',
  addCustom: 'Add a deadline', customLabel: 'What to do', customDue: 'By', remove: 'Remove', markDone: 'Done',
  calendar: 'Download to calendar', calendarName: 'wedding-deadlines.ics', empty: 'Nothing to do here.',
  check: 'Rules, timing and fees differ between towns and dioceses: always check with the civil registry and your parish.',
  sources: 'Sources: Italian Civil Code, arts. 93-99 (banns); Archdiocese of Milan instructions for marriage files (2024).',
};

const frDeadlines: DeadlineCopy = {
  ...enDeadlines,
  eyebrow: 'Échéancier', title: 'Échéancier du mariage', intro: 'Toutes les échéances par date, comptées à rebours depuis le jour du mariage : documents, autorisations, paiements, tâches et vos rappels.', back: 'Retour au tableau de bord',
  loading: 'Chargement des échéances…', saving: 'Enregistrement…', saved: 'Enregistré', saveError: 'Impossible d’enregistrer. Réessayez bientôt.', loginNeeded: 'Connectez-vous et choisissez votre mariage pour voir les échéances.',
  noDate: 'Indiquez la date du mariage dans le tableau de bord pour calculer les échéances.', setDate: 'Indiquer la date', weddingOn: 'Mariage le {date}', daysToGo: 'encore {n} jours',
  rite: { title: 'Rite', intro: 'Les documents diffèrent entre mariage à l’église et mariage civil.', choose: 'Choisissez le rite pour voir les documents.', fromCard: 'Repris de vos choix dans le tableau de bord.', civil: 'Civil', religious: 'À l’église' },
  options: { title: 'Ce que comprend votre mariage', otherDiocese: 'Nous nous marions dans un autre diocèse ou l’un de nous a vécu plus d’un an ailleurs', fireworks: 'Feu d’artifice', drone: 'Photos ou vidéo par drone' },
  counts: { overdue: 'En retard', soon: '30 prochains jours', later: 'Plus tard', done: 'Faites', payments: 'Reste à payer aux prestataires' },
  filters: { open: 'À faire', all: 'Toutes', done: 'Faites' },
  status: { overdue: 'En retard', soon: 'Bientôt', later: 'Plus tard', notYet: 'Pas encore', done: 'Fait' },
  due: 'Avant le {date}', notBefore: 'Pas avant le {date}', inDays: 'dans {n} jours', today: 'aujourd’hui', lateBy: 'en retard de {n} jours',
  groups: { paperwork: 'Documents', practical: 'Autorisations et détails', shuttles: 'Navettes', payment: 'Paiement', task: 'De la timeline', custom: 'Votre rappel' },
  openTimeline: 'Ouvrir la timeline', openPayments: 'Ouvrir les dépenses', openShuttles: 'Ouvrir les navettes',
  addCustom: 'Ajouter une échéance', customLabel: 'À faire', customDue: 'Avant le', remove: 'Retirer', markDone: 'Fait',
  calendar: 'Télécharger dans le calendrier', calendarName: 'echeances-mariage.ics', empty: 'Rien à faire ici.',
  check: 'Règles, délais et tarifs varient selon les communes et les diocèses : vérifiez toujours auprès de l’état civil et de votre paroisse.',
};

const esDeadlines: DeadlineCopy = {
  ...enDeadlines,
  eyebrow: 'Calendario de plazos', title: 'Calendario de plazos de la boda', intro: 'Todos los plazos por fecha, contados hacia atrás desde el día de la boda: documentos, permisos, pagos, tareas y vuestros recordatorios.', back: 'Volver al panel',
  loading: 'Cargando plazos…', saving: 'Guardando…', saved: 'Guardado', saveError: 'No se pudo guardar. Inténtalo en un momento.', loginNeeded: 'Inicia sesión y elige tu boda para ver los plazos.',
  noDate: 'Indicad la fecha de la boda en el panel para calcular los plazos.', setDate: 'Indicar la fecha', weddingOn: 'Boda el {date}', daysToGo: 'faltan {n} días',
  rite: { title: 'Rito', intro: 'Los documentos cambian entre boda religiosa y boda civil.', choose: 'Elegid el rito para ver los documentos.', fromCard: 'Tomado de vuestras elecciones en el panel.', civil: 'Civil', religious: 'En la iglesia' },
  options: { title: 'Qué incluye vuestra boda', otherDiocese: 'Nos casamos en otra diócesis o uno vivió más de un año en otro lugar', fireworks: 'Fuegos artificiales', drone: 'Fotos o vídeo con dron' },
  counts: { overdue: 'Atrasados', soon: 'Próximos 30 días', later: 'Más adelante', done: 'Hechos', payments: 'Pendiente de pagar a proveedores' },
  filters: { open: 'Por hacer', all: 'Todos', done: 'Hechos' },
  status: { overdue: 'Atrasado', soon: 'Pronto', later: 'Más adelante', notYet: 'Todavía no', done: 'Hecho' },
  due: 'Antes del {date}', notBefore: 'No antes del {date}', inDays: 'en {n} días', today: 'hoy', lateBy: '{n} días de retraso',
  groups: { paperwork: 'Documentos', practical: 'Permisos y detalles', shuttles: 'Lanzaderas', payment: 'Pago', task: 'De la timeline', custom: 'Vuestro recordatorio' },
  openTimeline: 'Abrir la timeline', openPayments: 'Abrir los gastos', openShuttles: 'Abrir las lanzaderas',
  addCustom: 'Añadir un plazo', customLabel: 'Qué hacer', customDue: 'Antes del', remove: 'Quitar', markDone: 'Hecho',
  calendar: 'Descargar al calendario', calendarName: 'plazos-boda.ics', empty: 'Nada que hacer aquí.',
  check: 'Reglas, plazos y tasas cambian según el municipio y la diócesis: consultad siempre al registro civil y a vuestra parroquia.',
};

const deDeadlines: DeadlineCopy = {
  ...enDeadlines,
  eyebrow: 'Fristenplan', title: 'Fristenplan der Hochzeit', intro: 'Alle Fristen nach Datum, rückwärts ab dem Hochzeitstag gezählt: Unterlagen, Genehmigungen, Zahlungen, Aufgaben und eure Erinnerungen.', back: 'Zurück zum Dashboard',
  loading: 'Fristen werden geladen…', saving: 'Wird gespeichert…', saved: 'Gespeichert', saveError: 'Speichern fehlgeschlagen. Bitte gleich erneut versuchen.', loginNeeded: 'Melde dich an und wähle deine Hochzeit, um die Fristen zu sehen.',
  noDate: 'Tragt das Hochzeitsdatum im Dashboard ein, um die Fristen zu berechnen.', setDate: 'Datum eintragen', weddingOn: 'Hochzeit am {date}', daysToGo: 'noch {n} Tage',
  rite: { title: 'Trauung', intro: 'Die Unterlagen unterscheiden sich zwischen kirchlicher und standesamtlicher Trauung.', choose: 'Wählt die Trauung, um die Unterlagen zu sehen.', fromCard: 'Aus euren Angaben im Dashboard übernommen.', civil: 'Standesamt', religious: 'Kirche' },
  options: { title: 'Was zu eurer Hochzeit gehört', otherDiocese: 'Wir heiraten in einer anderen Diözese oder einer lebte über ein Jahr woanders', fireworks: 'Feuerwerk', drone: 'Fotos oder Video per Drohne' },
  counts: { overdue: 'Überfällig', soon: 'Nächste 30 Tage', later: 'Später', done: 'Erledigt', payments: 'Noch an Dienstleister zu zahlen' },
  filters: { open: 'Offen', all: 'Alle', done: 'Erledigt' },
  status: { overdue: 'Überfällig', soon: 'Bald', later: 'Später', notYet: 'Noch nicht', done: 'Erledigt' },
  due: 'Bis {date}', notBefore: 'Nicht vor {date}', inDays: 'in {n} Tagen', today: 'heute', lateBy: '{n} Tage überfällig',
  groups: { paperwork: 'Unterlagen', practical: 'Genehmigungen und Details', shuttles: 'Shuttles', payment: 'Zahlung', task: 'Aus der Timeline', custom: 'Eure Erinnerung' },
  openTimeline: 'Timeline öffnen', openPayments: 'Ausgaben öffnen', openShuttles: 'Shuttles öffnen',
  addCustom: 'Frist hinzufügen', customLabel: 'Aufgabe', customDue: 'Bis', remove: 'Entfernen', markDone: 'Erledigt',
  calendar: 'In den Kalender laden', calendarName: 'hochzeit-fristen.ics', empty: 'Hier ist nichts zu tun.',
  check: 'Regeln, Fristen und Gebühren unterscheiden sich je nach Gemeinde und Diözese: fragt immer beim Standesamt und in eurer Pfarrei nach.',
};

const shuttles: Record<LogisticsLocale, ShuttleCopy> = { it: itShuttles, en: enShuttles, fr: frShuttles, es: esShuttles, de: deShuttles };
const deadlines: Record<LogisticsLocale, DeadlineCopy> = { it: itDeadlines, en: enDeadlines, fr: frDeadlines, es: esDeadlines, de: deDeadlines };

function pick(locale: string): LogisticsLocale {
  return (locale in shuttles ? locale : 'it') as LogisticsLocale;
}
export function shuttleText(locale: string): ShuttleCopy {
  return shuttles[pick(locale)];
}
export function deadlineText(locale: string): DeadlineCopy {
  return deadlines[pick(locale)];
}
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));
}

/** Short texts of the two dashboard cards. */
export const dashboardCards: Record<LogisticsLocale, { shuttles: [string, string, string]; deadlines: [string, string, string] }> = {
  it: { shuttles: ['Bus e navette', 'Corse, fermate, orari e chi sale dove, per portare e riportare gli invitati.', 'Organizza'], deadlines: ['Scadenziario', 'Documenti, permessi e pagamenti in ordine di data, contati dal giorno delle nozze.', 'Apri'] },
  en: { shuttles: ['Buses and shuttles', 'Runs, stops, times and who gets on where, to take guests there and back.', 'Plan'], deadlines: ['Deadline schedule', 'Paperwork, permits and payments in date order, counted from the wedding day.', 'Open'] },
  fr: { shuttles: ['Bus et navettes', 'Trajets, arrêts, horaires et qui monte où, pour l’aller et le retour des invités.', 'Organiser'], deadlines: ['Échéancier', 'Documents, autorisations et paiements par date, depuis le jour du mariage.', 'Ouvrir'] },
  es: { shuttles: ['Autobuses y lanzaderas', 'Trayectos, paradas, horarios y quién sube dónde, para la ida y la vuelta.', 'Organizar'], deadlines: ['Calendario de plazos', 'Documentos, permisos y pagos por fecha, contados desde el día de la boda.', 'Abrir'] },
  de: { shuttles: ['Busse und Shuttles', 'Fahrten, Haltestellen, Zeiten und wer wo einsteigt, hin und zurück.', 'Planen'], deadlines: ['Fristenplan', 'Unterlagen, Genehmigungen und Zahlungen nach Datum, ab dem Hochzeitstag.', 'Öffnen'] },
};
export function dashboardCardText(locale: string) {
  return dashboardCards[pick(locale)];
}
