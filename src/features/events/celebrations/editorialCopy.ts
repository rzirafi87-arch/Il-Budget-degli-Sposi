import type { CelebrationLocale } from './model';

type EditorialCopy = {
  suggested: string; suggestedHint: string; pick: string; useProgramme: string; replaceConfirm: string;
  needDate: string; openTime: string; dayLabel: string; programmeApplied: string; privateMoment: string;
  manualDate: string; budgetTemplates: string; budgetHint: string; exampleOnly: string; addRows: string;
  addConfirm: string; nothingToAdd: string; added: string; toQuote: string; participants: string; perPerson: string; reminder: string; thanks: string; reminderMissing: string;
};
const copies: Record<CelebrationLocale, EditorialCopy> = {
  it: {
    suggested: 'Programmi suggeriti', suggestedHint: 'Scegli un modello, controlla l’anteprima e usalo come base: potrai modificare ogni voce prima di salvare.',
    pick: 'Modello', useProgramme: 'Usa questo programma', replaceConfirm: 'Il programma attuale ({count} voci) verrà sostituito. Continuare?',
    needDate: 'Inserisci prima la data dell’evento.', openTime: 'orario da definire', dayLabel: 'Giorno {n}',
    programmeApplied: 'Programma inserito: controlla e salva.', privateMoment: 'riservato',
    manualDate: 'Data da concordare', budgetTemplates: 'Spese suggerite', budgetHint: 'Le voci tipiche di questo modello. Gli importi sono solo esempi e non vengono salvati: le voci si aggiungono come preventivi da compilare.',
    exampleOnly: 'Esempio indicativo', addRows: 'Aggiungi le voci mancanti ({count})', addConfirm: 'Aggiungere {count} voci da preventivare? Le spese già presenti restano invariate.',
    nothingToAdd: 'Tutte le voci di questo modello sono già presenti.', added: 'Voci aggiunte: {count}.', toQuote: 'Da preventivare', participants: '{count} partecipanti nell’esempio', perPerson: 'Quota per confermato',
    reminder: 'Promemoria', thanks: 'Ringraziamento', reminderMissing: 'Per il promemoria servono data, ora e luogo.',

  },
  en: {
    suggested: 'Suggested programmes', suggestedHint: 'Pick a template, check the preview and use it as a starting point: you can edit every item before saving.',
    pick: 'Template', useProgramme: 'Use this programme', replaceConfirm: 'The current programme ({count} items) will be replaced. Continue?',
    needDate: 'Enter the event date first.', openTime: 'time to be set', dayLabel: 'Day {n}',
    programmeApplied: 'Programme added: check it and save.', privateMoment: 'private',
    manualDate: 'Date to be agreed', budgetTemplates: 'Suggested expenses', budgetHint: 'The usual items of this template. Amounts are only examples and are not saved: items are added as quotes to fill in.',
    exampleOnly: 'Example only', addRows: 'Add the missing items ({count})', addConfirm: 'Add {count} items to be quoted? Existing expenses stay as they are.',
    nothingToAdd: 'Every item of this template is already there.', added: 'Items added: {count}.', toQuote: 'To be quoted', participants: '{count} guests in the example', perPerson: 'Share per confirmed guest',
    reminder: 'Reminder', thanks: 'Thank-you message', reminderMissing: 'The reminder needs date, time and venue.',

  },
  fr: {
    suggested: 'Programmes suggérés', suggestedHint: 'Choisissez un modèle, vérifiez l’aperçu et utilisez-le comme base : vous pourrez modifier chaque élément avant d’enregistrer.',
    pick: 'Modèle', useProgramme: 'Utiliser ce programme', replaceConfirm: 'Le programme actuel ({count} éléments) sera remplacé. Continuer ?',
    needDate: 'Indiquez d’abord la date de l’événement.', openTime: 'horaire à définir', dayLabel: 'Jour {n}',
    programmeApplied: 'Programme ajouté : vérifiez-le et enregistrez.', privateMoment: 'privé',
    manualDate: 'Date à convenir', budgetTemplates: 'Dépenses suggérées', budgetHint: 'Les postes habituels de ce modèle. Les montants ne sont que des exemples et ne sont pas enregistrés : les postes sont ajoutés comme devis à compléter.',
    exampleOnly: 'Exemple indicatif', addRows: 'Ajouter les postes manquants ({count})', addConfirm: 'Ajouter {count} postes à chiffrer ? Les dépenses existantes ne changent pas.',
    nothingToAdd: 'Tous les postes de ce modèle sont déjà présents.', added: 'Postes ajoutés : {count}.', toQuote: 'À chiffrer', participants: '{count} invités dans l’exemple', perPerson: 'Part par invité confirmé',
    reminder: 'Rappel', thanks: 'Remerciement', reminderMissing: 'Le rappel nécessite la date, l’heure et le lieu.',

  },
  es: {
    suggested: 'Programas sugeridos', suggestedHint: 'Elige un modelo, revisa la vista previa y úsalo como base: podrás modificar cada punto antes de guardar.',
    pick: 'Modelo', useProgramme: 'Usar este programa', replaceConfirm: 'El programa actual ({count} puntos) se sustituirá. ¿Continuar?',
    needDate: 'Introduce primero la fecha del evento.', openTime: 'hora por definir', dayLabel: 'Día {n}',
    programmeApplied: 'Programa añadido: revísalo y guarda.', privateMoment: 'reservado',
    manualDate: 'Fecha por acordar', budgetTemplates: 'Gastos sugeridos', budgetHint: 'Las partidas habituales de este modelo. Los importes son solo ejemplos y no se guardan: las partidas se añaden como presupuestos por completar.',
    exampleOnly: 'Ejemplo orientativo', addRows: 'Añadir las partidas que faltan ({count})', addConfirm: '¿Añadir {count} partidas por presupuestar? Los gastos existentes no cambian.',
    nothingToAdd: 'Todas las partidas de este modelo ya están.', added: 'Partidas añadidas: {count}.', toQuote: 'Por presupuestar', participants: '{count} invitados en el ejemplo', perPerson: 'Cuota por confirmado',
    reminder: 'Recordatorio', thanks: 'Agradecimiento', reminderMissing: 'Para el recordatorio hacen falta fecha, hora y lugar.',

  },
  de: {
    suggested: 'Vorgeschlagene Abläufe', suggestedHint: 'Wähle eine Vorlage, prüfe die Vorschau und nutze sie als Grundlage: Vor dem Speichern kannst du jeden Punkt ändern.',
    pick: 'Vorlage', useProgramme: 'Diesen Ablauf verwenden', replaceConfirm: 'Der aktuelle Ablauf ({count} Punkte) wird ersetzt. Fortfahren?',
    needDate: 'Gib zuerst das Datum der Veranstaltung ein.', openTime: 'Uhrzeit offen', dayLabel: 'Tag {n}',
    programmeApplied: 'Ablauf eingefügt: prüfen und speichern.', privateMoment: 'vertraulich',
    manualDate: 'Datum nach Absprache', budgetTemplates: 'Vorgeschlagene Ausgaben', budgetHint: 'Die üblichen Posten dieser Vorlage. Beträge sind nur Beispiele und werden nicht gespeichert: Die Posten werden als auszufüllende Angebote angelegt.',
    exampleOnly: 'Nur Beispiel', addRows: 'Fehlende Posten hinzufügen ({count})', addConfirm: '{count} Posten ohne Betrag hinzufügen? Vorhandene Ausgaben bleiben unverändert.',
    nothingToAdd: 'Alle Posten dieser Vorlage sind schon vorhanden.', added: 'Hinzugefügte Posten: {count}.', toQuote: 'Angebot offen', participants: '{count} Gäste im Beispiel', perPerson: 'Anteil pro Zusage',
    reminder: 'Erinnerung', thanks: 'Dankesnachricht', reminderMissing: 'Für die Erinnerung braucht es Datum, Uhrzeit und Ort.',

  },
};
export function editorialCopy(locale: string): EditorialCopy {
  return copies[(Object.hasOwn(copies, locale) ? locale : 'it') as CelebrationLocale];
}
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
