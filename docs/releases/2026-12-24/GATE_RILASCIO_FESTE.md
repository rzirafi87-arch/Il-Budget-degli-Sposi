# Gate di rilascio delle feste (24 dicembre 2026)

Stato: **rilasciato il 24 dicembre 2026** su richiesta del proprietario ("Pubblica le varie feste e gli eventi", dopo aver letto dei 9 aggiornamenti al database). Costo zero.

## Cosa è stato verificato
- Branch `claude/feste-main-integration` = main attuale (e9a6962) + feste (#100, #101, #106). PR #107, bozza, da non unire senza il sì esplicito del proprietario.
- Production (vsguhivizuneylqhygfk), sola lettura: 60 migrazioni, identiche a main. `can_access_event` ha già il corpo finale basato sull'attore.
- TypeScript pulito e 1.199 test Jest passati sul merge.
- CI isolata: esito nella PR #107 (vedi "Evidenze").

## Cosa farebbe un merge su main
Dalla #104 l'integrazione Supabase applica da sola a Production ogni migrazione nuova di main. Un merge della #107 applicherebbe queste 9, nell'ordine:

| Versione | Nome | Cosa cambia |
| --- | --- | --- |
| 20261125100634 | baptism_revision_parent_cascade_guard | sostituisce la funzione trigger del Battesimo |
| 20261125102641 | eighteenth_party_plan_revision | nuova tabella `eighteenth_party_plans`, 1 funzione |
| 20261125104656 | eighteenth_partial_payments | 1 funzione nuova |
| 20261129084925 | celebration_party_plans | nuova tabella `celebration_party_plans`, 2 funzioni |
| 20261215153635 | celebration_preview_create | 1 funzione nuova |
| 20261215175000 | celebration_workspace | 2 tabelle nuove, 3 funzioni, trigger su events, expenses, guests, saved_suppliers, saved_locations, event_private_catalog_records |
| 20261221090000 | prewedding_celebration_support | sostituisce funzioni delle feste |
| 20261223190000 | ceremony_celebration_support | sostituisce funzioni delle feste |
| 20261224090000 | ceremony_guest_details | colonna facoltativa `guests.ceremony_rsvp`, 2 funzioni |

Nessuna di queste modifica o cancella righe esistenti. I nuovi trigger sulle tabelle esistenti aggiornano solo il contatore di versione delle feste.

Due migrazioni del branch delle feste **non** vanno rilasciate e sono state tolte: `20261119201651_event_access_nonempty_email` e `20261125093000_restore_actor_authorization_wrapper`. Insieme non cambiano nulla, perché Production ha già il risultato finale. La prima, applicata da sola, riaprirebbe per un attimo il problema del JWT con email vuota.

Anche dopo il merge le feste restano invisibili in Production: pagina e API rispondono solo con `CELEBRATION_PREVIEW=1` e `VERCEL_ENV` diverso da `production`. Diventano visibili al pubblico solo modificando quel controllo, con una decisione separata. Il merge porta invece in pubblico due piccole modifiche già provate in anteprima: categorie guidate nel modulo spese per il Diciottesimo e voci suggerite nel Battesimo.

## Procedura di ritorno indietro
1. Codice: in Vercel promuovere di nuovo il deployment Production precedente al merge (Instant Rollback). Le feste sono nascoste in Production, quindi questo passo da solo basta per l'interfaccia.
2. Database, solo se serve davvero: eseguire `scripts/rollback/feste-release-rollback.sql` sul database di Production, con il sì del proprietario. Toglie gli oggetti aggiunti dalle 9 migrazioni, ripristina la funzione del Battesimo com'era e cancella le 9 righe dal registro delle migrazioni.
   - Si perdono solo i dati creati dalle funzioni nuove: piani delle feste, versioni e richieste del workspace, piani del Diciottesimo e la risposta alla cerimonia degli invitati. Eventi, spese e invitati restano.
3. Prima del merge: esportare uno schema di Production (sola lettura) da confrontare dopo l'eventuale ritorno indietro.

La CI isolata prova questa procedura a ogni esecuzione: dopo i test nel browser esegue lo script con dati presenti, controlla che i conteggi di eventi, spese, invitati e utenti non cambino, confronta lo schema con quello di Production registrato prima delle 9 migrazioni, riesegue lo script una seconda volta e infine riapplica il rilascio.

## Cosa blocca davvero il rilascio
1. **Sì esplicito del proprietario sul merge della #107**, perché è anche un rilascio del database di Production.
2. **Backup**: eccezione accettata in `docs/releases/2026-12-23/BACKUP_ESITO.md`, non un PASS. L'export Auth cifrato (run 51387669285) scade il 30 dicembre 2026 verso le 17:55 ora italiana e va scaricato da GitHub prima di quella data.
3. **Riscontro dei tester privati**: le istruzioni sono pronte (`docs/releases/2026-12-23/TESTER_PRIVATI.md`), ma non ci sono ancora esiti. Safari e iOS non sono certificati; l'accesso dal link condivisibile non è stato provato da qui.
4. **Pubblicazione delle feste**: richiede in più una decisione su quando togliere il controllo di Production. Non fa parte di questo merge.

## Evidenze
- PR #107 unita: main = b8c1f41 (testa del branch bcab902).
- CI su bcab902, tutte verdi: Celebrations isolated 51571302191 (ritorno indietro con 1 evento, 1 spesa, 1 invitato, 1 utente: conteggi invariati, schema identico, seconda esecuzione ok), CI 51571302387, Playwright i18n 51571302198, Production smoke 51571302166, Release checkpoint 51571302233, Database Rebuild 51571302171, Branch 53 51571302231, Branch 54 51571302238.
- Production prima del merge: 60 migrazioni (ultima 20261123131956); 16 utenti, 27 eventi, 764 spese, 0 invitati; impronta schema 8d23267e (2.974 righe, `scripts/rollback/schema-fingerprint.sql`).
- Production dopo il merge: 69 migrazioni, le 9 attese; conteggi e impronte di utenti, eventi e spese identici; funzioni del workspace uguali ai file (read da22df6c, mutate 66b57e87).
- Deploy del merge con feste spente: dpl_7iFmtEACBmdmi6Vg1W93vrcd8qiD, `/it/anteprima/feste` = 404.
- Accensione: variabili Production `CELEBRATIONS_PUBLIC=1` e `NEXT_PUBLIC_EIGHTEENTH_PREVIEW=1`, nuovo deploy dpl_AhfUoFrvitVgCJjpcQjmCxkm9f64 su il-budget-degli-sposi.vercel.app. `/it/anteprima/feste` = 200, API workspace senza accesso = 401, home = 200.
- Ritorno indietro del codice: dpl_6L8YLW5GeQt7piBp3apGorgGuTsQ (e9a6962). Per spegnere solo le feste: togliere `CELEBRATIONS_PUBLIC` e rifare il deploy.

## Limiti
- Il percorso con accesso (creazione di una festa con un account vero) non è stato provato su Production da qui, per non creare account o dati nel database reale. È provato in CI e nell'anteprima.
- Safari e iOS non certificati. L'indirizzo resta `/anteprima/feste`.
- Il dominio ilbudgetdeglisposi.it non esiste: nel codice compare negli indirizzi email di privacy e contatti, in package.json e come riserva del Breadcrumb. Va deciso quali indirizzi email usare.
