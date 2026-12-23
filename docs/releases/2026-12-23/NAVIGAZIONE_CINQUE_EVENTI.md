# Navigazione dei cinque eventi — candidato del 23 dicembre 2026

## Comportamento implementato

- La Preview conserva una sola destinazione per ciascun evento selezionato dal server. Compleanno e 50 anni tornano al proprio planner anche dalla scelta evento, dalle impostazioni, dall'ingresso ordinario e da una dashboard condivisa aperta per errore.
- L'elenco iniziale mostra gli eventi salvati con nome e tipo; la pagina di una festa mostra anche il nome dell'evento attivo. I tipi sono tradotti nelle cinque lingue.
- Matrimonio, Battesimo e Diciottesimo hanno un collegamento I tuoi eventi verso lo stesso elenco privato. Il collegamento non cambia la selezione server e conserva le protezioni delle modifiche non salvate dei singoli planner.
- Il selettore di creazione della Preview propone anche i tre percorsi esistenti: Matrimonio e Diciottesimo aprono la configurazione dedicata, Battesimo apre il proprio planner con l'azione Nuovo battesimo. Non viene introdotta una seconda API di creazione per questi eventi.
- Nel Compleanno e nei 50 anni, i collegamenti rapidi raggiungono riepilogo, spese, invitati, contatti e dettagli. Il salto tra sezioni conserva i moduli aperti; il collegamento ai dettagli riapre il relativo pannello se chiuso.
- La selezione confermata dal server continua a navigare anche quando il browser rifiuta localStorage. Una risposta con un'identità diversa da quella richiesta continua a essere rifiutata.

## Perimetro

Il contesto di navigazione privata è fornito dal layout server solo quando CELEBRATION_PREVIEW=1 e VERCEL_ENV non è production. Fuori da quel contesto rimangono i percorsi pubblici e le capability esistenti. Il flag del Diciottesimo è limitato allo stesso branch Preview cloud/restart-20261215, collegato al backend dedicato qrfvnvixmbqtezrzjpeu. Nessun aggiornamento del registro pubblico, migrazione, copia di utenti o modifica dei dati personali.

L'applicazione di questo lotto richiede una nuova build Preview. Il precedente link del 21 dicembre rimane il candidato già verificato finché non viene consegnato il nuovo deployment identificato.

## Verifiche e stato del candidato

TypeScript e build locali PASS. Controlli mirati di routing, selezione, identità, cache opzionale e protezione fuori dalla Preview PASS. La verifica generale ha rilevato un contratto di test da allineare: il probe anonimo ora abilita esplicitamente le API private per continuare a richiedere 401, mentre le suite delle route verificano separatamente i 404 dei flag disabilitati e di Production. Non sono state allargate le risposte anonime ammesse.

Suite generale finale PASS: 1151 test in 166 suite, nessun test fallito o sospeso. Lint dei file interessati PASS. Ciclo browser remoto in verifica. Il nuovo scenario browser prepara cinque eventi sintetici sul solo stack locale usa e getta, poi prova scelta, ingresso ordinario e ritorno nelle cinque lingue a 360/390px. Il workflow conserva i controlli di isolamento e pulizia. Gli scenari delle feste verificano anche i salti di sezione con una modifica non salvata e la riapertura dei dettagli.

Questo checkpoint è un candidato in QA: il PASS browser e il deployment finale saranno registrati con i relativi identificatori. Safari/iOS reale non certificato. Gate di recupero configurazioni e rilascio Production ancora STOP.
