import type { CelebrationLocale } from './model';

const it = {
  title: 'Spese divise', hint: 'Segna chi ha pagato e per chi: l’app calcola chi deve quanto a chi. Nessun pagamento passa dall’app.',
  friends: 'Chi partecipa', friend: 'Nome', addFriend: 'Aggiungi partecipante', inUse: 'Non si può rimuovere: compare in una spesa o in un rimborso.',
  expenses: 'Spese del gruppo', description: 'Cosa', amount: 'Importo', paidBy: 'Pagato da', date: 'Data', sharedBy: 'Diviso tra', everyone: 'Tutto il gruppo',
  addExpense: 'Aggiungi spesa', needFriends: 'Aggiungi prima almeno due persone.', remove: 'Rimuovi',
  summary: 'Riepilogo', total: 'Totale speso dal gruppo', paid: 'Ha pagato', share: 'Sua quota', balance: 'Saldo',
  getsBack: 'deve ricevere', owes: 'deve dare', even: 'in pari',
  settle: 'Per pareggiare i conti', settleLine: '{from} dà {amount} a {to}', markSettled: 'Segna come fatto', allSettled: 'Siete tutti in pari.',
  transfers: 'Rimborsi già fatti', from: 'Chi ha dato', to: 'A chi', addTransfer: 'Aggiungi rimborso',
  shareTitle: 'Invita il gruppo', shareHint: 'Chi ha il link vede e aggiorna solo le spese divise, senza account. Condividilo solo con il gruppo.', createLink: 'Crea il link del gruppo', copyLink: 'Copia il link', copied: 'Link copiato', disableLink: 'Disattiva il link', enableLink: 'Riattiva il link', rotateLink: 'Crea un link nuovo (il vecchio smette di funzionare)', linkOff: 'Il link è disattivato.', shareError: 'Operazione non riuscita: riprova.',
  pageTitle: 'Spese divise del gruppo', save: 'Salva le spese', saving: 'Salvataggio…', saved: 'Salvato', conflict: 'Qualcuno ha appena salvato: ho ricaricato le spese, rifai l’ultima modifica.', closed: 'Questo link non è più attivo. Chiedi un link nuovo a chi organizza.', loadError: 'Non riesco a caricare le spese: riprova.', invalid: 'Controlla che ogni persona e ogni spesa abbia nome e importo.', unsaved: 'Hai modifiche non salvate.',
  limit: 'Hai raggiunto il numero massimo di voci.',
};
type SplitCopy = typeof it;
const copies: Record<CelebrationLocale, SplitCopy> = {
  it,
  en: {
    title: 'Shared expenses', hint: 'Record who paid and for whom: the app works out who owes whom. No payment goes through the app.',
    friends: 'Who is taking part', friend: 'Name', addFriend: 'Add participant', inUse: 'Cannot be removed: they appear in an expense or a repayment.',
    expenses: 'Group expenses', description: 'What', amount: 'Amount', paidBy: 'Paid by', date: 'Date', sharedBy: 'Split between', everyone: 'Whole group',
    addExpense: 'Add expense', needFriends: 'Add at least two people first.', remove: 'Remove',
    summary: 'Summary', total: 'Total spent by the group', paid: 'Paid', share: 'Their share', balance: 'Balance',
    getsBack: 'gets back', owes: 'owes', even: 'even',
    settle: 'To settle up', settleLine: '{from} gives {amount} to {to}', markSettled: 'Mark as done', allSettled: 'Everyone is even.',
    transfers: 'Repayments made', from: 'Who gave', to: 'To whom', addTransfer: 'Add repayment',
    shareTitle: 'Invite the group', shareHint: 'Anyone with the link sees and updates only the shared expenses, without an account. Share it only with the group.', createLink: 'Create the group link', copyLink: 'Copy link', copied: 'Link copied', disableLink: 'Turn off the link', enableLink: 'Turn the link back on', rotateLink: 'Create a new link (the old one stops working)', linkOff: 'The link is turned off.', shareError: 'That did not work: please try again.',
    pageTitle: 'Group shared expenses', save: 'Save expenses', saving: 'Saving…', saved: 'Saved', conflict: 'Someone just saved: the expenses were reloaded, please redo your last change.', closed: 'This link is no longer active. Ask the organiser for a new one.', loadError: 'Could not load the expenses: please try again.', invalid: 'Check that every person and expense has a name and amount.', unsaved: 'You have unsaved changes.',
    limit: 'You have reached the maximum number of items.',
  },
  fr: {
    title: 'Dépenses partagées', hint: 'Notez qui a payé et pour qui : l’app calcule qui doit combien à qui. Aucun paiement ne passe par l’app.',
    friends: 'Participants', friend: 'Nom', addFriend: 'Ajouter un participant', inUse: 'Impossible à retirer : figure dans une dépense ou un remboursement.',
    expenses: 'Dépenses du groupe', description: 'Quoi', amount: 'Montant', paidBy: 'Payé par', date: 'Date', sharedBy: 'Partagé entre', everyone: 'Tout le groupe',
    addExpense: 'Ajouter une dépense', needFriends: 'Ajoutez d’abord au moins deux personnes.', remove: 'Retirer',
    summary: 'Récapitulatif', total: 'Total dépensé par le groupe', paid: 'A payé', share: 'Sa part', balance: 'Solde',
    getsBack: 'doit recevoir', owes: 'doit donner', even: 'à l’équilibre',
    settle: 'Pour équilibrer les comptes', settleLine: '{from} donne {amount} à {to}', markSettled: 'Marquer comme fait', allSettled: 'Tout le monde est à l’équilibre.',
    transfers: 'Remboursements effectués', from: 'Qui a donné', to: 'À qui', addTransfer: 'Ajouter un remboursement',
    shareTitle: 'Inviter le groupe', shareHint: 'Qui a le lien voit et met à jour seulement les dépenses partagées, sans compte. Partagez-le seulement avec le groupe.', createLink: 'Créer le lien du groupe', copyLink: 'Copier le lien', copied: 'Lien copié', disableLink: 'Désactiver le lien', enableLink: 'Réactiver le lien', rotateLink: 'Créer un nouveau lien (l’ancien ne marche plus)', linkOff: 'Le lien est désactivé.', shareError: 'Échec : réessayez.',
    pageTitle: 'Dépenses partagées du groupe', save: 'Enregistrer les dépenses', saving: 'Enregistrement…', saved: 'Enregistré', conflict: 'Quelqu’un vient d’enregistrer : les dépenses ont été rechargées, refaites votre dernière modification.', closed: 'Ce lien n’est plus actif. Demandez un nouveau lien à l’organisateur.', loadError: 'Impossible de charger les dépenses : réessayez.', invalid: 'Vérifiez que chaque personne et dépense a un nom et un montant.', unsaved: 'Modifications non enregistrées.',
    limit: 'Vous avez atteint le nombre maximal d’éléments.',
  },
  es: {
    title: 'Gastos compartidos', hint: 'Apunta quién pagó y para quién: la app calcula quién debe cuánto a quién. Ningún pago pasa por la app.',
    friends: 'Quién participa', friend: 'Nombre', addFriend: 'Añadir participante', inUse: 'No se puede quitar: aparece en un gasto o en un reembolso.',
    expenses: 'Gastos del grupo', description: 'Qué', amount: 'Importe', paidBy: 'Pagado por', date: 'Fecha', sharedBy: 'Dividido entre', everyone: 'Todo el grupo',
    addExpense: 'Añadir gasto', needFriends: 'Añade primero al menos dos personas.', remove: 'Quitar',
    summary: 'Resumen', total: 'Total gastado por el grupo', paid: 'Ha pagado', share: 'Su parte', balance: 'Saldo',
    getsBack: 'debe recibir', owes: 'debe dar', even: 'en paz',
    settle: 'Para cuadrar las cuentas', settleLine: '{from} da {amount} a {to}', markSettled: 'Marcar como hecho', allSettled: 'Estáis todos en paz.',
    transfers: 'Reembolsos hechos', from: 'Quién dio', to: 'A quién', addTransfer: 'Añadir reembolso',
    shareTitle: 'Invitar al grupo', shareHint: 'Quien tenga el enlace ve y actualiza solo los gastos compartidos, sin cuenta. Compártelo solo con el grupo.', createLink: 'Crear el enlace del grupo', copyLink: 'Copiar enlace', copied: 'Enlace copiado', disableLink: 'Desactivar el enlace', enableLink: 'Reactivar el enlace', rotateLink: 'Crear un enlace nuevo (el anterior deja de funcionar)', linkOff: 'El enlace está desactivado.', shareError: 'No se pudo: inténtalo de nuevo.',
    pageTitle: 'Gastos compartidos del grupo', save: 'Guardar gastos', saving: 'Guardando…', saved: 'Guardado', conflict: 'Alguien acaba de guardar: los gastos se han recargado, repite tu último cambio.', closed: 'Este enlace ya no está activo. Pide uno nuevo a quien organiza.', loadError: 'No se pudieron cargar los gastos: inténtalo de nuevo.', invalid: 'Comprueba que cada persona y gasto tenga nombre e importe.', unsaved: 'Tienes cambios sin guardar.',
    limit: 'Has alcanzado el número máximo de elementos.',
  },
  de: {
    title: 'Geteilte Ausgaben', hint: 'Tragt ein, wer bezahlt hat und für wen: Die App rechnet aus, wer wem wie viel schuldet. Keine Zahlung läuft über die App.',
    friends: 'Wer dabei ist', friend: 'Name', addFriend: 'Teilnehmer hinzufügen', inUse: 'Kann nicht entfernt werden: kommt in einer Ausgabe oder Rückzahlung vor.',
    expenses: 'Ausgaben der Gruppe', description: 'Wofür', amount: 'Betrag', paidBy: 'Bezahlt von', date: 'Datum', sharedBy: 'Geteilt zwischen', everyone: 'Ganze Gruppe',
    addExpense: 'Ausgabe hinzufügen', needFriends: 'Fügt zuerst mindestens zwei Personen hinzu.', remove: 'Entfernen',
    summary: 'Übersicht', total: 'Gesamtausgaben der Gruppe', paid: 'Hat bezahlt', share: 'Eigener Anteil', balance: 'Saldo',
    getsBack: 'bekommt', owes: 'schuldet', even: 'ausgeglichen',
    settle: 'Zum Ausgleichen', settleLine: '{from} gibt {to} {amount}', markSettled: 'Als erledigt markieren', allSettled: 'Alle sind ausgeglichen.',
    transfers: 'Erfolgte Rückzahlungen', from: 'Wer gegeben hat', to: 'An wen', addTransfer: 'Rückzahlung hinzufügen',
    shareTitle: 'Gruppe einladen', shareHint: 'Wer den Link hat, sieht und ändert nur die geteilten Ausgaben, ohne Konto. Teilt ihn nur mit der Gruppe.', createLink: 'Gruppenlink erstellen', copyLink: 'Link kopieren', copied: 'Link kopiert', disableLink: 'Link ausschalten', enableLink: 'Link wieder einschalten', rotateLink: 'Neuen Link erstellen (der alte funktioniert nicht mehr)', linkOff: 'Der Link ist ausgeschaltet.', shareError: 'Hat nicht geklappt: bitte erneut versuchen.',
    pageTitle: 'Geteilte Ausgaben der Gruppe', save: 'Ausgaben speichern', saving: 'Speichern…', saved: 'Gespeichert', conflict: 'Jemand hat gerade gespeichert: Die Ausgaben wurden neu geladen, bitte die letzte Änderung wiederholen.', closed: 'Dieser Link ist nicht mehr aktiv. Fragt die Organisation nach einem neuen.', loadError: 'Ausgaben konnten nicht geladen werden: bitte erneut versuchen.', invalid: 'Prüft, dass jede Person und Ausgabe Name und Betrag hat.', unsaved: 'Es gibt ungespeicherte Änderungen.',
    limit: 'Ihr habt die maximale Anzahl an Einträgen erreicht.',
  },
};
export function splitCopy(locale: string): SplitCopy {
  return copies[(Object.hasOwn(copies, locale) ? locale : 'it') as CelebrationLocale];
}
