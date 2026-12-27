const it = {
  uploadTitle: 'Carica le tue foto',
  uploadIntro: 'Le foto restano private: le vedono solo gli organizzatori della festa.',
  uploadFor: 'Foto per: {name}',
  yourName: 'Il tuo nome (facoltativo)',
  choose: 'Scegli le foto',
  consent: 'Confermo che le persone nelle foto sono d’accordo a condividerle con gli organizzatori (per i minori, i genitori).',
  send: 'Invia le foto',
  sending: 'Invio {done} di {total}…',
  sent: '{count} foto inviate. Grazie!',
  failed: '{count} foto non inviate. Riprova.',
  closed: 'Questo link non è più attivo. Chiedi un nuovo link agli organizzatori.',
  limit: 'È stato raggiunto il numero massimo di foto per questa festa.',
  tooLarge: 'Una foto è troppo grande (massimo 5 MB).',
  wrongType: 'Sono accettate solo foto JPG, PNG o WEBP.',
  loading: 'Caricamento…',
  sectionTitle: 'Foto degli invitati',
  sectionIntro: 'Condividi questo link con gli invitati: caricano le foto senza registrarsi e le vedete solo voi.',
  createLink: 'Crea il link per gli invitati',
  copyLink: 'Copia il link',
  copied: 'Link copiato',
  rotate: 'Cambia link',
  rotateHint: 'Il vecchio link smetterà di funzionare.',
  disable: 'Sospendi il link',
  enable: 'Riattiva il link',
  linkOff: 'Il link è sospeso: gli invitati non possono caricare foto.',
  empty: 'Ancora nessuna foto.',
  count: '{count} di {max} foto',
  private: 'Privata',
  public: 'Pubblica',
  makePublic: 'Rendi pubblica',
  makePrivate: 'Rendi privata',
  publicHint: 'Le foto pubbliche potranno ricevere i like quando la funzione sarà attiva.',
  remove: 'Elimina',
  confirmRemove: 'Eliminare questa foto? Non si potrà recuperare.',
  by: 'di {name}',
  error: 'Operazione non riuscita. Riprova.',
};
type PhotoCopy = typeof it;

const en: PhotoCopy = {
  uploadTitle: 'Upload your photos', uploadIntro: 'Photos stay private: only the organisers of the celebration can see them.',
  uploadFor: 'Photos for: {name}', yourName: 'Your name (optional)', choose: 'Choose photos',
  consent: 'I confirm the people in these photos agree to share them with the organisers (for minors, their parents).',
  send: 'Send photos', sending: 'Sending {done} of {total}…', sent: '{count} photos sent. Thank you!', failed: '{count} photos not sent. Please retry.',
  closed: 'This link is no longer active. Ask the organisers for a new one.', limit: 'This celebration has reached its photo limit.',
  tooLarge: 'A photo is too large (maximum 5 MB).', wrongType: 'Only JPG, PNG or WEBP photos are accepted.', loading: 'Loading…',
  sectionTitle: 'Guest photos', sectionIntro: 'Share this link with guests: they upload photos without an account and only you see them.',
  createLink: 'Create the guest link', copyLink: 'Copy link', copied: 'Link copied', rotate: 'Change link', rotateHint: 'The old link will stop working.',
  disable: 'Pause the link', enable: 'Reopen the link', linkOff: 'The link is paused: guests cannot upload photos.', empty: 'No photos yet.',
  count: '{count} of {max} photos', private: 'Private', public: 'Public', makePublic: 'Make public', makePrivate: 'Make private',
  publicHint: 'Public photos will be able to receive likes once that feature is on.', remove: 'Delete', confirmRemove: 'Delete this photo? It cannot be recovered.',
  by: 'by {name}', error: 'Something went wrong. Please retry.',
};
const fr: PhotoCopy = {
  uploadTitle: 'Envoyez vos photos', uploadIntro: 'Les photos restent privées : seuls les organisateurs de la fête les voient.',
  uploadFor: 'Photos pour : {name}', yourName: 'Votre nom (facultatif)', choose: 'Choisir les photos',
  consent: 'Je confirme que les personnes sur les photos acceptent de les partager avec les organisateurs (pour les mineurs, leurs parents).',
  send: 'Envoyer les photos', sending: 'Envoi {done} sur {total}…', sent: '{count} photos envoyées. Merci !', failed: '{count} photos non envoyées. Réessayez.',
  closed: 'Ce lien n’est plus actif. Demandez un nouveau lien aux organisateurs.', limit: 'Le nombre maximal de photos pour cette fête est atteint.',
  tooLarge: 'Une photo est trop lourde (5 Mo maximum).', wrongType: 'Seules les photos JPG, PNG ou WEBP sont acceptées.', loading: 'Chargement…',
  sectionTitle: 'Photos des invités', sectionIntro: 'Partagez ce lien : les invités envoient leurs photos sans compte et vous seuls les voyez.',
  createLink: 'Créer le lien invités', copyLink: 'Copier le lien', copied: 'Lien copié', rotate: 'Changer le lien', rotateHint: 'L’ancien lien ne fonctionnera plus.',
  disable: 'Suspendre le lien', enable: 'Réactiver le lien', linkOff: 'Le lien est suspendu : les invités ne peuvent pas envoyer de photos.', empty: 'Aucune photo pour le moment.',
  count: '{count} sur {max} photos', private: 'Privée', public: 'Publique', makePublic: 'Rendre publique', makePrivate: 'Rendre privée',
  publicHint: 'Les photos publiques pourront recevoir des j’aime quand la fonction sera active.', remove: 'Supprimer', confirmRemove: 'Supprimer cette photo ? Elle ne pourra pas être récupérée.',
  by: 'de {name}', error: 'Opération impossible. Réessayez.',
};
const es: PhotoCopy = {
  uploadTitle: 'Sube tus fotos', uploadIntro: 'Las fotos son privadas: solo las ven los organizadores de la fiesta.',
  uploadFor: 'Fotos para: {name}', yourName: 'Tu nombre (opcional)', choose: 'Elegir fotos',
  consent: 'Confirmo que las personas de las fotos aceptan compartirlas con los organizadores (para menores, sus padres).',
  send: 'Enviar fotos', sending: 'Enviando {done} de {total}…', sent: '{count} fotos enviadas. ¡Gracias!', failed: '{count} fotos no enviadas. Inténtalo de nuevo.',
  closed: 'Este enlace ya no está activo. Pide uno nuevo a los organizadores.', limit: 'Esta fiesta alcanzó el número máximo de fotos.',
  tooLarge: 'Una foto es demasiado grande (máximo 5 MB).', wrongType: 'Solo se aceptan fotos JPG, PNG o WEBP.', loading: 'Cargando…',
  sectionTitle: 'Fotos de los invitados', sectionIntro: 'Comparte este enlace: los invitados suben fotos sin registrarse y solo vosotros las veis.',
  createLink: 'Crear el enlace para invitados', copyLink: 'Copiar enlace', copied: 'Enlace copiado', rotate: 'Cambiar enlace', rotateHint: 'El enlace anterior dejará de funcionar.',
  disable: 'Pausar el enlace', enable: 'Reactivar el enlace', linkOff: 'El enlace está pausado: los invitados no pueden subir fotos.', empty: 'Todavía no hay fotos.',
  count: '{count} de {max} fotos', private: 'Privada', public: 'Pública', makePublic: 'Hacer pública', makePrivate: 'Hacer privada',
  publicHint: 'Las fotos públicas podrán recibir me gusta cuando la función esté activa.', remove: 'Eliminar', confirmRemove: '¿Eliminar esta foto? No se podrá recuperar.',
  by: 'de {name}', error: 'No se pudo completar. Inténtalo de nuevo.',
};
const de: PhotoCopy = {
  uploadTitle: 'Lade deine Fotos hoch', uploadIntro: 'Die Fotos bleiben privat: Nur die Organisatoren der Feier sehen sie.',
  uploadFor: 'Fotos für: {name}', yourName: 'Dein Name (optional)', choose: 'Fotos auswählen',
  consent: 'Ich bestätige, dass die Personen auf den Fotos einverstanden sind, sie mit den Organisatoren zu teilen (bei Minderjährigen die Eltern).',
  send: 'Fotos senden', sending: 'Sende {done} von {total}…', sent: '{count} Fotos gesendet. Danke!', failed: '{count} Fotos nicht gesendet. Bitte erneut versuchen.',
  closed: 'Dieser Link ist nicht mehr aktiv. Bitte die Organisatoren um einen neuen.', limit: 'Diese Feier hat die maximale Anzahl an Fotos erreicht.',
  tooLarge: 'Ein Foto ist zu groß (maximal 5 MB).', wrongType: 'Nur JPG-, PNG- oder WEBP-Fotos werden angenommen.', loading: 'Wird geladen…',
  sectionTitle: 'Fotos der Gäste', sectionIntro: 'Teile diesen Link: Gäste laden Fotos ohne Konto hoch und nur ihr seht sie.',
  createLink: 'Gäste-Link erstellen', copyLink: 'Link kopieren', copied: 'Link kopiert', rotate: 'Link ändern', rotateHint: 'Der alte Link funktioniert dann nicht mehr.',
  disable: 'Link pausieren', enable: 'Link wieder öffnen', linkOff: 'Der Link ist pausiert: Gäste können keine Fotos hochladen.', empty: 'Noch keine Fotos.',
  count: '{count} von {max} Fotos', private: 'Privat', public: 'Öffentlich', makePublic: 'Öffentlich machen', makePrivate: 'Privat machen',
  publicHint: 'Öffentliche Fotos können Likes erhalten, sobald die Funktion aktiv ist.', remove: 'Löschen', confirmRemove: 'Dieses Foto löschen? Es kann nicht wiederhergestellt werden.',
  by: 'von {name}', error: 'Vorgang fehlgeschlagen. Bitte erneut versuchen.',
};

const copies = { it, en, fr, es, de };
export type PhotoLocale = keyof typeof copies;
export function getPhotoCopy(locale: string): PhotoCopy {
  return Object.hasOwn(copies, locale) ? copies[locale as PhotoLocale] : it;
}
export function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}
