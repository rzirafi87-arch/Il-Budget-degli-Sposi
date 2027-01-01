import type { CelebrationLocale, CelebrationPlan, CelebrationType } from './model';

/**
 * Photographs of docs/eventi/materiali_20261223/eventi/<type>/immagini/manifest.json
 * (AI-generated, already in public/images/events). Three scenes per event, in the order of
 * the event's formats; the first communion scene (the celebration) has no format of its own.
 * Birthday and fifty photographs were added on 27 Dec 2026 (home, restaurant, hall).
 * Trip with friends photographs were added on 1 Jan 2027 (day trip, weekend, holiday).
 */
export type CelebrationImage = { scenario: CelebrationPlan['scenario']; wide: string; mobile: string; width: number; height: number; alt: Record<CelebrationLocale, string> };
export const celebrationImages: Partial<Record<CelebrationType, readonly CelebrationImage[]>> = {
 "graduation": [
  {
   "scenario": "toast",
   "wide": "/images/events/graduation/graduation-1-wide.webp",
   "mobile": "/images/events/graduation/graduation-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici alzano i calici vicino all’università.",
    "en": "Friends raise their glasses near the university.",
    "fr": "Des amis lèvent leur verre près de l’université.",
    "es": "Amigos brindan cerca de la universidad.",
    "de": "Freunde stoßen nahe der Universität an."
   }
  },
  {
   "scenario": "dinner",
   "wide": "/images/events/graduation/graduation-2-wide.webp",
   "mobile": "/images/events/graduation/graduation-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Familiari e amici a cena intorno a una tavola apparecchiata.",
    "en": "Family and friends at dinner around a set table.",
    "fr": "Des proches dînent autour d’une table dressée.",
    "es": "Familiares y amigos cenan alrededor de una mesa preparada.",
    "de": "Familie und Freunde essen an einem gedeckten Tisch."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/graduation/graduation-3-wide.webp",
   "mobile": "/images/events/graduation/graduation-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici conversano accanto al buffet in un locale.",
    "en": "Friends talk beside a buffet at a venue.",
    "fr": "Des amis discutent près d’un buffet dans un établissement.",
    "es": "Amigos conversan junto al bufé en un local.",
    "de": "Freunde unterhalten sich neben einem Buffet."
   }
  }
 ],
 "communion": [
  {
   "scenario": "undecided",
   "wide": "/images/events/communion/communion-1-wide.webp",
   "mobile": "/images/events/communion/communion-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Ingresso di una chiesa con porta aperta e luce del mattino.",
    "en": "A church entrance with an open door in morning light.",
    "fr": "Entrée d’une église, porte ouverte dans la lumière du matin.",
    "es": "Entrada de una iglesia con la puerta abierta y luz de la mañana.",
    "de": "Kircheneingang mit offener Tür im Morgenlicht."
   }
  },
  {
   "scenario": "home",
   "wide": "/images/events/communion/communion-2-wide.webp",
   "mobile": "/images/events/communion/communion-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Tavola di casa con fiori chiari e piatti per bambini.",
    "en": "A table at home with pale flowers and children’s plates.",
    "fr": "Table à la maison avec des fleurs claires et des assiettes pour enfants.",
    "es": "Mesa en casa con flores claras y platos infantiles.",
    "de": "Gedeckter Tisch zu Hause mit hellen Blumen und Kindertellern."
   }
  },
  {
   "scenario": "restaurant",
   "wide": "/images/events/communion/communion-3-wide.webp",
   "mobile": "/images/events/communion/communion-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Due tavolate nella stessa sala con un tavolo per la torta.",
    "en": "Two long tables in one room with a cake table.",
    "fr": "Deux grandes tables dans une salle avec une table pour le gâteau.",
    "es": "Dos mesas largas en un salón con una mesa para la tarta.",
    "de": "Zwei Tafeln in einem Raum mit einem Tisch für die Torte."
   }
  }
 ],
 "confirmation": [
  {
   "scenario": "ceremony",
   "wide": "/images/events/confirmation/confirmation-1-wide.webp",
   "mobile": "/images/events/confirmation/confirmation-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una persona adulta con chi la accompagna all’ingresso di una chiesa.",
    "en": "An adult with a companion at a church entrance.",
    "fr": "Une personne adulte et son accompagnant à l’entrée d’une église.",
    "es": "Una persona adulta con su acompañante a la entrada de una iglesia.",
    "de": "Eine erwachsene Person mit Begleitung am Eingang einer Kirche."
   }
  },
  {
   "scenario": "lunch",
   "wide": "/images/events/confirmation/confirmation-2-wide.webp",
   "mobile": "/images/events/confirmation/confirmation-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Tavola da pranzo con piatti chiari e rami d’ulivo.",
    "en": "A lunch table with pale plates and olive branches.",
    "fr": "Table de déjeuner avec des assiettes claires et des rameaux d’olivier.",
    "es": "Mesa para comer con platos claros y ramas de olivo.",
    "de": "Gedeckter Mittagstisch mit hellen Tellern und Olivenzweigen."
   }
  },
  {
   "scenario": "aperitif",
   "wide": "/images/events/confirmation/confirmation-3-wide.webp",
   "mobile": "/images/events/confirmation/confirmation-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Tavolo in cortile con stuzzichini, caraffe e bicchieri.",
    "en": "A courtyard table with snacks, jugs and glasses.",
    "fr": "Table dans une cour avec amuse-bouches, carafes et verres.",
    "es": "Mesa en un patio con aperitivos, jarras y vasos.",
    "de": "Tisch im Hof mit Häppchen, Krügen und Gläsern."
   }
  }
 ],
 "anniversary": [
  {
   "scenario": "dinner",
   "wide": "/images/events/anniversary/anniversary-1-wide.webp",
   "mobile": "/images/events/anniversary/anniversary-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Due persone a un tavolo apparecchiato per cena.",
    "en": "Two people at a table set for dinner.",
    "fr": "Deux personnes à une table dressée pour le dîner.",
    "es": "Dos personas en una mesa preparada para cenar.",
    "de": "Zwei Personen an einem für das Abendessen gedeckten Tisch."
   }
  },
  {
   "scenario": "family",
   "wide": "/images/events/anniversary/anniversary-2-wide.webp",
   "mobile": "/images/events/anniversary/anniversary-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Familiari di età diverse riuniti intorno a una tavola.",
    "en": "Family members of different ages gathered around a table.",
    "fr": "Une famille de plusieurs générations réunie autour d’une table.",
    "es": "Familiares de distintas edades reunidos alrededor de una mesa.",
    "de": "Familienmitglieder verschiedener Generationen an einem Tisch."
   }
  },
  {
   "scenario": "vows",
   "wide": "/images/events/anniversary/anniversary-3-wide.webp",
   "mobile": "/images/events/anniversary/anniversary-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una coppia si tiene per mano durante un momento raccolto.",
    "en": "A couple hold hands during a quiet moment.",
    "fr": "Un couple se tient la main dans un moment intime.",
    "es": "Una pareja se coge de la mano durante un momento íntimo.",
    "de": "Ein Paar hält sich in einem ruhigen Moment an den Händen."
   }
  }
 ],
 "bachelor-party": [
  {
   "scenario": "restaurant",
   "wide": "/images/events/bachelor-party/bachelor-party-1-wide.webp",
   "mobile": "/images/events/bachelor-party/bachelor-party-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Un futuro sposo adulto cena con un piccolo gruppo di amici.",
    "en": "An adult groom-to-be shares dinner with a small group of friends.",
    "fr": "Un futur marié adulte dîne avec un petit groupe de proches.",
    "es": "Un futuro esposo adulto cena con un pequeño grupo de amistades.",
    "de": "Ein erwachsener Bräutigam in spe isst mit einer kleinen Freundesgruppe."
   }
  },
  {
   "scenario": "day-out",
   "wide": "/images/events/bachelor-party/bachelor-party-2-wide.webp",
   "mobile": "/images/events/bachelor-party/bachelor-party-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici adulti camminano lungo un tranquillo sentiero vicino al lago.",
    "en": "Adult friends walk along a quiet lakeside path.",
    "fr": "Des amis adultes marchent sur un chemin calme au bord d’un lac.",
    "es": "Amistades adultas pasean por un sendero tranquilo junto al lago.",
    "de": "Erwachsene Freunde gehen auf einem ruhigen Weg am See spazieren."
   }
  },
  {
   "scenario": "weekend",
   "wide": "/images/events/bachelor-party/bachelor-party-3-wide.webp",
   "mobile": "/images/events/bachelor-party/bachelor-party-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici adulti con piccoli bagagli arrivano nel cortile di una casa per ospiti.",
    "en": "Adult friends with small travel bags arrive in a guesthouse courtyard.",
    "fr": "Des amis adultes avec de petits bagages arrivent dans la cour d’une maison d’hôtes.",
    "es": "Amistades adultas con bolsas pequeñas llegan al patio de una casa de huéspedes.",
    "de": "Erwachsene Freunde mit kleinen Reisetaschen kommen im Hof eines Gästehauses an."
   }
  }
 ],
 "bachelorette-party": [
  {
   "scenario": "restaurant",
   "wide": "/images/events/bachelorette-party/bachelorette-party-1-wide.webp",
   "mobile": "/images/events/bachelorette-party/bachelorette-party-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una futura sposa adulta cena con un piccolo gruppo di amici.",
    "en": "An adult bride-to-be shares dinner with a small group of friends.",
    "fr": "Une future mariée adulte dîne avec un petit groupe de proches.",
    "es": "Una futura esposa adulta cena con un pequeño grupo de amistades.",
    "de": "Eine erwachsene Braut in spe isst mit einer kleinen Freundesgruppe."
   }
  },
  {
   "scenario": "day-out",
   "wide": "/images/events/bachelorette-party/bachelorette-party-2-wide.webp",
   "mobile": "/images/events/bachelorette-party/bachelorette-party-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici adulti conversano sulla terrazza di un caffè al sole.",
    "en": "Adult friends talk on a sunny café terrace.",
    "fr": "Des amis adultes discutent sur la terrasse ensoleillée d’un café.",
    "es": "Amistades adultas conversan en la terraza soleada de un café.",
    "de": "Erwachsene Freunde unterhalten sich auf einer sonnigen Caféterrasse."
   }
  },
  {
   "scenario": "weekend",
   "wide": "/images/events/bachelorette-party/bachelorette-party-3-wide.webp",
   "mobile": "/images/events/bachelorette-party/bachelorette-party-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici adulti con borse da viaggio si ritrovano nel giardino di una casa per ospiti.",
    "en": "Adult friends with overnight bags gather in a guesthouse garden.",
    "fr": "Des amis adultes avec des sacs de voyage se retrouvent dans le jardin d’une maison d’hôtes.",
    "es": "Amistades adultas con bolsas de viaje se reúnen en el jardín de una casa de huéspedes.",
    "de": "Erwachsene Freunde mit Reisetaschen treffen sich im Garten eines Gästehauses."
   }
  }
 ],
 "gender-reveal": [
  {
   "scenario": "home",
   "wide": "/images/events/gender-reveal/gender-reveal-1-wide.webp",
   "mobile": "/images/events/gender-reveal/gender-reveal-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una busta chiusa su un tavolo con piccoli dolci.",
    "en": "A sealed envelope on a table with small cakes.",
    "fr": "Une enveloppe fermée sur une table avec des petits gâteaux.",
    "es": "Un sobre cerrado en una mesa con pequeños dulces.",
    "de": "Ein verschlossener Umschlag auf einem Tisch mit kleinen Kuchen."
   }
  },
  {
   "scenario": "day-out",
   "wide": "/images/events/gender-reveal/gender-reveal-2-wide.webp",
   "mobile": "/images/events/gender-reveal/gender-reveal-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Un tavolo da merenda in un giardino.",
    "en": "A snack table in a garden.",
    "fr": "Une table de goûter dans un jardin.",
    "es": "Una mesa de merienda en un jardín.",
    "de": "Ein Tisch mit Gebäck in einem Garten."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/gender-reveal/gender-reveal-3-wide.webp",
   "mobile": "/images/events/gender-reveal/gender-reveal-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Un piccolo gruppo attorno a una torta ancora intera.",
    "en": "A small group around an uncut cake.",
    "fr": "Un petit groupe autour d’un gâteau entier.",
    "es": "Un pequeño grupo alrededor de una tarta sin cortar.",
    "de": "Eine kleine Gruppe um eine noch unangeschnittene Torte."
   }
  }
 ],
 "baby-shower": [
  {
   "scenario": "home",
   "wide": "/images/events/baby-shower/baby-shower-1-wide.webp",
   "mobile": "/images/events/baby-shower/baby-shower-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Tavola di casa con piccoli dolci e decorazioni di carta.",
    "en": "A table at home with small cakes and paper decorations.",
    "fr": "Table à la maison avec petits gâteaux et décorations en papier.",
    "es": "Mesa en casa con pequeños dulces y adornos de papel.",
    "de": "Tisch zu Hause mit kleinen Kuchen und Papierdekoration."
   }
  },
  {
   "scenario": "lunch",
   "wide": "/images/events/baby-shower/baby-shower-2-wide.webp",
   "mobile": "/images/events/baby-shower/baby-shower-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Un gruppo di amici seduto a un tavolo da brunch.",
    "en": "A group of friends seated at a brunch table.",
    "fr": "Un groupe d’amis assis autour d’un brunch.",
    "es": "Un grupo de amigos sentado a una mesa de brunch.",
    "de": "Eine Gruppe von Freunden beim Brunch."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/baby-shower/baby-shower-3-wide.webp",
   "mobile": "/images/events/baby-shower/baby-shower-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Sala luminosa con tavolo dolci e spazio per sedersi.",
    "en": "A bright room with a dessert table and seating.",
    "fr": "Salle lumineuse avec table de desserts et places assises.",
    "es": "Sala luminosa con mesa de dulces y asientos.",
    "de": "Heller Raum mit Desserttisch und Sitzgelegenheiten."
   }
  }
 ],
 "retirement": [
  {
   "scenario": "aperitif",
   "wide": "/images/events/retirement/retirement-1-wide.webp",
   "mobile": "/images/events/retirement/retirement-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Colleghi riuniti per un piccolo saluto in ufficio.",
    "en": "Colleagues gathered for a small farewell at the office.",
    "fr": "Des collègues réunis pour un départ au bureau.",
    "es": "Compañeros reunidos para una despedida en la oficina.",
    "de": "Kollegen bei einem kleinen Abschied im Büro."
   }
  },
  {
   "scenario": "dinner",
   "wide": "/images/events/retirement/retirement-2-wide.webp",
   "mobile": "/images/events/retirement/retirement-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Persone intorno a un tavolo durante un saluto.",
    "en": "People around a table during a farewell.",
    "fr": "Des personnes réunies autour d’une table pour un départ.",
    "es": "Personas alrededor de una mesa durante una despedida.",
    "de": "Menschen an einem Tisch bei einer Abschiedsfeier."
   }
  },
  {
   "scenario": "family",
   "wide": "/images/events/retirement/retirement-3-wide.webp",
   "mobile": "/images/events/retirement/retirement-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Un gruppo familiare brinda in un ambiente raccolto.",
    "en": "A family group makes a toast in a small setting.",
    "fr": "Une famille porte un toast dans un cadre intime.",
    "es": "Un grupo familiar brinda en un ambiente íntimo.",
    "de": "Eine Familie stößt in gemütlicher Runde an."
   }
  }
 ],
 "engagement-party": [
  {
   "scenario": "home",
   "wide": "/images/events/engagement-party/engagement-party-1-wide.webp",
   "mobile": "/images/events/engagement-party/engagement-party-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una coppia e alcuni amici intorno a un tavolo di casa.",
    "en": "A couple and friends around a table at home.",
    "fr": "Un couple et des amis autour d’une table à la maison.",
    "es": "Una pareja y amigos alrededor de una mesa en casa.",
    "de": "Ein Paar und Freunde an einem Tisch zu Hause."
   }
  },
  {
   "scenario": "dinner",
   "wide": "/images/events/engagement-party/engagement-party-2-wide.webp",
   "mobile": "/images/events/engagement-party/engagement-party-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Due gruppi familiari conversano durante una cena.",
    "en": "Two family groups talk during dinner.",
    "fr": "Deux familles discutent pendant un dîner.",
    "es": "Dos grupos familiares conversan durante una cena.",
    "de": "Zwei Familien unterhalten sich beim Essen."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/engagement-party/engagement-party-3-wide.webp",
   "mobile": "/images/events/engagement-party/engagement-party-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una coppia brinda con amici in un locale.",
    "en": "A couple toast with friends at a venue.",
    "fr": "Un couple trinque avec des amis dans un établissement.",
    "es": "Una pareja brinda con amigos en un local.",
    "de": "Ein Paar stößt mit Freunden in einer Location an."
   }
  }
 ],
 "proposal": [
  {
   "scenario": "home",
   "wide": "/images/events/proposal/proposal-1-wide.webp",
   "mobile": "/images/events/proposal/proposal-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Due persone camminano in un luogo tranquillo.",
    "en": "Two people walk in a quiet place.",
    "fr": "Deux personnes marchent dans un endroit calme.",
    "es": "Dos personas pasean en un lugar tranquilo.",
    "de": "Zwei Personen gehen an einem ruhigen Ort spazieren."
   }
  },
  {
   "scenario": "dinner",
   "wide": "/images/events/proposal/proposal-2-wide.webp",
   "mobile": "/images/events/proposal/proposal-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Un tavolo per due con luce calda e pochi fiori.",
    "en": "A table for two with warm light and a few flowers.",
    "fr": "Une table pour deux, lumière chaude et quelques fleurs.",
    "es": "Una mesa para dos con luz cálida y algunas flores.",
    "de": "Ein Tisch für zwei mit warmem Licht und wenigen Blumen."
   }
  },
  {
   "scenario": "toast",
   "wide": "/images/events/proposal/proposal-3-wide.webp",
   "mobile": "/images/events/proposal/proposal-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una tavola pronta per un piccolo gruppo.",
    "en": "A table ready for a small group.",
    "fr": "Une table prête pour un petit groupe.",
    "es": "Una mesa preparada para un pequeño grupo.",
    "de": "Ein gedeckter Tisch für eine kleine Gruppe."
   }
  }
 ],
 "corporate": [
  {
   "scenario": "day-out",
   "wide": "/images/events/corporate/corporate-1-wide.webp",
   "mobile": "/images/events/corporate/corporate-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Un piccolo team lavora intorno a un tavolo.",
    "en": "A small team works around a table.",
    "fr": "Une petite équipe travaille autour d’une table.",
    "es": "Un pequeño equipo trabaja alrededor de una mesa.",
    "de": "Ein kleines Team arbeitet an einem Tisch."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/corporate/corporate-2-wide.webp",
   "mobile": "/images/events/corporate/corporate-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Sala meeting con posti e schermo pronti per un incontro.",
    "en": "A meeting room with seating and a screen ready for a session.",
    "fr": "Salle de réunion avec sièges et écran prêts pour une rencontre.",
    "es": "Sala de reuniones con asientos y pantalla preparados.",
    "de": "Besprechungsraum mit Sitzplätzen und vorbereitetem Bildschirm."
   }
  },
  {
   "scenario": "dinner",
   "wide": "/images/events/corporate/corporate-3-wide.webp",
   "mobile": "/images/events/corporate/corporate-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Colleghi conversano durante un incontro aziendale.",
    "en": "Colleagues talk during a company gathering.",
    "fr": "Des collègues discutent lors d’un événement d’entreprise.",
    "es": "Compañeros conversan durante un encuentro de empresa.",
    "de": "Kollegen unterhalten sich bei einer Firmenveranstaltung."
   }
  }
 ],
 "bar-mitzvah": [
  {
   "scenario": "ceremony",
   "wide": "/images/events/bar-mitzvah/bar-mitzvah-1-wide.webp",
   "mobile": "/images/events/bar-mitzvah/bar-mitzvah-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una famiglia all’ingresso di uno spazio comunitario.",
    "en": "A family at the entrance to a community space.",
    "fr": "Une famille à l’entrée d’un lieu communautaire.",
    "es": "Una familia a la entrada de un espacio comunitario.",
    "de": "Eine Familie am Eingang eines Gemeinderaums."
   }
  },
  {
   "scenario": "lunch",
   "wide": "/images/events/bar-mitzvah/bar-mitzvah-2-wide.webp",
   "mobile": "/images/events/bar-mitzvah/bar-mitzvah-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Tavola apparecchiata per un pranzo familiare.",
    "en": "A table set for a family meal.",
    "fr": "Table dressée pour un repas familial.",
    "es": "Mesa preparada para una comida familiar.",
    "de": "Gedeckter Tisch für ein Familienessen."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/bar-mitzvah/bar-mitzvah-3-wide.webp",
   "mobile": "/images/events/bar-mitzvah/bar-mitzvah-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Familiari e amici riuniti in una sala per festeggiare.",
    "en": "Family and friends gathered in a hall to celebrate.",
    "fr": "Des proches réunis dans une salle pour faire la fête.",
    "es": "Familiares y amigos reunidos en un salón para celebrar.",
    "de": "Familie und Freunde feiern gemeinsam in einem Saal."
   }
  }
 ],
 "quinceanera": [
  {
   "scenario": "family",
   "wide": "/images/events/quinceanera/quinceanera-1-wide.webp",
   "mobile": "/images/events/quinceanera/quinceanera-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una famiglia riunita intorno alla torta di una festa.",
    "en": "A family gathered around a celebration cake.",
    "fr": "Une famille réunie autour d’un gâteau de fête.",
    "es": "Una familia reunida alrededor de una tarta de fiesta.",
    "de": "Eine Familie steht um eine Geburtstagstorte."
   }
  },
  {
   "scenario": "ceremony",
   "wide": "/images/events/quinceanera/quinceanera-2-wide.webp",
   "mobile": "/images/events/quinceanera/quinceanera-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Ingresso di una chiesa pronto per accogliere una famiglia.",
    "en": "A church entrance ready to welcome a family.",
    "fr": "Entrée d’une église prête à accueillir une famille.",
    "es": "Entrada de una iglesia preparada para recibir a una familia.",
    "de": "Kircheneingang zum Empfang einer Familie."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/quinceanera/quinceanera-3-wide.webp",
   "mobile": "/images/events/quinceanera/quinceanera-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Un piccolo gruppo balla in una sala decorata.",
    "en": "A small group dance in a decorated hall.",
    "fr": "Un petit groupe danse dans une salle décorée.",
    "es": "Un pequeño grupo baila en un salón decorado.",
    "de": "Eine kleine Gruppe tanzt in einem geschmückten Saal."
   }
  }
 ],
 "charity-gala": [
  {
   "scenario": "aperitif",
   "wide": "/images/events/charity-gala/charity-gala-1-wide.webp",
   "mobile": "/images/events/charity-gala/charity-gala-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Una sala raccolta pronta per un incontro culturale.",
    "en": "A small room ready for a cultural gathering.",
    "fr": "Une petite salle prête pour une rencontre culturelle.",
    "es": "Una sala acogedora preparada para un encuentro cultural.",
    "de": "Ein kleiner Raum, vorbereitet für eine Kulturveranstaltung."
   }
  },
  {
   "scenario": "dinner",
   "wide": "/images/events/charity-gala/charity-gala-2-wide.webp",
   "mobile": "/images/events/charity-gala/charity-gala-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Tavoli apparecchiati per una cena con partecipanti.",
    "en": "Set tables for a dinner with participants.",
    "fr": "Tables dressées pour un dîner avec des participants.",
    "es": "Mesas preparadas para una cena con participantes.",
    "de": "Gedeckte Tische für ein gemeinsames Abendessen."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/charity-gala/charity-gala-3-wide.webp",
   "mobile": "/images/events/charity-gala/charity-gala-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Sala serale con tavoli e un palco illuminato.",
    "en": "An evening hall with tables and a lit stage.",
    "fr": "Salle en soirée avec des tables et une scène éclairée.",
    "es": "Salón nocturno con mesas y un escenario iluminado.",
    "de": "Abendlicher Saal mit Tischen und beleuchteter Bühne."
   }
  }
 ],
 "birthday": [
  {
   "scenario": "home",
   "wide": "/images/events/birthday/birthday-1-wide.webp",
   "mobile": "/images/events/birthday/birthday-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici applaudono una torta con le candeline sulla tavola di casa.",
    "en": "Friends applaud a cake with candles on the table at home.",
    "fr": "Des amis applaudissent un gâteau aux bougies sur la table de la maison.",
    "es": "Amigos aplauden una tarta con velas en la mesa de casa.",
    "de": "Freunde applaudieren einer Torte mit Kerzen auf dem Tisch zu Hause."
   }
  },
  {
   "scenario": "restaurant",
   "wide": "/images/events/birthday/birthday-2-wide.webp",
   "mobile": "/images/events/birthday/birthday-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici brindano con i calici a cena in un ristorante.",
    "en": "Friends raise their glasses at dinner in a restaurant.",
    "fr": "Des amis trinquent pendant un dîner au restaurant.",
    "es": "Amigos brindan durante una cena en un restaurante.",
    "de": "Freunde stoßen beim Abendessen im Restaurant an."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/birthday/birthday-3-wide.webp",
   "mobile": "/images/events/birthday/birthday-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Invitati ballano in una sala con palloncini e tavolo dei dolci.",
    "en": "Guests dance in a hall with balloons and a dessert table.",
    "fr": "Des invités dansent dans une salle avec ballons et table des desserts.",
    "es": "Invitados bailan en un salón con globos y mesa de dulces.",
    "de": "Gäste tanzen in einem Saal mit Luftballons und Dessertbuffet."
   }
  }
 ],
 "fifty": [
  {
   "scenario": "home",
   "wide": "/images/events/fifty/fifty-1-wide.webp",
   "mobile": "/images/events/fifty/fifty-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Palloncini dorati con il numero 50 e torta sulla tavola di casa.",
    "en": "Gold number 50 balloons and a cake on the table at home.",
    "fr": "Ballons dorés en forme de 50 et gâteau sur la table de la maison.",
    "es": "Globos dorados con el número 50 y tarta en la mesa de casa.",
    "de": "Goldene Zahlenballons 50 und Torte auf dem Tisch zu Hause."
   }
  },
  {
   "scenario": "restaurant",
   "wide": "/images/events/fifty/fifty-2-wide.webp",
   "mobile": "/images/events/fifty/fifty-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Familiari a cena su una terrazza tra gli ulivi al tramonto.",
    "en": "Family at dinner on a terrace among olive trees at sunset.",
    "fr": "Des proches dînent sur une terrasse parmi les oliviers au coucher du soleil.",
    "es": "Familiares cenan en una terraza entre olivos al atardecer.",
    "de": "Familie beim Abendessen auf einer Terrasse unter Olivenbäumen bei Sonnenuntergang."
   }
  },
  {
   "scenario": "hall",
   "wide": "/images/events/fifty/fifty-3-wide.webp",
   "mobile": "/images/events/fifty/fifty-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Tavoli apparecchiati in una sala elegante con musica dal vivo.",
    "en": "Set tables in an elegant hall with live music.",
    "fr": "Tables dressées dans une salle élégante avec musique live.",
    "es": "Mesas preparadas en un salón elegante con música en directo.",
    "de": "Gedeckte Tische in einem eleganten Saal mit Livemusik."
   }
  }
 ],
 "friends-trip": [
  {
   "scenario": "day-out",
   "wide": "/images/events/friends-trip/friends-trip-1-wide.webp",
   "mobile": "/images/events/friends-trip/friends-trip-1-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici con gli zaini ridono su un sentiero sopra il mare mentre uno scatta una foto.",
    "en": "Friends with backpacks laugh on a path above the sea while one takes a photo.",
    "fr": "Des amis avec des sacs à dos rient sur un sentier au-dessus de la mer pendant que l’un d’eux prend une photo.",
    "es": "Amigos con mochilas ríen en un sendero sobre el mar mientras uno hace una foto.",
    "de": "Freunde mit Rucksäcken lachen auf einem Weg über dem Meer, während einer ein Foto macht."
   }
  },
  {
   "scenario": "weekend",
   "wide": "/images/events/friends-trip/friends-trip-2-wide.webp",
   "mobile": "/images/events/friends-trip/friends-trip-2-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici fanno colazione in terrazza con caffè e cornetti, davanti ai tetti di un borgo.",
    "en": "Friends have coffee and croissants on a terrace overlooking village rooftops.",
    "fr": "Des amis prennent le petit-déjeuner en terrasse, face aux toits d’un village.",
    "es": "Amigos desayunan café y cruasanes en una terraza frente a los tejados de un pueblo.",
    "de": "Freunde frühstücken auf einer Terrasse mit Blick über die Dächer eines Dorfes."
   }
  },
  {
   "scenario": "family",
   "wide": "/images/events/friends-trip/friends-trip-3-wide.webp",
   "mobile": "/images/events/friends-trip/friends-trip-3-mobile.webp",
   "width": 1672,
   "height": 941,
   "alt": {
    "it": "Amici si tuffano da una barca in una cala dall’acqua turchese.",
    "en": "Friends jump off a boat into a turquoise cove.",
    "fr": "Des amis sautent d’un bateau dans une crique turquoise.",
    "es": "Amigos saltan desde un barco en una cala de agua turquesa.",
    "de": "Freunde springen von einem Boot in eine türkisfarbene Bucht."
   }
  }
 ]
} as unknown as Partial<Record<CelebrationType, readonly CelebrationImage[]>>;
// Until its own photos arrive, the Diciottesimo shows the birthday ones (same places: home, restaurant, hall).
celebrationImages.eighteenth = celebrationImages.birthday;

/** Photos of an event, starting from the one of the chosen format when there is one. */
export function imagesFor(type: CelebrationType, scenario?: string): readonly CelebrationImage[] {
  const images = celebrationImages[type] ?? [];
  const first = images.findIndex(image => image.scenario === scenario);
  return first > 0 ? [...images.slice(first), ...images.slice(0, first)] : images;
}
