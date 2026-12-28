import type { CelebrationLocale } from './model';

const it = {
  title: 'Spese divise', hint: 'Segna chi ha pagato e per chi: l’app calcola chi deve quanto a chi. Nessun pagamento passa dall’app.',
  friends: 'Chi partecipa', friend: 'Nome', addFriend: 'Aggiungi persona', inUse: 'Non si può rimuovere: compare in una spesa o in un rimborso.',
  expenses: 'Spese del gruppo', description: 'Cosa', amount: 'Importo', paidBy: 'Pagato da', date: 'Data', sharedBy: 'Diviso tra', everyone: 'Tutto il gruppo',
  addExpense: 'Aggiungi spesa', needFriends: 'Aggiungi prima almeno due persone.', remove: 'Rimuovi',
  summary: 'Riepilogo', total: 'Totale speso dal gruppo', paid: 'Ha pagato', share: 'Sua quota', balance: 'Saldo',
  getsBack: 'deve ricevere', owes: 'deve dare', even: 'in pari',
  settle: 'Per pareggiare i conti', settleLine: '{from} dà {amount} a {to}', markSettled: 'Segna come fatto', allSettled: 'Siete tutti in pari.',
  transfers: 'Rimborsi già fatti', from: 'Chi ha dato', to: 'A chi', addTransfer: 'Aggiungi rimborso',
  limit: 'Hai raggiunto il numero massimo di voci.',
};
type SplitCopy = typeof it;
const copies: Record<CelebrationLocale, SplitCopy> = {
  it,
  en: {
    title: 'Shared expenses', hint: 'Record who paid and for whom: the app works out who owes whom. No payment goes through the app.',
    friends: 'Who is taking part', friend: 'Name', addFriend: 'Add person', inUse: 'Cannot be removed: they appear in an expense or a repayment.',
    expenses: 'Group expenses', description: 'What', amount: 'Amount', paidBy: 'Paid by', date: 'Date', sharedBy: 'Split between', everyone: 'Whole group',
    addExpense: 'Add expense', needFriends: 'Add at least two people first.', remove: 'Remove',
    summary: 'Summary', total: 'Total spent by the group', paid: 'Paid', share: 'Their share', balance: 'Balance',
    getsBack: 'gets back', owes: 'owes', even: 'even',
    settle: 'To settle up', settleLine: '{from} gives {amount} to {to}', markSettled: 'Mark as done', allSettled: 'Everyone is even.',
    transfers: 'Repayments made', from: 'Who gave', to: 'To whom', addTransfer: 'Add repayment',
    limit: 'You have reached the maximum number of items.',
  },
  fr: {
    title: 'Dépenses partagées', hint: 'Notez qui a payé et pour qui : l’app calcule qui doit combien à qui. Aucun paiement ne passe par l’app.',
    friends: 'Participants', friend: 'Nom', addFriend: 'Ajouter une personne', inUse: 'Impossible à retirer : figure dans une dépense ou un remboursement.',
    expenses: 'Dépenses du groupe', description: 'Quoi', amount: 'Montant', paidBy: 'Payé par', date: 'Date', sharedBy: 'Partagé entre', everyone: 'Tout le groupe',
    addExpense: 'Ajouter une dépense', needFriends: 'Ajoutez d’abord au moins deux personnes.', remove: 'Retirer',
    summary: 'Récapitulatif', total: 'Total dépensé par le groupe', paid: 'A payé', share: 'Sa part', balance: 'Solde',
    getsBack: 'doit recevoir', owes: 'doit donner', even: 'à l’équilibre',
    settle: 'Pour équilibrer les comptes', settleLine: '{from} donne {amount} à {to}', markSettled: 'Marquer comme fait', allSettled: 'Tout le monde est à l’équilibre.',
    transfers: 'Remboursements effectués', from: 'Qui a donné', to: 'À qui', addTransfer: 'Ajouter un remboursement',
    limit: 'Vous avez atteint le nombre maximal d’éléments.',
  },
  es: {
    title: 'Gastos compartidos', hint: 'Apunta quién pagó y para quién: la app calcula quién debe cuánto a quién. Ningún pago pasa por la app.',
    friends: 'Quién participa', friend: 'Nombre', addFriend: 'Añadir persona', inUse: 'No se puede quitar: aparece en un gasto o en un reembolso.',
    expenses: 'Gastos del grupo', description: 'Qué', amount: 'Importe', paidBy: 'Pagado por', date: 'Fecha', sharedBy: 'Dividido entre', everyone: 'Todo el grupo',
    addExpense: 'Añadir gasto', needFriends: 'Añade primero al menos dos personas.', remove: 'Quitar',
    summary: 'Resumen', total: 'Total gastado por el grupo', paid: 'Ha pagado', share: 'Su parte', balance: 'Saldo',
    getsBack: 'debe recibir', owes: 'debe dar', even: 'en paz',
    settle: 'Para cuadrar las cuentas', settleLine: '{from} da {amount} a {to}', markSettled: 'Marcar como hecho', allSettled: 'Estáis todos en paz.',
    transfers: 'Reembolsos hechos', from: 'Quién dio', to: 'A quién', addTransfer: 'Añadir reembolso',
    limit: 'Has alcanzado el número máximo de elementos.',
  },
  de: {
    title: 'Geteilte Ausgaben', hint: 'Tragt ein, wer bezahlt hat und für wen: Die App rechnet aus, wer wem wie viel schuldet. Keine Zahlung läuft über die App.',
    friends: 'Wer dabei ist', friend: 'Name', addFriend: 'Person hinzufügen', inUse: 'Kann nicht entfernt werden: kommt in einer Ausgabe oder Rückzahlung vor.',
    expenses: 'Ausgaben der Gruppe', description: 'Wofür', amount: 'Betrag', paidBy: 'Bezahlt von', date: 'Datum', sharedBy: 'Geteilt zwischen', everyone: 'Ganze Gruppe',
    addExpense: 'Ausgabe hinzufügen', needFriends: 'Fügt zuerst mindestens zwei Personen hinzu.', remove: 'Entfernen',
    summary: 'Übersicht', total: 'Gesamtausgaben der Gruppe', paid: 'Hat bezahlt', share: 'Eigener Anteil', balance: 'Saldo',
    getsBack: 'bekommt', owes: 'schuldet', even: 'ausgeglichen',
    settle: 'Zum Ausgleichen', settleLine: '{from} gibt {to} {amount}', markSettled: 'Als erledigt markieren', allSettled: 'Alle sind ausgeglichen.',
    transfers: 'Erfolgte Rückzahlungen', from: 'Wer gegeben hat', to: 'An wen', addTransfer: 'Rückzahlung hinzufügen',
    limit: 'Ihr habt die maximale Anzahl an Einträgen erreicht.',
  },
};
export function splitCopy(locale: string): SplitCopy {
  return copies[(Object.hasOwn(copies, locale) ? locale : 'it') as CelebrationLocale];
}
