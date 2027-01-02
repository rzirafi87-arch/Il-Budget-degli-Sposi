import { celebrationDue, type CelebrationLocale, type CelebrationPlan, type CelebrationType } from './model';

/**
 * Practical reminders (permits, deadlines, bookings) and warnings for each celebration type,
 * from the per-event analysis of 27 December 2026. Read-only guidance: nothing here is saved,
 * so plans and the database validator are unchanged. Deadlines count back from the event date.
 * Sources: art. 68 TULPS and D.Lgs. 138/2025 (SCIA up to 200 people ending by midnight, 15 days;
 * licence otherwise, 30 days), DPR 430/2001 (lotteries, 30 days), L. 152/2024 (weapons in
 * re-enactments), L. 125/2001 (no alcohol under 18). Local rules vary: the copy says to ask the Comune.
 */
type Text = Record<CelebrationLocale, string>;
type Reminder = { offset: number; text: Text };

const reminders = {
  scia: { offset: -15, text: {
    it: 'Evento aperto al pubblico fino a 200 persone e finito entro mezzanotte: presenta la SCIA al Comune (SUAP) almeno 15 giorni prima.',
    en: 'Public event up to 200 people ending by midnight: file the SCIA notice with the Comune (SUAP) at least 15 days before.',
    fr: 'Événement public jusqu’à 200 personnes terminé avant minuit : déposez la SCIA auprès de la commune (SUAP) au moins 15 jours avant.',
    es: 'Evento abierto al público hasta 200 personas que termina antes de medianoche: presenta la SCIA al ayuntamiento (SUAP) al menos 15 días antes.',
    de: 'Öffentliche Veranstaltung bis 200 Personen mit Ende vor Mitternacht: SCIA-Meldung bei der Gemeinde (SUAP) mindestens 15 Tage vorher.' } },
  licence: { offset: -30, text: {
    it: 'Oltre 200 persone o dopo mezzanotte serve la licenza del Comune: chiedila almeno 30 giorni prima.',
    en: 'Over 200 people or past midnight you need the Comune’s licence: apply at least 30 days before.',
    fr: 'Au-delà de 200 personnes ou après minuit, il faut la licence de la commune : demandez-la au moins 30 jours avant.',
    es: 'Con más de 200 personas o después de medianoche hace falta la licencia del ayuntamiento: pídela al menos 30 días antes.',
    de: 'Über 200 Personen oder nach Mitternacht braucht es die Lizenz der Gemeinde: mindestens 30 Tage vorher beantragen.' } },
  venueLicence: { offset: -30, text: {
    it: 'Chiedi al locale la licenza di pubblico spettacolo, la capienza e chi paga la SIAE.',
    en: 'Ask the venue for its public entertainment licence, its capacity and who pays the music licence (SIAE).',
    fr: 'Demandez à l’établissement sa licence de spectacle, sa capacité et qui paie les droits musicaux (SIAE).',
    es: 'Pide al local su licencia de espectáculos, el aforo y quién paga los derechos musicales (SIAE).',
    de: 'Frage den Club nach Veranstaltungslizenz, Kapazität und wer die Musikrechte (SIAE) zahlt.' } },
  safety: { offset: -45, text: {
    it: 'Prepara il piano di sicurezza: capienza, vie di fuga, steward, ambulanza e piano di emergenza.',
    en: 'Prepare the safety plan: capacity, escape routes, stewards, ambulance and emergency plan.',
    fr: 'Préparez le plan de sécurité : capacité, issues de secours, stewards, ambulance et plan d’urgence.',
    es: 'Prepara el plan de seguridad: aforo, vías de evacuación, auxiliares, ambulancia y plan de emergencia.',
    de: 'Erstelle das Sicherheitskonzept: Kapazität, Fluchtwege, Ordner, Rettungswagen und Notfallplan.' } },
  publicLand: { offset: -45, text: {
    it: 'Piazza o strada: chiedi al Comune la concessione del suolo pubblico e paga il canone.',
    en: 'Square or street: ask the Comune for the public land permit and pay the fee.',
    fr: 'Place ou rue : demandez à la commune l’autorisation d’occuper le domaine public et payez la redevance.',
    es: 'Plaza o calle: pide al ayuntamiento el permiso de ocupación de la vía pública y paga la tasa.',
    de: 'Platz oder Straße: Sondernutzung bei der Gemeinde beantragen und Gebühr zahlen.' } },
  noise: { offset: -30, text: {
    it: 'Musica all’aperto: chiedi al Comune se serve la deroga per il rumore.',
    en: 'Outdoor music: ask the Comune whether you need a noise exemption.',
    fr: 'Musique en plein air : demandez à la commune si une dérogation pour le bruit est nécessaire.',
    es: 'Música al aire libre: pregunta al ayuntamiento si hace falta una autorización por ruido.',
    de: 'Musik im Freien: bei der Gemeinde fragen, ob eine Lärmausnahme nötig ist.' } },
  food: { offset: -30, text: {
    it: 'Cucina temporanea: notifica sanitaria all’ASL e SCIA di somministrazione tramite il SUAP; volontari con formazione alimentare.',
    en: 'Temporary kitchen: food business notice to the health authority (ASL) and SCIA via the SUAP; volunteers with food hygiene training.',
    fr: 'Cuisine temporaire : notification sanitaire à l’ASL et SCIA via le SUAP ; bénévoles formés à l’hygiène.',
    es: 'Cocina temporal: notificación sanitaria a la ASL y SCIA a través del SUAP; voluntarios con formación en higiene.',
    de: 'Temporäre Küche: Meldung beim Gesundheitsamt (ASL) und SCIA über das SUAP; Helfer mit Hygieneschulung.' } },
  siaeEvent: { offset: -10, text: {
    it: 'Richiedi il permesso SIAE per la musica e pagalo prima dell’evento.',
    en: 'Get the SIAE music licence and pay it before the event.',
    fr: 'Obtenez l’autorisation SIAE pour la musique et payez-la avant l’événement.',
    es: 'Solicita el permiso SIAE para la música y págalo antes del evento.',
    de: 'SIAE-Musiklizenz beantragen und vor der Veranstaltung bezahlen.' } },
  siaeParty: { offset: -14, text: {
    it: 'Musica fuori casa: chiedi al locale o al DJ chi si occupa del permesso SIAE.',
    en: 'Music away from home: ask the venue or the DJ who handles the SIAE music licence.',
    fr: 'Musique hors de chez vous : demandez au lieu ou au DJ qui s’occupe de l’autorisation SIAE.',
    es: 'Música fuera de casa: pregunta al local o al DJ quién gestiona el permiso SIAE.',
    de: 'Musik außer Haus: Location oder DJ fragen, wer sich um die SIAE-Lizenz kümmert.' } },
  artists: { offset: -7, text: {
    it: 'Artisti e tecnici: controlla che ci sia il certificato di agibilità INPS prima dell’esibizione.',
    en: 'Performers and crew: check the INPS work certificate (agibilità) is in place before the show.',
    fr: 'Artistes et techniciens : vérifiez le certificat INPS (agibilità) avant le spectacle.',
    es: 'Artistas y técnicos: comprueba el certificado INPS (agibilità) antes de la actuación.',
    de: 'Künstler und Technik: INPS-Bescheinigung (agibilità) vor dem Auftritt prüfen.' } },
  stage: { offset: -20, text: {
    it: 'Palco e strutture: affida il montaggio a una ditta qualificata e chiedi le certificazioni.',
    en: 'Stage and structures: hire a qualified company to build them and ask for the certificates.',
    fr: 'Scène et structures : confiez le montage à une entreprise qualifiée et demandez les certificats.',
    es: 'Escenario y estructuras: encarga el montaje a una empresa cualificada y pide los certificados.',
    de: 'Bühne und Aufbauten: einer qualifizierten Firma übergeben und Zertifikate verlangen.' } },
  transport: { offset: -21, text: {
    it: 'Prenota bus o navette per andata e ritorno solo da ditte con licenza di noleggio con conducente (NCC).',
    en: 'Book buses or shuttles there and back only from licensed hire-with-driver companies (NCC).',
    fr: 'Réservez bus ou navettes aller-retour uniquement auprès de sociétés de location avec chauffeur agréées (NCC).',
    es: 'Reserva autobuses o lanzaderas de ida y vuelta solo con empresas de alquiler con conductor autorizadas (NCC).',
    de: 'Busse oder Shuttles für Hin- und Rückfahrt nur bei lizenzierten Mietwagenfirmen mit Fahrer (NCC) buchen.' } },
  lottery: { offset: -30, text: {
    it: 'Lotteria, tombola o pesca: solo enti senza scopo di lucro, con comunicazione a Prefetto, Comune e Agenzia delle Dogane e dei Monopoli almeno 30 giorni prima.',
    en: 'Raffle, tombola or lucky dip: non-profits only, with notice to the Prefect, the Comune and the Customs and Monopolies Agency at least 30 days before.',
    fr: 'Loterie, tombola ou pêche : seulement pour les organismes sans but lucratif, avec déclaration au préfet, à la commune et à l’Agence des douanes et monopoles au moins 30 jours avant.',
    es: 'Rifa, tómbola o pesca: solo entidades sin ánimo de lucro, con aviso al prefecto, al ayuntamiento y a la Agencia de Aduanas y Monopolios al menos 30 días antes.',
    de: 'Tombola oder Verlosung: nur gemeinnützige Organisationen, Meldung an Präfekt, Gemeinde und Zoll- und Monopolagentur mindestens 30 Tage vorher.' } },
  fireworks: { offset: -30, text: {
    it: 'Fuochi d’artificio: solo con ditta abilitata e autorizzazione della Questura.',
    en: 'Fireworks: only with a licensed company and police (Questura) authorisation.',
    fr: 'Feux d’artifice : seulement avec une entreprise agréée et l’autorisation de la Questura.',
    es: 'Fuegos artificiales: solo con empresa autorizada y permiso de la Questura.',
    de: 'Feuerwerk: nur mit zugelassener Firma und Genehmigung der Questura.' } },
  weapons: { offset: -60, text: {
    it: 'Armi d’epoca o repliche: prepara l’elenco di armi e portatori per l’autorizzazione di pubblica sicurezza (la rievocazione deve esistere da almeno 5 anni).',
    en: 'Period weapons or replicas: list the weapons and their bearers for the public security authorisation (the re-enactment must have run for at least 5 years).',
    fr: 'Armes d’époque ou répliques : listez armes et porteurs pour l’autorisation de sécurité publique (la reconstitution doit exister depuis au moins 5 ans).',
    es: 'Armas de época o réplicas: prepara la lista de armas y portadores para la autorización de seguridad pública (la recreación debe existir desde hace al menos 5 años).',
    de: 'Historische Waffen oder Repliken: Liste von Waffen und Trägern für die Genehmigung der Sicherheitsbehörde (die Veranstaltung muss seit mindestens 5 Jahren bestehen).' } },
  horses: { offset: -30, text: {
    it: 'Cavalli: veterinario ippiatra presente tutto il tempo, ambulanza veterinaria e documenti di ogni animale.',
    en: 'Horses: an equine vet on site throughout, a horse ambulance and each animal’s papers.',
    fr: 'Chevaux : vétérinaire équin présent en continu, ambulance vétérinaire et papiers de chaque animal.',
    es: 'Caballos: veterinario equino presente todo el tiempo, ambulancia veterinaria y documentos de cada animal.',
    de: 'Pferde: Pferdetierarzt die ganze Zeit vor Ort, Pferdeambulanz und Papiere jedes Tieres.' } },
  approval: { offset: -60, text: {
    it: 'Fai approvare spesa e programma (delibera o determina) prima di firmare con i fornitori.',
    en: 'Get the budget and programme formally approved before signing with suppliers.',
    fr: 'Faites approuver budget et programme (délibération) avant de signer avec les fournisseurs.',
    es: 'Haz aprobar el gasto y el programa (resolución) antes de firmar con los proveedores.',
    de: 'Budget und Programm förmlich beschließen lassen, bevor Verträge unterschrieben werden.' } },
  sponsor: { offset: -30, text: {
    it: 'Chiedi alla parrocchia del padrino o della madrina il certificato di idoneità.',
    en: 'Ask the sponsor’s parish for the certificate of suitability.',
    fr: 'Demandez à la paroisse du parrain ou de la marraine le certificat d’aptitude.',
    es: 'Pide a la parroquia del padrino o la madrina el certificado de idoneidad.',
    de: 'Bei der Pfarrei des Paten die Eignungsbescheinigung anfordern.' } },
  churchPhoto: { offset: -21, text: {
    it: 'Chiedi in parrocchia se in chiesa può fotografare solo un fotografo autorizzato.',
    en: 'Ask the parish whether only an authorised photographer may take photos in church.',
    fr: 'Demandez à la paroisse si seul un photographe autorisé peut photographier dans l’église.',
    es: 'Pregunta en la parroquia si en la iglesia solo puede fotografiar un fotógrafo autorizado.',
    de: 'In der Pfarrei fragen, ob in der Kirche nur ein zugelassener Fotograf fotografieren darf.' } },
  vows: { offset: -90, text: {
    it: 'Rinnovo delle promesse: prendi accordi con la parrocchia o il Comune qualche mese prima.',
    en: 'Vow renewal: arrange it with the parish or the Comune a few months before.',
    fr: 'Renouvellement des vœux : prenez contact avec la paroisse ou la commune quelques mois avant.',
    es: 'Renovación de votos: acuérdala con la parroquia o el ayuntamiento unos meses antes.',
    de: 'Erneuerung des Eheversprechens: einige Monate vorher mit Pfarrei oder Gemeinde absprechen.' } },
  rabbi: { offset: -180, text: {
    it: 'Fissa con il rabbino la data in sinagoga e lo studio della parashà, di solito molti mesi prima.',
    en: 'Set the synagogue date and the Torah portion study with the rabbi, usually many months ahead.',
    fr: 'Fixez avec le rabbin la date à la synagogue et l’étude de la paracha, en général plusieurs mois avant.',
    es: 'Fija con el rabino la fecha en la sinagoga y el estudio de la parashá, normalmente muchos meses antes.',
    de: 'Mit dem Rabbiner Synagogentermin und Studium des Wochenabschnitts festlegen, meist viele Monate vorher.' } },
  kosher: { offset: -60, text: {
    it: 'Scegli un catering kasher con certificazione.',
    en: 'Choose a certified kosher caterer.',
    fr: 'Choisissez un traiteur casher certifié.',
    es: 'Elige un catering kosher certificado.',
    de: 'Einen zertifizierten koscheren Caterer wählen.' } },
  court: { offset: -90, text: {
    it: 'Scegli la corte (damas e chambelanes) e fissa le prove del vals.',
    en: 'Choose the court (damas and chambelanes) and schedule the waltz rehearsals.',
    fr: 'Choisissez la cour (damas et chambelanes) et planifiez les répétitions de la valse.',
    es: 'Elige la corte de damas y chambelanes y programa los ensayos del vals.',
    de: 'Hofstaat (Damas und Chambelanes) wählen und Walzerproben planen.' } },
  ring: { offset: -30, text: {
    it: 'Controlla la misura dell’anello e valuta un’assicurazione.',
    en: 'Check the ring size and consider insuring it.',
    fr: 'Vérifiez la taille de la bague et pensez à l’assurer.',
    es: 'Comprueba la talla del anillo y valora asegurarlo.',
    de: 'Ringgröße prüfen und eine Versicherung überlegen.' } },
  documents: { offset: -30, text: {
    it: 'Controlla che carta d’identità o passaporto di tutti siano validi per la meta; in Europa porta la tessera sanitaria.',
    en: 'Check that everyone’s ID card or passport is valid for the destination; in Europe bring the health insurance card (EHIC).',
    fr: 'Vérifiez que la carte d’identité ou le passeport de chacun est valable pour la destination ; en Europe emportez la carte européenne d’assurance maladie.',
    es: 'Comprueba que el DNI o el pasaporte de todos sean válidos para el destino; en Europa lleva la tarjeta sanitaria europea.',
    de: 'Prüft, ob Ausweis oder Reisepass aller für das Ziel gültig sind; in Europa die Europäische Krankenversicherungskarte mitnehmen.' } },
  deposits: { offset: -21, text: {
    it: 'Prima di versare caparre per alloggio o trasporti, leggi le condizioni di cancellazione e decidi come dividerle se qualcuno rinuncia.',
    en: 'Before paying deposits for the stay or transport, read the cancellation terms and agree how to split them if someone drops out.',
    fr: 'Avant de verser des acomptes pour l’hébergement ou les transports, lisez les conditions d’annulation et décidez comment les partager si quelqu’un renonce.',
    es: 'Antes de pagar señales de alojamiento o transporte, lee las condiciones de cancelación y decidid cómo repartirlas si alguien se baja.',
    de: 'Vor Anzahlungen für Unterkunft oder Anreise die Stornobedingungen lesen und klären, wie sie geteilt werden, wenn jemand absagt.' } },
  allergies: { offset: -10, text: {
    it: 'Chiedi agli invitati allergie e intolleranze e comunicale al catering o al locale.',
    en: 'Ask guests about allergies and intolerances and tell the caterer or venue.',
    fr: 'Demandez aux invités allergies et intolérances et transmettez-les au traiteur ou au lieu.',
    es: 'Pregunta a los invitados por alergias e intolerancias y comunícalas al catering o al local.',
    de: 'Gäste nach Allergien und Unverträglichkeiten fragen und an Caterer oder Location weitergeben.' } },
} satisfies Record<string, Reminder>;
type ReminderId = keyof typeof reminders;

const warnings = {
  alcohol: {
    it: 'In Italia è vietato servire alcol a chi ha meno di 18 anni: prevedi bevande analcoliche e avvisa chi serve al bar.',
    en: 'In Italy alcohol may not be served to anyone under 18: plan soft drinks and tell the bar staff.',
    fr: 'En Italie, il est interdit de servir de l’alcool aux moins de 18 ans : prévoyez des boissons sans alcool et prévenez le bar.',
    es: 'En Italia está prohibido servir alcohol a menores de 18 años: prevé bebidas sin alcohol y avisa a quien sirve.',
    de: 'In Italien darf an unter 18-Jährige kein Alkohol ausgeschenkt werden: alkoholfreie Getränke einplanen und Barpersonal informieren.' },
  weather: {
    it: 'All’aperto tieni un piano B: tenda o tensostruttura, sala di riserva o data alternativa.',
    en: 'Outdoors, keep a plan B: a marquee, a backup room or an alternative date.',
    fr: 'En plein air, prévoyez un plan B : tente, salle de repli ou date alternative.',
    es: 'Al aire libre ten un plan B: carpa, sala de reserva o fecha alternativa.',
    de: 'Im Freien einen Plan B haben: Zelt, Ausweichraum oder Ersatztermin.' },
  drone: {
    it: 'Riprese con drone: solo con pilota registrato su d-flight e mai sopra le persone.',
    en: 'Drone filming: only with a pilot registered on d-flight, never over people.',
    fr: 'Prises de vue par drone : seulement avec un pilote enregistré sur d-flight, jamais au-dessus des personnes.',
    es: 'Grabación con dron: solo con piloto registrado en d-flight y nunca sobre las personas.',
    de: 'Drohnenaufnahmen: nur mit bei d-flight registriertem Piloten, nie über Menschen.' },
  smoke: {
    it: 'Fumogeni, fuochi e lanci di palloncini possono essere vietati dal Comune e sono pericolosi dove l’erba è secca.',
    en: 'Smoke bombs, fireworks and balloon releases may be banned by the Comune and are dangerous where grass is dry.',
    fr: 'Fumigènes, feux et lâchers de ballons peuvent être interdits par la commune et sont dangereux sur l’herbe sèche.',
    es: 'Bengalas de humo, fuegos y sueltas de globos pueden estar prohibidos por el ayuntamiento y son peligrosos con hierba seca.',
    de: 'Rauchfackeln, Feuerwerk und Ballonstarts können von der Gemeinde verboten sein und sind bei trockenem Gras gefährlich.' },
} satisfies Record<string, Text>;
type WarningId = keyof typeof warnings;

const publicEvent: ReminderId[] = ['licence', 'scia', 'safety', 'siaeEvent'];
const byType: Partial<Record<CelebrationType, { reminders: ReminderId[]; warnings: WarningId[] }>> = {
  birthday: { reminders: ['siaeParty', 'allergies'], warnings: ['alcohol', 'weather'] },
  eighteenth: { reminders: ['siaeParty', 'allergies'], warnings: ['alcohol', 'weather'] },
  fifty: { reminders: ['siaeParty', 'allergies'], warnings: ['weather'] },
  'bachelor-party': { reminders: ['transport'], warnings: [] },
  'bachelorette-party': { reminders: ['transport'], warnings: [] },
  graduation: { reminders: ['siaeParty', 'allergies'], warnings: [] },
  communion: { reminders: ['churchPhoto', 'siaeParty', 'allergies'], warnings: ['alcohol'] },
  baptism: { reminders: ['sponsor', 'churchPhoto', 'allergies'], warnings: [] },
  confirmation: { reminders: ['sponsor', 'churchPhoto', 'siaeParty', 'allergies'], warnings: ['alcohol'] },
  anniversary: { reminders: ['vows', 'siaeParty', 'allergies'], warnings: [] },
  'gender-reveal': { reminders: ['allergies'], warnings: ['smoke', 'weather'] },
  'baby-shower': { reminders: ['allergies'], warnings: ['weather'] },
  retirement: { reminders: ['siaeParty', 'allergies'], warnings: [] },
  'engagement-party': { reminders: ['siaeParty', 'allergies'], warnings: [] },
  proposal: { reminders: ['ring'], warnings: ['weather', 'drone'] },
  corporate: { reminders: ['transport', 'siaeParty', 'allergies'], warnings: [] },
  'bar-mitzvah': { reminders: ['rabbi', 'kosher', 'siaeParty'], warnings: ['alcohol'] },
  quinceanera: { reminders: ['court', 'siaeParty', 'allergies'], warnings: ['alcohol'] },
  'charity-gala': { reminders: ['lottery', 'siaeParty', 'allergies'], warnings: [] },
  'club-night': { reminders: ['venueLicence', 'transport', 'artists'], warnings: ['alcohol'] },
  concert: { reminders: [...publicEvent, 'stage', 'artists', 'noise', 'transport'], warnings: ['weather', 'drone'] },
  fair: { reminders: [...publicEvent, 'publicLand', 'food'], warnings: ['weather'] },
  'historical-reenactment': { reminders: [...publicEvent, 'publicLand', 'weapons', 'horses', 'stage'], warnings: ['weather', 'drone'] },
  'municipal-event': { reminders: ['approval', ...publicEvent, 'publicLand', 'stage', 'artists', 'noise', 'fireworks'], warnings: ['weather', 'drone'] },
  'food-festival': { reminders: [...publicEvent, 'publicLand', 'food', 'noise', 'lottery', 'fireworks'], warnings: ['weather', 'alcohol'] },
  'friends-trip': { reminders: ['documents', 'deposits'], warnings: [] },
};

export type PracticalReminder = { id: string; offset: number; due: string | null; text: string };
const lang = (locale: string) => (['it', 'en', 'fr', 'es', 'de'].includes(locale) ? locale : 'it') as CelebrationLocale;

/** Reminders sorted by due date (earliest first), with the date computed from the plan's event date. */
export function practicalReminders(plan: Pick<CelebrationPlan, 'eventType' | 'eventDate'>, locale: string): PracticalReminder[] {
  const l = lang(locale);
  return (byType[plan.eventType]?.reminders ?? [])
    .map(id => ({ id, offset: reminders[id].offset, due: celebrationDue(plan.eventDate, reminders[id].offset), text: reminders[id].text[l] }))
    .sort((a, b) => a.offset - b.offset);
}
export function practicalWarnings(type: CelebrationType, locale: string): { id: string; text: string }[] {
  const l = lang(locale);
  return (byType[type]?.warnings ?? []).map(id => ({ id, text: warnings[id][l] }));
}
export const practicalCopy: Record<CelebrationLocale, { title: string; hint: string; warnings: string; noDate: string }> = {
  it: { title: 'Permessi e cose da non dimenticare', hint: 'Le regole cambiano da Comune a Comune: verifica sempre con il tuo Comune o con il locale.', warnings: 'Attenzione', noDate: 'Inserisci la data dell’evento per vedere la scadenza' },
  en: { title: 'Permits and things not to forget', hint: 'Rules vary from one Comune to another: always check with your Comune or the venue.', warnings: 'Please note', noDate: 'Enter the event date to see the deadline' },
  fr: { title: 'Autorisations et choses à ne pas oublier', hint: 'Les règles changent d’une commune à l’autre : vérifiez toujours auprès de votre commune ou du lieu.', warnings: 'Attention', noDate: 'Saisissez la date de l’événement pour voir l’échéance' },
  es: { title: 'Permisos y cosas que no olvidar', hint: 'Las normas cambian de un ayuntamiento a otro: compruébalo siempre con tu ayuntamiento o con el local.', warnings: 'Atención', noDate: 'Introduce la fecha del evento para ver el plazo' },
  de: { title: 'Genehmigungen und Dinge, die man nicht vergessen sollte', hint: 'Die Regeln sind von Gemeinde zu Gemeinde verschieden: immer bei der Gemeinde oder der Location nachfragen.', warnings: 'Achtung', noDate: 'Veranstaltungsdatum eingeben, um die Frist zu sehen' },
};
export function practicalCopyFor(locale: string) { return practicalCopy[lang(locale)]; }
