// Who is signing up: someone celebrating, a professional organiser, or a
// supplier/venue. Stored in the account's user_metadata only to pick the
// shortest path after sign-in; it grants no permission.
export const ACCOUNT_ROLES = ["host", "planner", "supplier"] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];

export function parseAccountRole(value: unknown): AccountRole | null {
  return typeof value === "string" && (ACCOUNT_ROLES as readonly string[]).includes(value) ? (value as AccountRole) : null;
}

// Where a planner or supplier lands after confirming the account. Hosts keep
// the event-specific destination chosen in the sign-up form.
export function accountRoleDestination(locale: string, role: AccountRole, celebrationsPublished: boolean): string | null {
  if (role === "supplier") return `/${locale}/fornitori-dashboard`;
  if (role === "planner") return celebrationsPublished ? `/${locale}/anteprima/feste` : `/${locale}/wizard`;
  return null;
}

// True when `next` is the landing page of a planner or supplier sign-up.
export function isAccountRoleLandingPath(next: string): boolean {
  return /^\/(it|en|es|fr|de)\/(?:fornitori-dashboard|anteprima\/feste|wizard)$/.test(next);
}

type RoleCopy = {
  question: string;
  hint: string;
  change: string;
  roles: Record<AccountRole, { title: string; body: string }>;
  plannerNote: string;
  supplierNote: string;
};

const COPY: Record<"it" | "en" | "es" | "fr" | "de", RoleCopy> = {
  it: {
    question: "Chi sei?",
    hint: "Scegli come userai l'app: ti mostriamo solo i passi che servono a te.",
    change: "Cambia",
    roles: {
      host: { title: "Organizzo la mia festa", body: "Matrimonio, compleanno, battesimo o un'altra festa tua o di famiglia." },
      planner: { title: "Organizzatore / Event planner", body: "Organizzi eventi per clienti o per altri e gestisci più feste." },
      supplier: { title: "Fornitore o location", body: "Hai un'attività o una sala: fatti trovare e ricevi richieste di preventivo." },
    },
    plannerNote: "Ti basta creare l'account: dopo la conferma scegli la prima festa da organizzare.",
    supplierNote: "Ti basta creare l'account: dopo la conferma inserisci la tua attività in pochi campi.",
  },
  en: {
    question: "Who are you?",
    hint: "Choose how you will use the app: we only show the steps you need.",
    change: "Change",
    roles: {
      host: { title: "I'm planning my own party", body: "A wedding, birthday, christening or another family celebration." },
      planner: { title: "Organiser / Event planner", body: "You organise events for clients or others and manage several parties." },
      supplier: { title: "Supplier or venue", body: "You run a business or a venue: get found and receive quote requests." },
    },
    plannerNote: "Just create the account: after confirming it you choose the first event to organise.",
    supplierNote: "Just create the account: after confirming it you add your business in a few fields.",
  },
  es: {
    question: "¿Quién eres?",
    hint: "Elige cómo usarás la app: solo te mostramos los pasos que necesitas.",
    change: "Cambiar",
    roles: {
      host: { title: "Organizo mi fiesta", body: "Boda, cumpleaños, bautizo u otra celebración tuya o de tu familia." },
      planner: { title: "Organizador / Event planner", body: "Organizas eventos para clientes u otras personas y gestionas varias fiestas." },
      supplier: { title: "Proveedor o local", body: "Tienes un negocio o un salón: haz que te encuentren y recibe solicitudes de presupuesto." },
    },
    plannerNote: "Solo crea la cuenta: tras confirmarla eliges el primer evento que organizar.",
    supplierNote: "Solo crea la cuenta: tras confirmarla añades tu negocio en pocos campos.",
  },
  fr: {
    question: "Qui êtes-vous ?",
    hint: "Choisissez comment vous utiliserez l'app : nous n'affichons que les étapes utiles.",
    change: "Changer",
    roles: {
      host: { title: "J'organise ma fête", body: "Mariage, anniversaire, baptême ou une autre fête personnelle ou familiale." },
      planner: { title: "Organisateur / Event planner", body: "Vous organisez des événements pour des clients ou d'autres personnes." },
      supplier: { title: "Prestataire ou lieu", body: "Vous avez une activité ou une salle : soyez trouvé et recevez des demandes de devis." },
    },
    plannerNote: "Créez simplement le compte : après confirmation, choisissez le premier événement.",
    supplierNote: "Créez simplement le compte : après confirmation, ajoutez votre activité en quelques champs.",
  },
  de: {
    question: "Wer bist du?",
    hint: "Wähle, wie du die App nutzt: Wir zeigen dir nur die nötigen Schritte.",
    change: "Ändern",
    roles: {
      host: { title: "Ich plane meine eigene Feier", body: "Hochzeit, Geburtstag, Taufe oder eine andere Familienfeier." },
      planner: { title: "Organisator / Event-Planer", body: "Du organisierst Events für Kunden oder andere und betreust mehrere Feiern." },
      supplier: { title: "Dienstleister oder Location", body: "Du hast ein Unternehmen oder einen Saal: werde gefunden und erhalte Angebotsanfragen." },
    },
    plannerNote: "Erstelle nur das Konto: nach der Bestätigung wählst du die erste Veranstaltung.",
    supplierNote: "Erstelle nur das Konto: nach der Bestätigung trägst du dein Unternehmen mit wenigen Feldern ein.",
  },
};

export function accountRoleCopy(locale: string): RoleCopy {
  return COPY[(locale in COPY ? locale : "it") as keyof typeof COPY];
}

type SupplierStartCopy = { title: string; body: string; supplier: string; location: string; submit: string };
const SUPPLIER_START: Record<keyof typeof COPY, SupplierStartCopy> = {
  it: { title: "Inserisci la tua attività", body: "Scegli se sei un fornitore o una location e compila pochi campi. Controlliamo la richiesta e colleghiamo la scheda al tuo account; se sei già nel catalogo colleghiamo quella esistente.", supplier: "Fornitore", location: "Location o sala", submit: "Invia la mia attività" },
  en: { title: "Add your business", body: "Choose supplier or venue and fill in a few fields. We review the request and link the listing to your account; if you are already in the catalogue we link the existing one.", supplier: "Supplier", location: "Venue or hall", submit: "Send my business" },
  es: { title: "Añade tu negocio", body: "Elige si eres proveedor o local y rellena unos pocos campos. Revisamos la solicitud y vinculamos la ficha a tu cuenta; si ya estás en el catálogo vinculamos la existente.", supplier: "Proveedor", location: "Local o salón", submit: "Enviar mi negocio" },
  fr: { title: "Ajoutez votre activité", body: "Choisissez prestataire ou lieu et remplissez quelques champs. Nous vérifions la demande et relions la fiche à votre compte ; si vous êtes déjà dans le catalogue, nous relions la fiche existante.", supplier: "Prestataire", location: "Lieu ou salle", submit: "Envoyer mon activité" },
  de: { title: "Trage dein Unternehmen ein", body: "Wähle Dienstleister oder Location und fülle wenige Felder aus. Wir prüfen die Anfrage und verknüpfen den Eintrag mit deinem Konto; bist du schon im Katalog, verknüpfen wir den bestehenden.", supplier: "Dienstleister", location: "Location oder Saal", submit: "Mein Unternehmen senden" },
};

export function supplierStartCopy(locale: string): SupplierStartCopy {
  return SUPPLIER_START[(locale in SUPPLIER_START ? locale : "it") as keyof typeof SUPPLIER_START];
}
