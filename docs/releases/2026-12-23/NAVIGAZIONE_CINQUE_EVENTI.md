# Navigazione dei cinque eventi — PASS del 23 dicembre 2026

## Comportamento implementato

- La Preview conserva una sola destinazione per ciascun evento selezionato dal server. Compleanno e 50 anni tornano al proprio planner anche dalla scelta evento, dalle impostazioni, dall'ingresso ordinario e da una dashboard condivisa aperta per errore.
- L'elenco iniziale mostra gli eventi salvati con nome e tipo; la pagina di una festa mostra anche il nome dell'evento attivo. I tipi sono tradotti nelle cinque lingue.
- Matrimonio, Battesimo e Diciottesimo hanno un collegamento I tuoi eventi verso lo stesso elenco privato. Il collegamento non cambia la selezione server e conserva le protezioni delle modifiche non salvate dei singoli planner.
- Il selettore di creazione della Preview propone anche i tre percorsi esistenti: Matrimonio e Diciottesimo aprono la configurazione dedicata, Battesimo apre il proprio planner con l'azione Nuovo battesimo. Non viene introdotta una seconda API di creazione per questi eventi.
- Nel Compleanno e nei 50 anni, i collegamenti rapidi raggiungono riepilogo, spese, invitati, contatti e dettagli. Il salto tra sezioni conserva i moduli aperti; il collegamento ai dettagli riapre il relativo pannello se chiuso.
- La selezione confermata dal server continua a navigare anche quando il browser rifiuta localStorage. Una risposta con un'identità diversa da quella richiesta continua a essere rifiutata.

## Perimetro

Il contesto di navigazione privata è fornito dal layout server solo quando CELEBRATION_PREVIEW=1 e VERCEL_ENV non è production. Fuori da quel contesto rimangono i percorsi pubblici e le capability esistenti. Il flag del Diciottesimo è limitato allo stesso branch Preview cloud/restart-20261215, collegato al backend dedicato qrfvnvixmbqtezrzjpeu. Nessun aggiornamento del registro pubblico, migrazione, copia di utenti o modifica dei dati personali.

Nuova Preview READY: https://il-budget-degli-sposi-6obu5bq8v-rzirafi87-archs-projects.vercel.app/it/anteprima/feste. Deployment dpl_CuAGEJqp8HpK9tRy4cKvu52FALfB sul codice aae9beb4b906e96503ccaff0eead3a123f5c719a, target Preview. L'ingresso pubblicato è stato aperto nel browser: visibili i cinque tipi e il login, senza acquisire credenziali o modificare dati personali.

## Verifiche e stato del candidato

TypeScript e build locali PASS. Controlli mirati di routing, selezione, identità, cache opzionale e protezione fuori dalla Preview PASS. La verifica generale ha rilevato un contratto di test da allineare: il probe anonimo ora abilita esplicitamente le API private per continuare a richiedere 401, mentre le suite delle route verificano separatamente i 404 dei flag disabilitati e di Production. Non sono state allargate le risposte anonime ammesse.

Suite generale finale PASS: 1151 test in 166 suite, nessun test fallito o sospeso. Lint dei file interessati PASS. Ciclo browser remoto PASS sullo stesso codice: run51337497269, job158600041402; 24 test passati. La matrice dei cinque eventi copre scelta autorizzata, ingresso ordinario e ritorno nelle cinque lingue a 360/390px (50 combinazioni). La suite generale remota conferma 1151 test/166 suite; 49 controlli PGlite e prove SQL/concorrenza PASS. Il nuovo scenario browser prepara cinque eventi sintetici sul solo stack locale usa e getta, poi prova scelta, ingresso ordinario e ritorno nelle cinque lingue a 360/390px. Il workflow conserva i controlli di isolamento e pulizia. Gli scenari delle feste verificano anche i salti di sezione con una modifica non salvata e la riapertura dei dettagli.

Workflow terminale SUCCESS; log dei job synthetic/full-schema letti. Pulizia delle fixture e distruzione dello stack usa e getta PASS. Evidenze strutturate: ESITO_NAVIGAZIONE_CINQUE_EVENTI.json. Il job recovery-inputs ha rilevato entrambi gli input protetti assenti: il suo SUCCESS certifica soltanto il controllo di presenza, non un ripristino completo. Safari/iOS reale non certificato. Gate di recupero configurazioni e rilascio Production ancora STOP.

## Coordinamento delle attività successive

Osservato anche il deployment READY del branch separato feature/prewedding-events-20261221 su ab13cf26f6ad8c8c08ef48c466f8bc30625b63b9. Non è il candidato di questa verifica e non è stato integrato o modificato. Prima di lavorare sugli addii al celibato/nubilato, leggerne lo stato e confrontarlo con i pacchetti aggiornati per evitare una seconda implementazione concorrente.
