import type { CelebrationLocale } from './model';

const it = {
  title: 'Dettagli di questo evento', saveHint: 'Si salvano con il pulsante Salva in fondo alla pagina.',
  proclamation: 'Proclamazione', proclamationHint: 'Data, ora e luogo della proclamazione, indipendenti dalla festa. Compaiono nell’invito.', date: 'Data', time: 'Ora', place: 'Luogo', procDate: 'Data della proclamazione', procTime: 'Ora della proclamazione', procPlace: 'Luogo della proclamazione',
  sponsor: 'Padrino o madrina', sponsorName: 'Nome', godfather: 'Padrino', godmother: 'Madrina', sponsorHint: 'Resta privato: non compare nell’invito.',
  families: 'Famiglie e rimborsi', advancedBy: 'Chi anticipa i pagamenti ai fornitori', familyA: 'Famiglia A', familyB: 'Famiglia B',
  paidShare: 'Quota dei pagamenti già fatti', reimbursed: 'Rimborsato finora', owes: '{family} deve ancora rimborsare', settled: 'Le due famiglie sono in pari.', overpaid: 'Rimborsato oltre la quota',
  addReimbursement: 'Aggiungi rimborso', from: 'Chi rimborsa', amount: 'Importo', note: 'Nota', remove: 'Rimuovi',
  team: 'Squadra e ruoli', member: 'Nome', role: 'Ruolo', addMember: 'Aggiungi persona', roles: { lead: 'Responsabile', organizer: 'Organizzazione', approver: 'Approva il budget', contributor: 'Collabora' },
  approval: 'Approvazione del budget', status: 'Stato', statuses: { draft: 'Bozza', pending: 'In attesa', approved: 'Approvato', rejected: 'Da rivedere' }, approvedBy: 'Approvato da', approvalDate: 'Data',
  approvalOk: 'Il budget approvato copre le spese impegnate.', approvalExceeded: 'Le spese impegnate superano il budget approvato: serve una nuova approvazione.',
  funds: 'Sponsor, promesse e somme ricevute', fundHint: 'Tenuti separati dalle spese. L’app non incassa né invia pagamenti.', kind: 'Tipo', kinds: { sponsorship: 'Sponsorizzazione', pledge: 'Promessa', received: 'Somma ricevuta' }, source: 'Da chi', addFund: 'Aggiungi voce',
  net: 'Saldo (sponsor e somme ricevute meno spese pagate)', pledgesOpen: 'Promesse da incassare', limit: 'Hai raggiunto il numero massimo di voci.', summaryError: 'Riepilogo non disponibile: ricarica la pagina.',
};
type DetailsCopy = typeof it;
const copies: Record<CelebrationLocale, DetailsCopy> = {
  it,
  en: {
    title: 'Details of this event', saveHint: 'They are saved with the Save button at the bottom of the page.',
    proclamation: 'Graduation ceremony', proclamationHint: 'Date, time and place of the graduation ceremony, separate from the party. They appear on the invitation.', date: 'Date', time: 'Time', place: 'Place', procDate: 'Ceremony date', procTime: 'Ceremony time', procPlace: 'Ceremony place',
    sponsor: 'Sponsor (godfather or godmother)', sponsorName: 'Name', godfather: 'Godfather', godmother: 'Godmother', sponsorHint: 'Stays private: not on the invitation.',
    families: 'Families and reimbursements', advancedBy: 'Who pays suppliers up front', familyA: 'Family A', familyB: 'Family B',
    paidShare: 'Share of payments made', reimbursed: 'Reimbursed so far', owes: '{family} still has to reimburse', settled: 'The two families are even.', overpaid: 'Reimbursed beyond the share',
    addReimbursement: 'Add reimbursement', from: 'Who reimburses', amount: 'Amount', note: 'Note', remove: 'Remove',
    team: 'Team and roles', member: 'Name', role: 'Role', addMember: 'Add person', roles: { lead: 'Lead', organizer: 'Organizing', approver: 'Approves the budget', contributor: 'Contributes' },
    approval: 'Budget approval', status: 'Status', statuses: { draft: 'Draft', pending: 'Pending', approved: 'Approved', rejected: 'To be revised' }, approvedBy: 'Approved by', approvalDate: 'Date',
    approvalOk: 'The approved budget covers the committed costs.', approvalExceeded: 'Committed costs exceed the approved budget: a new approval is needed.',
    funds: 'Sponsors, pledges and amounts received', fundHint: 'Kept apart from expenses. The app does not collect or send payments.', kind: 'Type', kinds: { sponsorship: 'Sponsorship', pledge: 'Pledge', received: 'Amount received' }, source: 'From', addFund: 'Add item',
    net: 'Balance (sponsors and amounts received minus paid expenses)', pledgesOpen: 'Pledges still to collect', limit: 'You have reached the maximum number of items.', summaryError: 'Summary unavailable: reload the page.',
  },
  fr: {
    title: 'Détails de cet événement', saveHint: 'Ils sont enregistrés avec le bouton Enregistrer en bas de la page.',
    proclamation: 'Proclamation', proclamationHint: 'Date, heure et lieu de la proclamation, indépendants de la fête. Ils figurent sur l’invitation.', date: 'Date', time: 'Heure', place: 'Lieu', procDate: 'Date de la proclamation', procTime: 'Heure de la proclamation', procPlace: 'Lieu de la proclamation',
    sponsor: 'Parrain ou marraine', sponsorName: 'Nom', godfather: 'Parrain', godmother: 'Marraine', sponsorHint: 'Reste privé : n’apparaît pas sur l’invitation.',
    families: 'Familles et remboursements', advancedBy: 'Qui avance les paiements aux prestataires', familyA: 'Famille A', familyB: 'Famille B',
    paidShare: 'Part des paiements effectués', reimbursed: 'Remboursé jusqu’ici', owes: '{family} doit encore rembourser', settled: 'Les deux familles sont à égalité.', overpaid: 'Remboursé au-delà de la part',
    addReimbursement: 'Ajouter un remboursement', from: 'Qui rembourse', amount: 'Montant', note: 'Note', remove: 'Supprimer',
    team: 'Équipe et rôles', member: 'Nom', role: 'Rôle', addMember: 'Ajouter une personne', roles: { lead: 'Responsable', organizer: 'Organisation', approver: 'Approuve le budget', contributor: 'Contribue' },
    approval: 'Approbation du budget', status: 'Statut', statuses: { draft: 'Brouillon', pending: 'En attente', approved: 'Approuvé', rejected: 'À revoir' }, approvedBy: 'Approuvé par', approvalDate: 'Date',
    approvalOk: 'Le budget approuvé couvre les dépenses engagées.', approvalExceeded: 'Les dépenses engagées dépassent le budget approuvé : une nouvelle approbation est nécessaire.',
    funds: 'Sponsors, promesses et sommes reçues', fundHint: 'Séparés des dépenses. L’application n’encaisse ni n’envoie de paiements.', kind: 'Type', kinds: { sponsorship: 'Parrainage', pledge: 'Promesse', received: 'Somme reçue' }, source: 'De la part de', addFund: 'Ajouter',
    net: 'Solde (sponsors et sommes reçues moins dépenses payées)', pledgesOpen: 'Promesses à encaisser', limit: 'Nombre maximal d’éléments atteint.', summaryError: 'Récapitulatif indisponible : rechargez la page.',
  },
  es: {
    title: 'Detalles de este evento', saveHint: 'Se guardan con el botón Guardar al final de la página.',
    proclamation: 'Acto de graduación', proclamationHint: 'Fecha, hora y lugar del acto, independientes de la fiesta. Aparecen en la invitación.', date: 'Fecha', time: 'Hora', place: 'Lugar', procDate: 'Fecha del acto', procTime: 'Hora del acto', procPlace: 'Lugar del acto',
    sponsor: 'Padrino o madrina', sponsorName: 'Nombre', godfather: 'Padrino', godmother: 'Madrina', sponsorHint: 'Es privado: no aparece en la invitación.',
    families: 'Familias y reembolsos', advancedBy: 'Quién adelanta los pagos a proveedores', familyA: 'Familia A', familyB: 'Familia B',
    paidShare: 'Parte de los pagos realizados', reimbursed: 'Reembolsado hasta ahora', owes: '{family} aún debe reembolsar', settled: 'Las dos familias están en paz.', overpaid: 'Reembolsado por encima de su parte',
    addReimbursement: 'Añadir reembolso', from: 'Quién reembolsa', amount: 'Importe', note: 'Nota', remove: 'Eliminar',
    team: 'Equipo y funciones', member: 'Nombre', role: 'Función', addMember: 'Añadir persona', roles: { lead: 'Responsable', organizer: 'Organización', approver: 'Aprueba el presupuesto', contributor: 'Colabora' },
    approval: 'Aprobación del presupuesto', status: 'Estado', statuses: { draft: 'Borrador', pending: 'Pendiente', approved: 'Aprobado', rejected: 'Por revisar' }, approvedBy: 'Aprobado por', approvalDate: 'Fecha',
    approvalOk: 'El presupuesto aprobado cubre los gastos comprometidos.', approvalExceeded: 'Los gastos comprometidos superan el presupuesto aprobado: hace falta una nueva aprobación.',
    funds: 'Patrocinios, promesas y sumas recibidas', fundHint: 'Separados de los gastos. La app no cobra ni envía pagos.', kind: 'Tipo', kinds: { sponsorship: 'Patrocinio', pledge: 'Promesa', received: 'Suma recibida' }, source: 'De quién', addFund: 'Añadir',
    net: 'Saldo (patrocinios y sumas recibidas menos gastos pagados)', pledgesOpen: 'Promesas por cobrar', limit: 'Has alcanzado el número máximo de elementos.', summaryError: 'Resumen no disponible: recarga la página.',
  },
  de: {
    title: 'Details dieser Veranstaltung', saveHint: 'Sie werden mit der Schaltfläche Speichern unten auf der Seite gespeichert.',
    proclamation: 'Abschlussfeier', proclamationHint: 'Datum, Uhrzeit und Ort der Abschlussfeier, unabhängig von der Party. Sie stehen in der Einladung.', date: 'Datum', time: 'Uhrzeit', place: 'Ort', procDate: 'Datum der Abschlussfeier', procTime: 'Uhrzeit der Abschlussfeier', procPlace: 'Ort der Abschlussfeier',
    sponsor: 'Pate oder Patin', sponsorName: 'Name', godfather: 'Pate', godmother: 'Patin', sponsorHint: 'Bleibt privat: steht nicht in der Einladung.',
    families: 'Familien und Erstattungen', advancedBy: 'Wer die Dienstleister vorab bezahlt', familyA: 'Familie A', familyB: 'Familie B',
    paidShare: 'Anteil an den geleisteten Zahlungen', reimbursed: 'Bisher erstattet', owes: '{family} muss noch erstatten', settled: 'Beide Familien sind quitt.', overpaid: 'Mehr als der Anteil erstattet',
    addReimbursement: 'Erstattung hinzufügen', from: 'Wer erstattet', amount: 'Betrag', note: 'Notiz', remove: 'Entfernen',
    team: 'Team und Rollen', member: 'Name', role: 'Rolle', addMember: 'Person hinzufügen', roles: { lead: 'Leitung', organizer: 'Organisation', approver: 'Gibt das Budget frei', contributor: 'Wirkt mit' },
    approval: 'Budgetfreigabe', status: 'Status', statuses: { draft: 'Entwurf', pending: 'Ausstehend', approved: 'Freigegeben', rejected: 'Zu überarbeiten' }, approvedBy: 'Freigegeben von', approvalDate: 'Datum',
    approvalOk: 'Das freigegebene Budget deckt die gebuchten Kosten.', approvalExceeded: 'Die gebuchten Kosten übersteigen das freigegebene Budget: Eine neue Freigabe ist nötig.',
    funds: 'Sponsoren, Zusagen und erhaltene Beträge', fundHint: 'Getrennt von den Ausgaben. Die App zieht keine Zahlungen ein und sendet keine.', kind: 'Art', kinds: { sponsorship: 'Sponsoring', pledge: 'Zusage', received: 'Erhaltener Betrag' }, source: 'Von wem', addFund: 'Hinzufügen',
    net: 'Saldo (Sponsoren und erhaltene Beträge minus bezahlte Ausgaben)', pledgesOpen: 'Offene Zusagen', limit: 'Die Höchstzahl an Einträgen ist erreicht.', summaryError: 'Übersicht nicht verfügbar: Seite neu laden.',
  },
};
export function detailsCopy(locale: string): DetailsCopy {
  return copies[(Object.hasOwn(copies, locale) ? locale : 'it') as CelebrationLocale];
}
