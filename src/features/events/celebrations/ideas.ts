import type { CelebrationLocale } from './model';
import { exampleBudget, exampleCountries, isExampleCountry, roundNice, type ExampleCountry, type ExampleEventType } from './nationalBudgets';

/**
 * "Ideas with a price" (phase 2 of the market study, 30 December 2026): for every event a short
 * list of ideas seen in social and wedding trends, each with an indicative Italian price range
 * in euros. Prices for other countries reuse the price level and exchange rate of the example
 * budgets. Nothing is saved until the user opens the expense form prefilled with the idea and
 * saves it. Sources and method: docs/idee-con-prezzo/FONTI.md.
 */
type Text = Record<CelebrationLocale, readonly [title: string, note: string]>;
/** `per: 'guest'` prices are per person and are multiplied by the people of the event. */
type IdeaData = { category: string; low: number; high: number; per?: 'guest'; text: Text };

const pool = {
  photoBooth: { category: 'photo', low: 250, high: 600, text: {
    it: ['Photo booth con stampe', 'Cabina o fondale con stampe istantanee per 2-4 ore'],
    en: ['Photo booth with prints', 'Booth or backdrop with instant prints for 2-4 hours'],
    fr: ['Photobooth avec impressions', 'Cabine ou fond avec tirages instantanés pendant 2 à 4 heures'],
    es: ['Fotomatón con impresiones', 'Cabina o fondo con fotos impresas al momento durante 2-4 horas'],
    de: ['Fotobox mit Ausdrucken', 'Fotobox oder Hintergrund mit Sofortdrucken für 2-4 Stunden'] } },
  audioGuestbook: { category: 'photo', low: 150, high: 450, text: {
    it: ['Telefono dei ricordi', 'Guestbook audio: gli invitati lasciano un messaggio vocale'],
    en: ['Audio guest book', 'A vintage phone where guests leave a voice message'],
    fr: ['Livre d’or audio', 'Un téléphone vintage où les invités laissent un message vocal'],
    es: ['Libro de firmas de audio', 'Un teléfono vintage donde los invitados dejan un mensaje de voz'],
    de: ['Audio-Gästebuch', 'Ein Retro-Telefon, auf dem Gäste eine Sprachnachricht hinterlassen'] } },
  balloonArch: { category: 'decor', low: 120, high: 350, text: {
    it: ['Arco di palloncini', 'Composizione all’ingresso o dietro la torta, montata da un decoratore'],
    en: ['Balloon arch', 'Arrangement at the entrance or behind the cake, set up by a decorator'],
    fr: ['Arche de ballons', 'Composition à l’entrée ou derrière le gâteau, installée par un décorateur'],
    es: ['Arco de globos', 'Composición en la entrada o detrás de la tarta, montada por un decorador'],
    de: ['Ballonbogen', 'Deko am Eingang oder hinter der Torte, aufgebaut von einer Dekorateurin'] } },
  kidsEntertainer: { category: 'kids', low: 115, high: 250, text: {
    it: ['Animatore per bambini', 'Giochi, trucca bimbi e palloncini per circa 2 ore'],
    en: ['Children’s entertainer', 'Games, face painting and balloons for about 2 hours'],
    fr: ['Animateur pour enfants', 'Jeux, maquillage et ballons pendant environ 2 heures'],
    es: ['Animador infantil', 'Juegos, pintacaras y globos durante unas 2 horas'],
    de: ['Kinderanimation', 'Spiele, Kinderschminken und Ballons für etwa 2 Stunden'] } },
  confettata: { category: 'favors', low: 3, high: 6, per: 'guest', text: {
    it: ['Confettata', 'Angolo dei confetti da cui ogni invitato prende il suo sacchetto'],
    en: ['Sugared almond bar', 'A sweets corner where each guest fills a small bag'],
    fr: ['Bar à dragées', 'Un coin de dragées où chaque invité remplit son sachet'],
    es: ['Mesa de peladillas', 'Un rincón de dulces donde cada invitado llena su bolsita'],
    de: ['Mandel-Bar', 'Eine Ecke mit Zuckermandeln, an der sich jeder Gast ein Tütchen füllt'] } },
  sparklers: { category: 'decor', low: 375, high: 900, text: {
    it: ['Fontane fredde', 'Scintille senza fiamma per il taglio della torta o il primo ballo'],
    en: ['Cold spark fountains', 'Flameless sparks for the cake cutting or the first dance'],
    fr: ['Fontaines à étincelles froides', 'Étincelles sans flamme pour le gâteau ou la première danse'],
    es: ['Fuentes de chispas frías', 'Chispas sin llama para cortar la tarta o el primer baile'],
    de: ['Kaltfunken-Fontänen', 'Funken ohne Flamme für den Tortenanschnitt oder den ersten Tanz'] } },
  caricaturist: { category: 'music', low: 200, high: 450, text: {
    it: ['Caricaturista', 'Ritratti veloci da portare a casa, per 2-3 ore'],
    en: ['Caricature artist', 'Quick portraits to take home, for 2-3 hours'],
    fr: ['Caricaturiste', 'Portraits rapides à emporter, pendant 2 à 3 heures'],
    es: ['Caricaturista', 'Retratos rápidos para llevarse a casa, durante 2-3 horas'],
    de: ['Karikaturist', 'Schnelle Porträts zum Mitnehmen, für 2-3 Stunden'] } },
  foodTruck: { category: 'food', low: 15, high: 30, per: 'guest', text: {
    it: ['Food truck', 'Street food servito dal furgone: panini, pizza fritta o arrosticini'],
    en: ['Food truck', 'Street food served from the van: sandwiches, fried pizza or skewers'],
    fr: ['Food truck', 'Cuisine de rue servie depuis le camion : sandwichs, pizzas frites ou brochettes'],
    es: ['Food truck', 'Comida callejera servida desde la furgoneta: bocadillos, pizza frita o brochetas'],
    de: ['Foodtruck', 'Streetfood direkt vom Wagen: Sandwiches, frittierte Pizza oder Spieße'] } },
  flowerBar: { category: 'decor', low: 300, high: 800, text: {
    it: ['Flower bar', 'Banco di fiori dove gli invitati compongono il loro mazzolino'],
    en: ['Flower bar', 'A flower stand where guests make their own small bouquet'],
    fr: ['Bar à fleurs', 'Un stand de fleurs où les invités composent leur petit bouquet'],
    es: ['Flower bar', 'Un puesto de flores donde los invitados montan su ramito'],
    de: ['Blumenbar', 'Ein Blumenstand, an dem Gäste ihren eigenen kleinen Strauß binden'] } },
  projector: { category: 'music', low: 100, high: 300, text: {
    it: ['Proiezione di foto e video', 'Proiettore e telo per mostrare i ricordi durante la festa'],
    en: ['Photo and video projection', 'Projector and screen to show memories during the party'],
    fr: ['Projection de photos et vidéos', 'Projecteur et écran pour montrer les souvenirs pendant la fête'],
    es: ['Proyección de fotos y vídeos', 'Proyector y pantalla para mostrar recuerdos durante la fiesta'],
    de: ['Foto- und Videoprojektion', 'Beamer und Leinwand für Erinnerungen während der Feier'] } },
  personalisedSong: { category: 'music', low: 150, high: 500, text: {
    it: ['Canzone scritta per l’occasione', 'Un musicista scrive e registra un brano sulla vostra storia'],
    en: ['A song written for the day', 'A musician writes and records a song about your story'],
    fr: ['Une chanson écrite pour l’occasion', 'Un musicien écrit et enregistre un morceau sur votre histoire'],
    es: ['Una canción escrita para la ocasión', 'Un músico escribe y graba un tema sobre vuestra historia'],
    de: ['Ein Lied für den Anlass', 'Eine Musikerin schreibt und nimmt einen Song über eure Geschichte auf'] } },
  cocktailBar: { category: 'drinks', low: 8, high: 15, per: 'guest', text: {
    it: ['Cocktail bar con barman', 'Barman e postazione con 3-4 cocktail a scelta'],
    en: ['Cocktail bar with bartender', 'Bartender and station with 3-4 cocktails to choose from'],
    fr: ['Bar à cocktails avec barman', 'Barman et comptoir avec 3 ou 4 cocktails au choix'],
    es: ['Coctelería con barman', 'Barman y barra con 3-4 cócteles a elegir'],
    de: ['Cocktailbar mit Barkeeper', 'Barkeeper und Theke mit 3-4 Cocktails zur Auswahl'] } },
  dessertTable: { category: 'cake', low: 4, high: 8, per: 'guest', text: {
    it: ['Tavolo dei dolci', 'Sweet table con pasticcini, mini dessert e frutta'],
    en: ['Dessert table', 'Sweet table with pastries, mini desserts and fruit'],
    fr: ['Table des desserts', 'Sweet table avec mignardises, mini desserts et fruits'],
    es: ['Mesa dulce', 'Mesa con pastelitos, minipostres y fruta'],
    de: ['Dessert-Tisch', 'Sweet Table mit Gebäck, Mini-Desserts und Obst'] } },
  karaokeDj: { category: 'music', low: 250, high: 600, text: {
    it: ['DJ con karaoke', 'DJ, impianto e karaoke per circa 3-4 ore'],
    en: ['DJ with karaoke', 'DJ, sound system and karaoke for about 3-4 hours'],
    fr: ['DJ avec karaoké', 'DJ, sono et karaoké pendant environ 3 à 4 heures'],
    es: ['DJ con karaoke', 'DJ, equipo de sonido y karaoke durante unas 3-4 horas'],
    de: ['DJ mit Karaoke', 'DJ, Anlage und Karaoke für etwa 3-4 Stunden'] } },
  disposableCameras: { category: 'photo', low: 60, high: 150, text: {
    it: ['Macchinette usa e getta sui tavoli', 'Gli invitati scattano, voi sviluppate dopo la festa'],
    en: ['Disposable cameras on the tables', 'Guests take the shots, you develop them after the party'],
    fr: ['Appareils jetables sur les tables', 'Les invités photographient, vous développez après la fête'],
    es: ['Cámaras desechables en las mesas', 'Los invitados hacen las fotos y las reveláis después'],
    de: ['Einwegkameras auf den Tischen', 'Die Gäste fotografieren, ihr entwickelt nach der Feier'] } },
  videographer: { category: 'photo', low: 300, high: 800, text: {
    it: ['Mini film della giornata', 'Videomaker per un video breve da condividere sui social'],
    en: ['Short film of the day', 'A videographer for a short video to share on social media'],
    fr: ['Petit film de la journée', 'Un vidéaste pour une courte vidéo à partager sur les réseaux'],
    es: ['Minipelícula del día', 'Un videógrafo para un vídeo corto que compartir en redes'],
    de: ['Kurzfilm des Tages', 'Videograf für ein kurzes Video zum Teilen in sozialen Netzwerken'] } },
  charityFavours: { category: 'favors', low: 4, high: 10, per: 'guest', text: {
    it: ['Bomboniere solidali', 'Il ricavato va a un’associazione; spesso con biglietto incluso'],
    en: ['Charity favours', 'The proceeds go to a charity; a card is often included'],
    fr: ['Cadeaux solidaires', 'Les bénéfices vont à une association ; carte souvent incluse'],
    es: ['Recuerdos solidarios', 'Lo recaudado va a una asociación; suele incluir tarjeta'],
    de: ['Gastgeschenke für den guten Zweck', 'Der Erlös geht an einen Verein; oft mit Karte'] } },
  personalisedFavours: { category: 'favors', low: 2, high: 5, per: 'guest', text: {
    it: ['Gadget personalizzati', 'Piantine, barattoli di miele o biscotti con il nome della festa'],
    en: ['Personalised favours', 'Small plants, honey jars or biscuits with the party’s name'],
    fr: ['Cadeaux personnalisés', 'Petites plantes, pots de miel ou biscuits au nom de la fête'],
    es: ['Detalles personalizados', 'Plantitas, tarros de miel o galletas con el nombre de la fiesta'],
    de: ['Personalisierte Gastgeschenke', 'Pflänzchen, Honiggläser oder Kekse mit dem Namen der Feier'] } },
  bouncyCastle: { category: 'kids', low: 150, high: 350, text: {
    it: ['Angolo bimbi con gonfiabile', 'Gonfiabile a noleggio con montaggio per mezza giornata'],
    en: ['Kids’ corner with bouncy castle', 'Bouncy castle hire with set-up for half a day'],
    fr: ['Coin enfants avec structure gonflable', 'Location d’un château gonflable monté pour une demi-journée'],
    es: ['Rincón infantil con hinchable', 'Alquiler de hinchable con montaje para media jornada'],
    de: ['Kinderecke mit Hüpfburg', 'Hüpfburg zur Miete mit Aufbau für einen halben Tag'] } },
  neonSign: { category: 'decor', low: 80, high: 200, text: {
    it: ['Scritta al neon', 'Scritta luminosa a noleggio per lo sfondo delle foto'],
    en: ['Neon sign', 'A hired light-up sign as a photo backdrop'],
    fr: ['Enseigne néon', 'Une enseigne lumineuse louée comme fond photo'],
    es: ['Letrero de neón', 'Un letrero luminoso de alquiler como fondo de fotos'],
    de: ['Neon-Schriftzug', 'Ein gemieteter Leuchtschriftzug als Fotohintergrund'] } },
  welcomeSign: { category: 'invites', low: 40, high: 120, text: {
    it: ['Cartello di benvenuto', 'Pannello stampato all’ingresso con nome e data'],
    en: ['Welcome sign', 'A printed board at the entrance with name and date'],
    fr: ['Panneau de bienvenue', 'Un panneau imprimé à l’entrée avec le nom et la date'],
    es: ['Cartel de bienvenida', 'Un panel impreso en la entrada con nombre y fecha'],
    de: ['Willkommensschild', 'Ein gedrucktes Schild am Eingang mit Name und Datum'] } },
  boatTour: { category: 'activity', low: 40, high: 90, per: 'guest', text: {
    it: ['Giro in barca di gruppo', 'Mezza giornata in barca o gommone con skipper'],
    en: ['Group boat trip', 'Half a day on a boat or dinghy with a skipper'],
    fr: ['Sortie en bateau en groupe', 'Une demi-journée en bateau ou semi-rigide avec skipper'],
    es: ['Paseo en barco en grupo', 'Media jornada en barco o lancha con patrón'],
    de: ['Bootstour mit der Gruppe', 'Ein halber Tag auf dem Boot oder Schlauchboot mit Skipper'] } },
  escapeRoom: { category: 'activity', low: 20, high: 30, per: 'guest', text: {
    it: ['Escape room', 'Un’ora di enigmi in squadra prima della cena'],
    en: ['Escape room', 'An hour of team puzzles before dinner'],
    fr: ['Escape game', 'Une heure d’énigmes en équipe avant le dîner'],
    es: ['Escape room', 'Una hora de enigmas en equipo antes de cenar'],
    de: ['Escape Room', 'Eine Stunde Rätsel im Team vor dem Abendessen'] } },
  spaDay: { category: 'activity', low: 40, high: 90, per: 'guest', text: {
    it: ['Giornata alle terme', 'Ingresso spa o terme, spesso con pranzo leggero'],
    en: ['Spa day', 'Spa or thermal baths entry, often with a light lunch'],
    fr: ['Journée spa', 'Entrée au spa ou aux thermes, souvent avec un déjeuner léger'],
    es: ['Día de spa', 'Entrada al spa o termas, a menudo con almuerzo ligero'],
    de: ['Wellnesstag', 'Eintritt in Spa oder Therme, oft mit leichtem Mittagessen'] } },
  wineTasting: { category: 'activity', low: 20, high: 45, per: 'guest', text: {
    it: ['Degustazione in cantina', 'Visita e assaggio di 3-5 vini con tagliere'],
    en: ['Winery tasting', 'Visit and tasting of 3-5 wines with a platter'],
    fr: ['Dégustation au domaine', 'Visite et dégustation de 3 à 5 vins avec planche'],
    es: ['Cata en bodega', 'Visita y cata de 3-5 vinos con tabla'],
    de: ['Weinprobe im Weingut', 'Führung und Verkostung von 3-5 Weinen mit Brettl'] } },
  privateChef: { category: 'meal', low: 40, high: 80, per: 'guest', text: {
    it: ['Chef a domicilio', 'Cena preparata e servita nella casa o villa del gruppo'],
    en: ['Private chef', 'Dinner cooked and served at the group’s house or villa'],
    fr: ['Chef à domicile', 'Dîner préparé et servi dans la maison ou la villa du groupe'],
    es: ['Chef a domicilio', 'Cena preparada y servida en la casa o villa del grupo'],
    de: ['Privatkoch', 'Abendessen gekocht und serviert im Haus oder in der Villa der Gruppe'] } },
  matchingTshirts: { category: 'materials', low: 10, high: 18, per: 'guest', text: {
    it: ['Magliette del gruppo', 'T-shirt stampate con nome e data, una a testa'],
    en: ['Matching T-shirts', 'Printed T-shirts with name and date, one each'],
    fr: ['T-shirts assortis', 'T-shirts imprimés avec le nom et la date, un par personne'],
    es: ['Camisetas del grupo', 'Camisetas impresas con nombre y fecha, una por persona'],
    de: ['Gruppen-T-Shirts', 'Bedruckte T-Shirts mit Name und Datum, eins pro Person'] } },
  partyBus: { category: 'transport', low: 300, high: 700, text: {
    it: ['Minibus con autista', 'Per la serata: nessuno guida e si torna tutti insieme'],
    en: ['Minibus with driver', 'For the night: nobody drives and everyone gets home together'],
    fr: ['Minibus avec chauffeur', 'Pour la soirée : personne ne conduit et tout le monde rentre ensemble'],
    es: ['Minibús con conductor', 'Para la noche: nadie conduce y todos vuelven juntos'],
    de: ['Kleinbus mit Fahrer', 'Für den Abend: niemand fährt und alle kommen zusammen heim'] } },
  vanRental: { category: 'transport', low: 200, high: 400, text: {
    it: ['Pulmino 9 posti per il weekend', 'Noleggio senza autista, carburante escluso'],
    en: ['9-seat van for the weekend', 'Self-drive hire, fuel not included'],
    fr: ['Minibus 9 places pour le week-end', 'Location sans chauffeur, carburant non compris'],
    es: ['Furgoneta de 9 plazas para el fin de semana', 'Alquiler sin conductor, combustible no incluido'],
    de: ['9-Sitzer fürs Wochenende', 'Miete ohne Fahrer, ohne Sprit'] } },
  holidayHouse: { category: 'accommodation', low: 60, high: 120, per: 'guest', text: {
    it: ['Casa vacanze per tutto il gruppo', 'Due notti in una casa o villa con cucina'],
    en: ['Holiday house for the whole group', 'Two nights in a house or villa with a kitchen'],
    fr: ['Maison de vacances pour tout le groupe', 'Deux nuits dans une maison ou villa avec cuisine'],
    es: ['Casa rural para todo el grupo', 'Dos noches en una casa o villa con cocina'],
    de: ['Ferienhaus für die ganze Gruppe', 'Zwei Nächte in einem Haus oder einer Villa mit Küche'] } },
  travelInsurance: { category: 'insurance', low: 15, high: 40, per: 'guest', text: {
    it: ['Assicurazione di viaggio', 'Annullamento e spese mediche, a persona'],
    en: ['Travel insurance', 'Cancellation and medical cover, per person'],
    fr: ['Assurance voyage', 'Annulation et frais médicaux, par personne'],
    es: ['Seguro de viaje', 'Cancelación y gastos médicos, por persona'],
    de: ['Reiseversicherung', 'Storno und Krankheitskosten, pro Person'] } },
  clubTable: { category: 'nightlife', low: 30, high: 60, per: 'guest', text: {
    it: ['Tavolo in discoteca', 'Tavolo riservato con bottiglia, diviso tra tutti'],
    en: ['Club table', 'Reserved table with a bottle, split between everyone'],
    fr: ['Table en boîte de nuit', 'Table réservée avec bouteille, partagée entre tous'],
    es: ['Reservado en discoteca', 'Mesa reservada con botella, a dividir entre todos'],
    de: ['Tisch im Club', 'Reservierter Tisch mit Flasche, geteilt durch alle'] } },
  papyrusPrint: { category: 'papyrus', low: 30, high: 80, text: {
    it: ['Papiro in grande formato', 'Stampa del papiro con caricature e rime degli amici'],
    en: ['Large graduation poster', 'Printed poster with friends’ cartoons and rhymes'],
    fr: ['Grande affiche de diplôme', 'Affiche imprimée avec caricatures et rimes des amis'],
    es: ['Pergamino en gran formato', 'Impresión con caricaturas y rimas de los amigos'],
    de: ['Großes Abschlussplakat', 'Gedrucktes Plakat mit Karikaturen und Reimen der Freunde'] } },
  laurelWreath: { category: 'laurel', low: 25, high: 60, text: {
    it: ['Corona d’alloro fresca', 'Dal fiorista, con nastro rosso e iniziali'],
    en: ['Fresh laurel wreath', 'From the florist, with red ribbon and initials'],
    fr: ['Couronne de laurier fraîche', 'Chez le fleuriste, avec ruban rouge et initiales'],
    es: ['Corona de laurel fresca', 'De la floristería, con cinta roja e iniciales'],
    de: ['Frischer Lorbeerkranz', 'Vom Floristen, mit rotem Band und Initialen'] } },
  ceremonyPhotos: { category: 'photo', low: 150, high: 350, text: {
    it: ['Fotografo alla cerimonia', 'Servizio breve durante la cerimonia e le foto di gruppo'],
    en: ['Photographer at the ceremony', 'A short shoot during the ceremony and group photos'],
    fr: ['Photographe à la cérémonie', 'Une courte séance pendant la cérémonie et les photos de groupe'],
    es: ['Fotógrafo en la ceremonia', 'Un reportaje corto durante la ceremonia y las fotos de grupo'],
    de: ['Fotograf bei der Zeremonie', 'Kurzes Shooting während der Zeremonie und Gruppenfotos'] } },
  aperitivo: { category: 'food', low: 15, high: 25, per: 'guest', text: {
    it: ['Aperitivo rinforzato', 'In un bar o locale, con buffet e un drink a testa'],
    en: ['Hearty aperitivo', 'At a bar, with a buffet and one drink each'],
    fr: ['Apéritif dînatoire', 'Dans un bar, avec buffet et une boisson par personne'],
    es: ['Aperitivo completo', 'En un bar, con bufé y una bebida por persona'],
    de: ['Aperitivo mit Buffet', 'In einer Bar, mit Buffet und einem Getränk pro Person'] } },
  themedCake: { category: 'cake', low: 4, high: 7, per: 'guest', text: {
    it: ['Torta a tema decorata', 'Torta in pasta di zucchero o con cialda stampata'],
    en: ['Decorated themed cake', 'Fondant cake or cake with a printed wafer topper'],
    fr: ['Gâteau à thème décoré', 'Gâteau en pâte à sucre ou avec disque imprimé'],
    es: ['Tarta temática decorada', 'Tarta de fondant o con oblea impresa'],
    de: ['Dekorierte Motivtorte', 'Fondanttorte oder Torte mit gedruckter Oblate'] } },
  missalBooklet: { category: 'invites', low: 1, high: 2, per: 'guest', text: {
    it: ['Libretto della celebrazione', 'Letture e canti stampati, uno a persona'],
    en: ['Order of service booklet', 'Printed readings and hymns, one per person'],
    fr: ['Livret de célébration', 'Lectures et chants imprimés, un par personne'],
    es: ['Librito de la celebración', 'Lecturas y cantos impresos, uno por persona'],
    de: ['Programmheft der Feier', 'Gedruckte Lesungen und Lieder, eins pro Person'] } },
  vowRenewal: { category: 'ceremony', low: 150, high: 400, text: {
    it: ['Rinnovo delle promesse', 'Celebrante o piccolo allestimento per rinnovare il sì'],
    en: ['Vow renewal', 'Officiant or small set-up to say yes again'],
    fr: ['Renouvellement des vœux', 'Officiant ou petite mise en scène pour se redire oui'],
    es: ['Renovación de votos', 'Oficiante o pequeño montaje para volver a decir sí'],
    de: ['Erneuerung des Eheversprechens', 'Redner oder kleine Kulisse für ein neues Ja'] } },
  vintageCar: { category: 'transport', low: 250, high: 500, text: {
    it: ['Auto d’epoca con autista', 'Per l’arrivo o per le foto, circa 3 ore'],
    en: ['Vintage car with driver', 'For the arrival or the photos, about 3 hours'],
    fr: ['Voiture ancienne avec chauffeur', 'Pour l’arrivée ou les photos, environ 3 heures'],
    es: ['Coche clásico con conductor', 'Para la llegada o las fotos, unas 3 horas'],
    de: ['Oldtimer mit Fahrer', 'Für die Ankunft oder die Fotos, etwa 3 Stunden'] } },
  smokeCannons: { category: 'reveal', low: 30, high: 90, text: {
    it: ['Cannoni di fumo colorato', 'Fumo o coriandoli rosa o azzurri per l’annuncio'],
    en: ['Coloured smoke cannons', 'Pink or blue smoke or confetti for the reveal'],
    fr: ['Canons à fumée colorée', 'Fumée ou confettis roses ou bleus pour la révélation'],
    es: ['Cañones de humo de color', 'Humo o confeti rosa o azul para la revelación'],
    de: ['Farbrauch-Kanonen', 'Rosa oder blauer Rauch oder Konfetti für die Enthüllung'] } },
  revealBalloon: { category: 'reveal', low: 40, high: 100, text: {
    it: ['Palloncino gigante da far scoppiare', 'Pieno di coriandoli del colore giusto'],
    en: ['Giant balloon to pop', 'Filled with confetti of the right colour'],
    fr: ['Ballon géant à éclater', 'Rempli de confettis de la bonne couleur'],
    es: ['Globo gigante para explotar', 'Lleno de confeti del color correcto'],
    de: ['Riesenballon zum Platzen', 'Gefüllt mit Konfetti in der richtigen Farbe'] } },
  surpriseCake: { category: 'cake', low: 50, high: 120, text: {
    it: ['Torta con sorpresa colorata', 'Al taglio l’interno svela il colore'],
    en: ['Surprise-colour cake', 'The inside shows the colour when you cut it'],
    fr: ['Gâteau à couleur surprise', 'L’intérieur révèle la couleur à la découpe'],
    es: ['Tarta con color sorpresa', 'Al cortarla, el interior revela el color'],
    de: ['Torte mit Farbüberraschung', 'Beim Anschneiden zeigt das Innere die Farbe'] } },
  diaperCake: { category: 'decor', low: 40, high: 90, text: {
    it: ['Torta di pannolini', 'Centrotavola utile, poi regalato ai futuri genitori'],
    en: ['Nappy cake', 'A useful centrepiece, then given to the parents-to-be'],
    fr: ['Gâteau de couches', 'Un centre de table utile, offert ensuite aux futurs parents'],
    es: ['Tarta de pañales', 'Un centro de mesa útil que luego se regala a los futuros padres'],
    de: ['Windeltorte', 'Ein nützlicher Tischschmuck, danach für die werdenden Eltern'] } },
  showerGames: { category: 'activity', low: 20, high: 50, text: {
    it: ['Kit giochi stampati', 'Quiz, bingo dei regali e premi piccoli'],
    en: ['Printed games kit', 'Quiz, gift bingo and small prizes'],
    fr: ['Kit de jeux imprimés', 'Quiz, bingo des cadeaux et petits lots'],
    es: ['Kit de juegos impresos', 'Quiz, bingo de regalos y pequeños premios'],
    de: ['Gedrucktes Spiele-Set', 'Quiz, Geschenke-Bingo und kleine Preise'] } },
  miniShoot: { category: 'photo', low: 150, high: 300, text: {
    it: ['Mini servizio fotografico', 'Un’ora di foto con il pancione o con i festeggiati'],
    en: ['Mini photo shoot', 'One hour of photos of the bump or the guests of honour'],
    fr: ['Mini séance photo', 'Une heure de photos du ventre rond ou des personnes fêtées'],
    es: ['Minisesión de fotos', 'Una hora de fotos de la barriguita o de los homenajeados'],
    de: ['Mini-Fotoshooting', 'Eine Stunde Fotos vom Babybauch oder den Gefeierten'] } },
  experienceGift: { category: 'present', low: 150, high: 500, text: {
    it: ['Regalo esperienza di gruppo', 'Weekend, crociera breve o corso che desiderava da tempo'],
    en: ['Group experience gift', 'A weekend away, a short cruise or a long-wanted course'],
    fr: ['Cadeau expérience collectif', 'Un week-end, une courte croisière ou un cours tant attendu'],
    es: ['Regalo de experiencia en grupo', 'Un fin de semana, un crucero corto o un curso deseado'],
    de: ['Erlebnisgeschenk der Gruppe', 'Ein Wochenende, eine kurze Kreuzfahrt oder ein lang ersehnter Kurs'] } },
  memoryBook: { category: 'present', low: 40, high: 100, text: {
    it: ['Album con dediche', 'Libro fotografico con messaggi di colleghi e amici'],
    en: ['Memory book with messages', 'Photo book with messages from colleagues and friends'],
    fr: ['Album de dédicaces', 'Livre photo avec messages des collègues et amis'],
    es: ['Álbum con dedicatorias', 'Fotolibro con mensajes de compañeros y amigos'],
    de: ['Erinnerungsalbum', 'Fotobuch mit Botschaften von Kollegen und Freunden'] } },
  rooftopDinner: { category: 'venue', low: 150, high: 400, text: {
    it: ['Cena riservata su una terrazza', 'Tavolo appartato con vista, prenotato in anticipo'],
    en: ['Private rooftop dinner', 'A secluded table with a view, booked in advance'],
    fr: ['Dîner privé sur un rooftop', 'Une table à l’écart avec vue, réservée à l’avance'],
    es: ['Cena privada en una terraza', 'Una mesa apartada con vistas, reservada con antelación'],
    de: ['Privates Dinner auf der Dachterrasse', 'Ein ruhiger Tisch mit Aussicht, vorab reserviert'] } },
  sunsetBoat: { category: 'venue', low: 150, high: 400, text: {
    it: ['Barca al tramonto', 'Un’ora o due in barca privata con skipper'],
    en: ['Sunset boat trip', 'One or two hours on a private boat with a skipper'],
    fr: ['Bateau au coucher du soleil', 'Une ou deux heures en bateau privé avec skipper'],
    es: ['Barco al atardecer', 'Una o dos horas en barco privado con patrón'],
    de: ['Bootsfahrt bei Sonnenuntergang', 'Ein bis zwei Stunden im privaten Boot mit Skipper'] } },
  petalsCandles: { category: 'decor', low: 150, high: 500, text: {
    it: ['Allestimento con petali e candele', 'Scritta, fiori e luci preparati da un decoratore'],
    en: ['Petals and candles set-up', 'Sign, flowers and lights prepared by a decorator'],
    fr: ['Décor de pétales et bougies', 'Inscription, fleurs et lumières préparées par un décorateur'],
    es: ['Montaje con pétalos y velas', 'Letrero, flores y luces preparados por un decorador'],
    de: ['Deko mit Blütenblättern und Kerzen', 'Schriftzug, Blumen und Lichter von einer Dekorateurin'] } },
  hiddenPhotographer: { category: 'photo', low: 200, high: 500, text: {
    it: ['Fotografo nascosto', 'Scatta di nascosto il momento della domanda'],
    en: ['Hidden photographer', 'Secretly captures the moment you pop the question'],
    fr: ['Photographe caché', 'Immortalise en secret le moment de la demande'],
    es: ['Fotógrafo escondido', 'Capta en secreto el momento de la pedida'],
    de: ['Versteckter Fotograf', 'Hält heimlich den Moment des Antrags fest'] } },
  liveMusician: { category: 'music', low: 150, high: 350, text: {
    it: ['Violinista o chitarrista dal vivo', 'Suona la vostra canzone nel momento giusto'],
    en: ['Live violinist or guitarist', 'Plays your song at the right moment'],
    fr: ['Violoniste ou guitariste en live', 'Joue votre chanson au bon moment'],
    es: ['Violinista o guitarrista en directo', 'Toca vuestra canción en el momento justo'],
    de: ['Geige oder Gitarre live', 'Spielt euren Song im richtigen Moment'] } },
  ringEngraving: { category: 'ring', low: 30, high: 80, text: {
    it: ['Incisione dell’anello', 'Una data o una parola all’interno dell’anello'],
    en: ['Ring engraving', 'A date or a word inside the ring'],
    fr: ['Gravure de la bague', 'Une date ou un mot à l’intérieur de la bague'],
    es: ['Grabado del anillo', 'Una fecha o una palabra dentro del anillo'],
    de: ['Ringgravur', 'Ein Datum oder ein Wort innen im Ring'] } },
  teamBuilding: { category: 'activity', low: 30, high: 80, per: 'guest', text: {
    it: ['Attività di team building', 'Cooking class, caccia al tesoro o laboratorio di gruppo'],
    en: ['Team-building activity', 'Cooking class, treasure hunt or group workshop'],
    fr: ['Activité de team building', 'Cours de cuisine, chasse au trésor ou atelier de groupe'],
    es: ['Actividad de team building', 'Clase de cocina, búsqueda del tesoro o taller en grupo'],
    de: ['Teambuilding-Aktivität', 'Kochkurs, Schnitzeljagd oder Gruppenworkshop'] } },
  streaming: { category: 'audio', low: 500, high: 1500, text: {
    it: ['Diretta streaming', 'Regia e collegamento per chi segue da remoto'],
    en: ['Live streaming', 'Production and connection for remote viewers'],
    fr: ['Diffusion en direct', 'Régie et connexion pour le public à distance'],
    es: ['Retransmisión en directo', 'Realización y conexión para quien sigue a distancia'],
    de: ['Livestream', 'Regie und Übertragung für Zuschauer aus der Ferne'] } },
  welcomeKit: { category: 'materials', low: 10, high: 25, per: 'guest', text: {
    it: ['Kit di benvenuto', 'Borsa con gadget, borraccia e programma stampato'],
    en: ['Welcome kit', 'Bag with branded items, water bottle and printed programme'],
    fr: ['Kit de bienvenue', 'Sac avec goodies, gourde et programme imprimé'],
    es: ['Kit de bienvenida', 'Bolsa con regalos, botella y programa impreso'],
    de: ['Willkommenspaket', 'Tasche mit Goodies, Trinkflasche und gedrucktem Programm'] } },
  coffeeBreak: { category: 'food', low: 5, high: 9, per: 'guest', text: {
    it: ['Coffee break', 'Caffè, succhi e dolci a metà mattina o pomeriggio'],
    en: ['Coffee break', 'Coffee, juices and pastries mid-morning or mid-afternoon'],
    fr: ['Pause-café', 'Café, jus et viennoiseries en milieu de matinée ou d’après-midi'],
    es: ['Pausa café', 'Café, zumos y bollería a media mañana o media tarde'],
    de: ['Kaffeepause', 'Kaffee, Säfte und Gebäck am Vor- oder Nachmittag'] } },
  shuttle: { category: 'transport', low: 300, high: 700, text: {
    it: ['Navetta per gli ospiti', 'Bus da stazione o parcheggio al luogo dell’evento'],
    en: ['Guest shuttle', 'Coach from the station or car park to the venue'],
    fr: ['Navette pour les invités', 'Car depuis la gare ou le parking jusqu’au lieu'],
    es: ['Lanzadera para invitados', 'Autobús desde la estación o el aparcamiento al lugar'],
    de: ['Shuttle für Gäste', 'Bus vom Bahnhof oder Parkplatz zum Veranstaltungsort'] } },
  djLights: { category: 'music', low: 600, high: 1500, text: {
    it: ['DJ con luci e animatore', 'Serata completa con vocalist e giochi di luce'],
    en: ['DJ with lights and MC', 'A full evening with a host and light show'],
    fr: ['DJ avec lumières et animateur', 'Une soirée complète avec animateur et jeux de lumière'],
    es: ['DJ con luces y animador', 'Una noche completa con animador y juego de luces'],
    de: ['DJ mit Licht und Moderator', 'Ein ganzer Abend mit Moderation und Lichtshow'] } },
  ledDancefloor: { category: 'decor', low: 400, high: 1000, text: {
    it: ['Pista da ballo luminosa', 'Pavimento LED a noleggio con montaggio'],
    en: ['Light-up dance floor', 'LED floor hire with set-up'],
    fr: ['Piste de danse lumineuse', 'Location d’un sol LED avec montage'],
    es: ['Pista de baile iluminada', 'Alquiler de suelo LED con montaje'],
    de: ['Leuchtende Tanzfläche', 'LED-Boden zur Miete mit Aufbau'] } },
  waltzLessons: { category: 'music', low: 200, high: 500, text: {
    it: ['Lezioni per il primo ballo', 'Coreografo per il valzer con la famiglia e la corte'],
    en: ['First dance lessons', 'A choreographer for the waltz with family and court'],
    fr: ['Cours pour la première danse', 'Un chorégraphe pour la valse avec la famille et la cour'],
    es: ['Clases para el primer baile', 'Un coreógrafo para el vals con la familia y la corte'],
    de: ['Unterricht für den ersten Tanz', 'Eine Choreografin für den Walzer mit Familie und Hofstaat'] } },
  silentAuction: { category: 'program', low: 100, high: 300, text: {
    it: ['Asta silenziosa', 'Schede, cavalletti e premi donati da sponsor'],
    en: ['Silent auction', 'Bid sheets, easels and prizes donated by sponsors'],
    fr: ['Enchère silencieuse', 'Fiches, chevalets et lots offerts par des sponsors'],
    es: ['Subasta silenciosa', 'Hojas de puja, atriles y premios donados por patrocinadores'],
    de: ['Stille Auktion', 'Gebotsbögen, Staffeleien und Preise von Sponsoren'] } },
  liveBand: { category: 'program', low: 800, high: 2000, text: {
    it: ['Band dal vivo', 'Gruppo con impianto per 2-3 ore'],
    en: ['Live band', 'A band with sound system for 2-3 hours'],
    fr: ['Groupe live', 'Un groupe avec sono pendant 2 à 3 heures'],
    es: ['Banda en directo', 'Un grupo con equipo de sonido durante 2-3 horas'],
    de: ['Live-Band', 'Eine Band mit Anlage für 2-3 Stunden'] } },
  ledWall: { category: 'audio', low: 800, high: 2500, text: {
    it: ['Ledwall', 'Schermo LED per video, sponsor e diretta del palco'],
    en: ['LED wall', 'LED screen for videos, sponsors and live stage feed'],
    fr: ['Mur LED', 'Écran LED pour vidéos, sponsors et direct de la scène'],
    es: ['Pantalla LED', 'Pantalla para vídeos, patrocinadores y directo del escenario'],
    de: ['LED-Wand', 'LED-Bildschirm für Videos, Sponsoren und Bühnenbilder live'] } },
  centrepieces: { category: 'decor', low: 3, high: 6, per: 'guest', text: {
    it: ['Centrotavola floreali', 'Fiori di stagione e candele su ogni tavolo'],
    en: ['Floral centrepieces', 'Seasonal flowers and candles on every table'],
    fr: ['Centres de table fleuris', 'Fleurs de saison et bougies sur chaque table'],
    es: ['Centros de mesa florales', 'Flores de temporada y velas en cada mesa'],
    de: ['Blumige Tischdeko', 'Saisonblumen und Kerzen auf jedem Tisch'] } },
  printedProgramme: { category: 'invites', low: 1, high: 3, per: 'guest', text: {
    it: ['Programma stampato', 'Menu, ospiti e cause sostenute, uno per posto'],
    en: ['Printed programme', 'Menu, speakers and causes supported, one per seat'],
    fr: ['Programme imprimé', 'Menu, intervenants et causes soutenues, un par place'],
    es: ['Programa impreso', 'Menú, ponentes y causas apoyadas, uno por asiento'],
    de: ['Gedrucktes Programm', 'Menü, Redner und unterstützte Zwecke, eins pro Platz'] } },
  guestDj: { category: 'music', low: 300, high: 1500, text: {
    it: ['DJ ospite', 'Un nome conosciuto in zona per richiamare pubblico'],
    en: ['Guest DJ', 'A locally known name to draw a crowd'],
    fr: ['DJ invité', 'Un nom connu localement pour attirer du public'],
    es: ['DJ invitado', 'Un nombre conocido en la zona para atraer público'],
    de: ['Gast-DJ', 'Ein lokal bekannter Name, der Publikum anzieht'] } },
  co2Effects: { category: 'audio', low: 200, high: 600, text: {
    it: ['Effetti CO2 e coriandoli', 'Sparacoriandoli e getti freddi per il momento clou'],
    en: ['CO2 and confetti effects', 'Confetti cannons and cold jets for the peak moment'],
    fr: ['Effets CO2 et confettis', 'Canons à confettis et jets froids pour le temps fort'],
    es: ['Efectos de CO2 y confeti', 'Cañones de confeti y chorros fríos para el momento cumbre'],
    de: ['CO2- und Konfetti-Effekte', 'Konfettikanonen und Kaltnebel für den Höhepunkt'] } },
  themeNight: { category: 'decor', low: 100, high: 300, text: {
    it: ['Serata a tema', 'Luci UV, gadget fluo o dress code anni ’90'],
    en: ['Theme night', 'UV lights, glow items or a ’90s dress code'],
    fr: ['Soirée à thème', 'Lumières UV, accessoires fluo ou dress code années 90'],
    es: ['Noche temática', 'Luces UV, accesorios fluorescentes o dress code de los 90'],
    de: ['Mottoparty', 'UV-Licht, Leucht-Gadgets oder 90er-Dresscode'] } },
  socialAds: { category: 'promotion', low: 100, high: 500, text: {
    it: ['Sponsorizzate sui social', 'Post e storie a pagamento su Instagram e Facebook in zona'],
    en: ['Social media ads', 'Paid posts and stories on Instagram and Facebook in the area'],
    fr: ['Publicités sur les réseaux', 'Publications et stories sponsorisées sur Instagram et Facebook'],
    es: ['Anuncios en redes', 'Publicaciones e historias de pago en Instagram y Facebook en la zona'],
    de: ['Social-Media-Werbung', 'Bezahlte Posts und Storys auf Instagram und Facebook in der Region'] } },
  welcomeShot: { category: 'drinks', low: 1, high: 2, per: 'guest', text: {
    it: ['Shot di benvenuto', 'Un drink all’ingresso per far partire la serata'],
    en: ['Welcome shot', 'A drink at the door to get the night going'],
    fr: ['Shot de bienvenue', 'Un verre à l’entrée pour lancer la soirée'],
    es: ['Chupito de bienvenida', 'Una bebida en la entrada para arrancar la noche'],
    de: ['Willkommens-Shot', 'Ein Drink am Eingang, damit der Abend startet'] } },
  reusableCups: { category: 'utilities', low: 0.5, high: 1, per: 'guest', text: {
    it: ['Bicchieri riutilizzabili', 'Con cauzione: meno rifiuti e più pulizia'],
    en: ['Reusable cups', 'With a deposit: less waste and a cleaner site'],
    fr: ['Gobelets réutilisables', 'Avec consigne : moins de déchets, site plus propre'],
    es: ['Vasos reutilizables', 'Con fianza: menos residuos y más limpieza'],
    de: ['Mehrwegbecher', 'Mit Pfand: weniger Müll und ein saubereres Gelände'] } },
  signage: { category: 'promotion', low: 200, high: 800, text: {
    it: ['Segnaletica e mappa', 'Cartelli, striscioni e mappa con QR code'],
    en: ['Signage and map', 'Signs, banners and a map with a QR code'],
    fr: ['Signalétique et plan', 'Panneaux, banderoles et plan avec QR code'],
    es: ['Señalización y mapa', 'Carteles, pancartas y mapa con código QR'],
    de: ['Beschilderung und Plan', 'Schilder, Banner und Lageplan mit QR-Code'] } },
  workshops: { category: 'program', low: 500, high: 2000, text: {
    it: ['Laboratori e dimostrazioni', 'Showcooking, artigiani al lavoro o workshop per famiglie'],
    en: ['Workshops and demos', 'Cooking shows, artisans at work or family workshops'],
    fr: ['Ateliers et démonstrations', 'Showcooking, artisans à l’œuvre ou ateliers en famille'],
    es: ['Talleres y demostraciones', 'Showcooking, artesanos trabajando o talleres en familia'],
    de: ['Workshops und Vorführungen', 'Showkochen, Handwerk live oder Familienworkshops'] } },
  falconry: { category: 'animals', low: 500, high: 1500, text: {
    it: ['Spettacolo di falconeria', 'Falconieri con rapaci in volo e spiegazioni'],
    en: ['Falconry show', 'Falconers with birds of prey in flight and explanations'],
    fr: ['Spectacle de fauconnerie', 'Fauconniers avec rapaces en vol et explications'],
    es: ['Exhibición de cetrería', 'Cetreros con aves rapaces en vuelo y explicaciones'],
    de: ['Falknerei-Vorführung', 'Falkner mit Greifvögeln im Flug und Erklärungen'] } },
  flagWavers: { category: 'costumes', low: 800, high: 2500, text: {
    it: ['Sbandieratori e tamburini', 'Gruppo storico in costume per il corteo'],
    en: ['Flag wavers and drummers', 'A historical group in costume for the parade'],
    fr: ['Lanceurs de drapeaux et tambours', 'Un groupe historique en costume pour le cortège'],
    es: ['Abanderados y tambores', 'Un grupo histórico vestido de época para el desfile'],
    de: ['Fahnenschwinger und Trommler', 'Eine historische Gruppe in Kostüm für den Umzug'] } },
  historicFood: { category: 'food', low: 8, high: 15, per: 'guest', text: {
    it: ['Taverna con piatti d’epoca', 'Menu storico per figuranti e volontari'],
    en: ['Period tavern', 'A historical menu for performers and volunteers'],
    fr: ['Taverne d’époque', 'Un menu historique pour figurants et bénévoles'],
    es: ['Taberna de época', 'Un menú histórico para figurantes y voluntarios'],
    de: ['Historische Taverne', 'Ein historisches Menü für Darsteller und Freiwillige'] } },
  fireworksShow: { category: 'fireworks', low: 2000, high: 6000, text: {
    it: ['Spettacolo pirotecnico', 'Fuochi di 8-12 minuti con ditta autorizzata'],
    en: ['Fireworks display', 'An 8-12 minute show by a licensed company'],
    fr: ['Spectacle pyrotechnique', 'Un feu de 8 à 12 minutes par une entreprise agréée'],
    es: ['Espectáculo pirotécnico', 'Fuegos de 8-12 minutos con empresa autorizada'],
    de: ['Feuerwerk', 'Eine 8-12-minütige Show von einer zugelassenen Firma'] } },
  headliner: { category: 'speakers', low: 800, high: 3000, text: {
    it: ['Ospite in piazza', 'Comico, cantante o volto noto per la serata'],
    en: ['Star guest in the square', 'A comedian, singer or well-known face for the night'],
    fr: ['Invité vedette sur la place', 'Humoriste, chanteur ou visage connu pour la soirée'],
    es: ['Invitado en la plaza', 'Humorista, cantante o cara conocida para la noche'],
    de: ['Stargast auf dem Platz', 'Comedian, Sänger oder bekanntes Gesicht für den Abend'] } },
  streetEntertainers: { category: 'staff', low: 300, high: 800, text: {
    it: ['Animazione in piazza per famiglie', 'Trampolieri, bolle giganti e giochi di strada'],
    en: ['Street entertainment for families', 'Stilt walkers, giant bubbles and street games'],
    fr: ['Animation de rue pour les familles', 'Échassiers, bulles géantes et jeux de rue'],
    es: ['Animación callejera para familias', 'Zancudos, pompas gigantes y juegos de calle'],
    de: ['Straßenunterhaltung für Familien', 'Stelzenläufer, Riesenseifenblasen und Straßenspiele'] } },
  compostableDishes: { category: 'utilities', low: 0.3, high: 0.8, per: 'guest', text: {
    it: ['Piatti e posate compostabili', 'Si buttano nell’umido insieme agli avanzi'],
    en: ['Compostable plates and cutlery', 'They go in the food waste with the leftovers'],
    fr: ['Vaisselle compostable', 'Elle va aux biodéchets avec les restes'],
    es: ['Platos y cubiertos compostables', 'Van al orgánico junto con las sobras'],
    de: ['Kompostierbares Geschirr', 'Kommt mit den Resten in den Biomüll'] } },
} satisfies Record<string, IdeaData>;
export type IdeaKey = keyof typeof pool;

/**
 * Ideas per event, in the order shown. An entry may name another guided category of the
 * event when the idea's own category is not one of its expense categories.
 */
type Entry = IdeaKey | readonly [IdeaKey, string];
const party: Entry[] = ['photoBooth', 'balloonArch', 'karaokeDj', 'cocktailBar', 'dessertTable', 'sparklers', 'audioGuestbook', 'caricaturist'];
const prewedding: Entry[] = ['boatTour', 'escapeRoom', 'spaDay', 'partyBus', 'matchingTshirts', 'privateChef', 'holidayHouse', ['wineTasting', 'activity']];
const ideasByEvent: Record<ExampleEventType, readonly Entry[]> = {
  wedding: ['flowerBar', 'audioGuestbook', 'personalisedSong', 'sparklers', 'confettata', 'charityFavours', 'foodTruck', 'photoBooth', 'vintageCar', ['projector', 'music']],
  baptism: [['charityFavours', 'gifts'], ['dessertTable', 'cake'], ['balloonArch', 'decor'], ['ceremonyPhotos', 'photo'], ['missalBooklet', 'invites'], ['confettata', 'gifts']],
  eighteenth: [...party, ['projector', 'music'], ['neonSign', 'decor']],
  birthday: [...party, 'kidsEntertainer', 'bouncyCastle'],
  fifty: [...party, 'projector', 'personalisedSong'],
  'bachelor-party': prewedding,
  'bachelorette-party': prewedding,
  graduation: ['laurelWreath', 'papyrusPrint', 'ceremonyPhotos', 'aperitivo', ['dessertTable', 'cake'], ['photoBooth', 'photo'], ['karaokeDj', 'music'], ['welcomeSign', 'invites']],
  communion: [['charityFavours', 'gifts'], 'kidsEntertainer', 'bouncyCastle', ['themedCake', 'cake'], ['balloonArch', 'decor'], ['ceremonyPhotos', 'photo'], ['confettata', 'gifts'], ['welcomeSign', 'invites']],
  confirmation: [['charityFavours', 'gifts'], ['ceremonyPhotos', 'photo'], ['missalBooklet', 'invites'], ['themedCake', 'cake'], ['photoBooth', 'photo'], ['balloonArch', 'decor'], ['confettata', 'gifts']],
  anniversary: ['vowRenewal', 'vintageCar', ['projector', 'music'], 'personalisedSong', ['sparklers', 'decor'], ['photoBooth', 'photo'], ['centrepieces', 'decor'], ['audioGuestbook', 'photo']],
  'gender-reveal': ['smokeCannons', 'revealBalloon', 'surpriseCake', ['balloonArch', 'decor'], ['dessertTable', 'cake'], ['miniShoot', 'photo'], ['personalisedFavours', 'favors']],
  'baby-shower': ['diaperCake', 'showerGames', ['miniShoot', 'photo'], ['dessertTable', 'cake'], ['balloonArch', 'decor'], ['flowerBar', 'activity'], ['personalisedFavours', 'favors']],
  retirement: ['experienceGift', 'memoryBook', ['aperitivo', 'food'], ['projector', 'music'], ['caricaturist', 'music'], ['karaokeDj', 'music'], ['photoBooth', 'photo']],
  'engagement-party': [['cocktailBar', 'drinks'], ['photoBooth', 'photo'], ['flowerBar', 'decor'], ['neonSign', 'decor'], ['sparklers', 'decor'], ['karaokeDj', 'music'], ['foodTruck', 'food'], ['audioGuestbook', 'photo']],
  proposal: ['rooftopDinner', 'sunsetBoat', 'petalsCandles', 'hiddenPhotographer', 'liveMusician', 'ringEngraving', 'vintageCar'],
  corporate: ['teamBuilding', 'streaming', 'welcomeKit', 'coffeeBreak', 'shuttle', ['photoBooth', 'activity'], ['caricaturist', 'activity'], ['foodTruck', 'food']],
  'bar-mitzvah': ['djLights', 'ledDancefloor', ['photoBooth', 'photo'], ['videographer', 'photo'], ['dessertTable', 'cake'], ['sparklers', 'decor'], ['personalisedFavours', 'gifts'], ['welcomeSign', 'invites']],
  quinceanera: ['waltzLessons', 'djLights', 'ledDancefloor', ['photoBooth', 'photo'], ['videographer', 'photo'], ['dessertTable', 'cake'], ['sparklers', 'decor'], ['personalisedFavours', 'gifts']],
  'charity-gala': ['silentAuction', 'liveBand', 'ledWall', 'centrepieces', 'printedProgramme', ['cocktailBar', 'drinks'], ['photoBooth', 'program'], ['streaming', 'audio']],
  'club-night': ['guestDj', 'co2Effects', 'themeNight', 'socialAds', 'welcomeShot', ['ledWall', 'audio'], ['partyBus', 'transport']],
  concert: [['ledWall', 'audio'], ['socialAds', 'promotion'], ['reusableCups', 'utilities'], ['streaming', 'audio'], ['signage', 'promotion'], ['shuttle', 'transport']],
  fair: ['workshops', 'signage', 'reusableCups', ['socialAds', 'promotion'], ['liveBand', 'program'], ['ledWall', 'audio']],
  'historical-reenactment': ['falconry', 'flagWavers', 'historicFood', ['socialAds', 'promotion'], ['signage', 'promotion'], ['shuttle', 'transport']],
  'municipal-event': ['fireworksShow', 'headliner', 'streetEntertainers', ['ledWall', 'audio'], ['socialAds', 'promotion'], ['streaming', 'audio']],
  'food-festival': ['reusableCups', 'compostableDishes', ['liveBand', 'music'], ['fireworksShow', 'fireworks'], ['socialAds', 'promotion'], ['signage', 'promotion']],
  'friends-trip': ['holidayHouse', ['vanRental', 'transport'], 'boatTour', 'clubTable', 'travelInsurance', ['privateChef', 'meal'], 'wineTasting'],
};

export type PricedIdea = { key: IdeaKey; category: string; title: string; note: string; currency: string; perGuest: boolean; unitLow: number; unitHigh: number; people: number; low: number; high: number; suggested: number };

/** Two significant figures, keeping cents below 10 (a 0.50 cup stays 0.50). */
function nice(value: number) {
  return value >= 10 ? roundNice(value) : Math.round(value * 100) / 100;
}
/**
 * Ideas of an event with prices in the currency of the event's country.
 * `people` multiplies per-person prices; with no people yet the example budget's size is used.
 */
export function ideasFor(type: ExampleEventType, country: string | null | undefined, locale: string, people = 0): PricedIdea[] {
  const code = (country || '').toUpperCase();
  const key: ExampleCountry = isExampleCountry(code) ? code : 'IT';
  const { currency, priceLevel, perEuro } = exampleCountries[key];
  const lang = (['it', 'en', 'fr', 'es', 'de'].includes(locale) ? locale : 'it') as CelebrationLocale;
  const size = people > 0 ? people : exampleBudget(type, key).guests;
  return ideasByEvent[type].map(entry => {
    const [ideaKey, category] = typeof entry === 'string' ? [entry, pool[entry].category] : entry;
    const idea: IdeaData = pool[ideaKey];
    const unitLow = nice(idea.low * priceLevel * perEuro), unitHigh = nice(idea.high * priceLevel * perEuro);
    const perGuest = idea.per === 'guest', n = perGuest ? size : 1;
    const low = nice(unitLow * n), high = nice(unitHigh * n);
    const [title, note] = idea.text[lang];
    return { key: ideaKey, category, title, note, currency, perGuest, unitLow, unitHigh, people: n, low, high, suggested: nice((low + high) / 2) };
  });
}
/** Every idea key used by an event (tests). */
export function ideaKeys(type: ExampleEventType): IdeaKey[] {
  return ideasByEvent[type].map(entry => typeof entry === 'string' ? entry : entry[0]);
}
