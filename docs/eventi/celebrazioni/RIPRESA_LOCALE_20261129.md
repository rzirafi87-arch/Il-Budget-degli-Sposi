# Ripresa locale — 29 novembre 2026

Stato: **INCOMPLETO, non attivare su dati condivisi**. I PASS precedenti rimangono limitati ai rispettivi SHA, ambienti e scenari.

## Base e conservazione
- PR99 e `feature/celebrations-20261129` verificati con `ls-remote`: entrambi `3506cb245c2c339dbcfe04ae203c7594badf0212`.
- Cartella iniziale su `docs/handoff@83af8d8e`, nessun file tracciato modificato all'avvio; `.playwright-results-b54/` non tracciata conservata.
- `AGENTS.md` assente nella radice locale, nei genitori consultati e nella radice della HEAD PR99. Nessun file omonimo tracciato trovato nel worktree.
- Lavoro separato in `.worktrees/celebrations-20261129`, branch `codex/celebrations-continue-20261129`. Nessun reset, sovrascrittura delle configurazioni o cambio del branch iniziale.

## Implementazione salvata
- `020767b3`: API `POST /api/my/celebration-create` e funzione SQL `create_celebration`. Creazione evento/piano atomica; UUID della richiesta usato per retry, identità proprietario derivata dalla sessione; conflitto sui retry con payload diverso; cookie solo dopo conferma della transazione. Errori senza dettagli backend.
- `484c3c7b`: modulo di creazione in cinque lingue, richiesta identica al retry dopo errore ambiguo, accesso ai cinque moduli condivisi sotto `/[locale]/anteprima/feste/moduli/[module]`. Verifica dell'identità prima del mount e soppressione delle risposte obsolete. Flag server `CELEBRATION_PREVIEW=1` necessario per tutte le nuove route/API; capability pubbliche invariate.
- Invitati usa la presentazione festa anche per birthday/fifty; budget usa il tipo evento autorevole restituito da expenses, anziché localStorage. Collegamenti disabilitati durante modifiche al planner.
- Migrazione nuova `20261129120000_create_celebration.sql` applicata soltanto alla fixture sintetica WASM; nessuna migrazione remota.

## Verifiche
- 79 test in 9 suite PASS: dominio, copy, planner, creazione UI/API, wrapper moduli, gate route e budget approvato. Il primo tentativo ha individuato un riferimento residuo al vecchio nome della variabile budget; corretto e suite budget rieseguita PASS.
- Regressioni condivise: 48 test PASS nelle quattro suite `branch50FinancialAuthorization`, `branch50FinancialLinking`, `branch49PlanningAuthorization`, `api/my/guests` (esecuzione insieme alla suite budget inizialmente fallita; nessun fallimento nelle quattro suite).
- Drill PostgreSQL WASM PGlite 0.6.1: 48 verifiche PASS. Include ACL, autorizzazione, revisione, retry creazione senza duplicati, payload modificato rifiutato, rollback dopo inserimento evento, piano persistito riletto e isolamento del secondo evento. Fixture minima, istanza in memoria: non certifica schema Supabase completo, riavvio persistente o concorrenza multi-connessione.
- Dipendenze applicative locali riusate tramite junction nel solo worktree, senza installazioni sulla cartella iniziale. Next disponibile 16.3.6, mentre package.json richiede ^16.3.8: verifica locale non equivalente a `npm ci` dal lockfile.
- Docker CLI disponibile ma engine Linux non avviato. Stack Supabase completo non verificato. Runtime WASM installato solo in `.scratch/celebration-sql` del worktree, non tracciato.
- Build Turbopack NON PASS: rifiuta la junction verso dipendenze fuori dalla root del worktree. Tentativo Webpack separato, risultato terminale da registrare sotto.
- TypeScript finale PASS dopo aggiunta dei moduli; `git diff --check` PASS. Validazioni UTF-8, mojibake, pattern segreti e codifica configurazioni PASS. Webpack nel sandbox interrotto da EPERM sulla creazione di una directory `.next`; secondo tentativo locale con permessi estesi terminato FAIL: import `node:crypto` da `catalogContributions.ts` attraverso `ContributionPanel.tsx`/`chiese/page.tsx`, file non modificati in questa ripresa. Nessun PASS build attribuito al nuovo candidato. Non è una prova di regressione rispetto al build canonico precedente: bundler e dipendenze locali differiscono.

## Salvataggio remoto verificato
Branch remoto `codex/celebrations-continue-20261129` pubblicato e riletto a `e36b2447385c5a81fd6eb18d7bdf3813a2b1f191` (codice `484c3c7b`, primo checkpoint documentale). PR99 e il suo branch riletti invariati a `3506cb245c2c339dbcfe04ae203c7594badf0212`. Nessuna riscrittura del branch condiviso e nessun merge. Questo aggiornamento documentale viene salvato con commit successivo sul medesimo branch. Nessun nuovo PASS CI remoto dichiarato.

## Residui e prossima azione esatta
1. Installazione pulita dal lockfile nel worktree e build canonica; stack temporaneo con schema completo e servizi Auth disponibili, esclusivamente sintetico. Non usare configurazioni remote Production.
2. Verificare flusso browser autenticato creazione -> reload -> budget -> acconti/saldi -> invitati -> selezioni fornitori/location per birthday e fifty, con due proprietari e due eventi dello stesso proprietario.
3. Prima di attivare moduli su dati condivisi: completare i controlli di evento atteso per le mutazioni dei moduli riusati e il caso di cambio evento in un'altra scheda fra lettura e salvataggio. Il wrapper certifica solo il mount iniziale; non equivale a isolamento completo delle mutazioni condivise.
4. I link interni dei moduli riusati possono ancora uscire dall'anteprima e incontrare il guard pubblico COMING_SOON: completare navigazione e ritorno al planner nel perimetro isolato.
5. Nessun PASS browser, persistenza dopo riavvio, stack completo o QA funzionale complessivo attribuito in questa ripresa. Backup configurazioni rimane STOP; Safari/iOS reale non certificato.

Nessun costo attivato, merge, deploy Production, configurazione remota o scrittura su database condivisi. Nessun segreto copiato nel worktree o nelle evidenze.
