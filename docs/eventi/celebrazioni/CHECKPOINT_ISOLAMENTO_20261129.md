# Isolamento richieste e persistenza dopo riapertura — 29 novembre 2026

Stato complessivo: **INCOMPLETO, nessuna attivazione pubblica**. Questo checkpoint supera soltanto i residui di build locale, controllo dell'evento mostrato e riapertura WASM del checkpoint RIPRESA_LOCALE_20261129; conserva gli altri limiti e i PASS storici nel loro perimetro.

## Candidato recuperabile
- Branch: `codex/celebrations-continue-20261129`.
- Codice: `c1e2e006` (contesto delle richieste e separazione import client/server), `4b5863179b46d85d24d62cd58a030f6198105fa3` (preservazione saldo, riapertura e smoke HTTP). Entrambi pubblicati su GitHub.
- Base PR99 verificata in precedenza: `3506cb245c2c339dbcfe04ae203c7594badf0212`; branch condiviso non modificato. Nessun merge.
- Coordinamento dell'intero progetto e continuità della stessa chat locale fissati nel piano operativo. Nessun comando successivo richiesto per attività tecniche già autorizzate.

## Modifiche
- `EventRequestScope` e `useEventFetch` legano le richieste dei cinque moduli e dei controlli spese/pagamenti all'ID mostrato tramite `X-Expected-Event-Id`. Nessun override globale di fetch, localStorage o cookie. Nessun ID aggiunto a richieste esterne.
- L'evento corrente rimane scelto e autorizzato dal resolver server: l'header viene confrontato dopo la risoluzione, non seleziona eventi e non concede accesso. Un cambio A -> B in un'altra scheda produce `409 EVENT_CHANGED` sulle richieste ancora riferite ad A. I resolver financial/planning ereditano il confronto; guest snapshot e PATCH spesa ricevono la richiesta originale; anche il wrapper API per i tavoli confronta l'evento mostrato.
- Le richieste ordinarie senza header rimangono compatibili. Non si tratta di un obbligo globale dell'header per tutte le API legacy.
- Creazione e approvazione spesa birthday/fifty non impostano più automaticamente il pagato all'intero importo. I contratti legacy restano invariati nel codice e nei test mirati; nessun dato esistente è stato modificato.
- Spese usa il tipo evento del server; lettura fallita non è presentata come elenco vuoto. Navigazione fra i cinque moduli e ritorno al planner conserva ID e tipo nella zona anteprima. Link di dettaglio interni ai cataloghi ancora da integrare.
- Costanti dei tipi catalogo spostate in un modulo compatibile con il browser: `ContributionPanel` non importa più il modulo server contenente `node:crypto` e client di servizio. Parser e fingerprint server invariati.

## Evidenze eseguite sul candidato
| Verifica | Esito e perimetro |
|---|---|
| Dipendenze | `npm ci --ignore-scripts --no-audit --no-fund` completato nel worktree; Next 16.3.8 dal lockfile. Rimossa soltanto la junction creata nella ripresa precedente, directory originale preservata |
| Test mirati/regressioni | 171 test in 20 suite PASS, più 4 test PATCH spesa eseguiti con `--runTestsByPath` per il percorso `[id]`: totale 175 test / 21 suite. Include cinque moduli, resolver, creazione, planner, guest snapshot, financial/planning, catalogo e fetch tavoli |
| TypeScript | `npm run typecheck` PASS |
| Build canonica | `npm run build` PASS con Next 16.3.8/Turbopack, 514 pagine generate. Il primo tentativo nel sandbox è stato interrotto senza esito; due build con permessi estesi sono terminate PASS, l'ultima dopo le modifiche applicative finali |
| Validazioni prebuild | UTF-8, mojibake, pattern segreti e codifica configurazioni PASS |
| Persistenza SQL | 52 verifiche PASS con PGlite 0.6.1 su database sintetico temporaneo su disco. Chiusura e riapertura, revisioni, contenuto piano, tipo evento e acconti preesistenti riletti invariati. Cleanup limitato alla directory temporanea creata dal runner |
| Gate HTTP reale | `node scripts/tests/celebration-preview-http.mjs` PASS, 18 richieste: tre pagine in cinque lingue più GET/PATCH planner e POST creazione. Flag spento, server solo loopback, URL DB sintetico non raggiungibile e credenziali servizio rimosse dal processo. Server terminato al termine |
| Igiene Git | `git diff --check` PASS; configurazioni iniziali e `.playwright-results-b54` preservate. Runtime scratch non tracciato nel solo worktree |

Il primo test aggiunto al wrapper API usava un costruttore NextRequest vuoto del mock globale, senza header: corretto il fixture ed eseguito nuovamente PASS. I primi test POST spesa omettevano `fromDashboard`, richiesto dal contratto: fixture corretto, nessun allentamento della validazione. Due tentativi HTTP con server e client in sessioni separate non raggiungevano il loopback; il runner finale avvia server e richieste nello stesso processo di verifica e conclude PASS.

## Limiti che restano aperti
- Nessun PASS browser autenticato né stack Supabase completo, Auth reale o concorrenza multi-connessione. I test del cambio scheda sono verifiche di contesto/client e API con fixture; non un collaudo end-to-end con due sessioni reali.
- Il pagato non viene più falsamente azzerato o completato dai percorsi nuovi, ma manca ancora la registrazione dedicata, atomica e idempotente di acconti/saldi per birthday/fifty. I promemoria condivisi non certificano pagamenti effettivi; la RPC eighteenth non va riusata aggirandone i controlli di tipo.
- Il drill WASM non rappresenta lo schema Supabase completo. Il riavvio verificato riguarda la chiusura/riapertura del database WASM, non il recupero dell'intero servizio.
- Motore Docker locale non disponibile alla verifica precedente; nessuna configurazione modificata e nessun servizio condiviso usato come sostituto.
- Nessun nuovo PASS CI remoto o Preview funzionale dichiarato. Workflow esteso, ma questa ripresa non ne ha verificato un run remoto.
- Backup configurazioni Auth/Vercel rimane STOP; Safari/iOS reale non certificato. Checklist dei tre eventi precedenti conservata.

## Prossima azione esatta
Implementare e verificare su SQL sintetico la registrazione dedicata degli acconti/saldi birthday/fifty: evento e attore autorevoli, riferimento spesa dello stesso evento, limite al saldo, retry esatto senza duplicati, rifiuto di importi/payload alterati e rollback. Collegare poi il modulo spese in anteprima, completare navigazione dei dettagli catalogo e passare al collaudo autenticato sullo schema completo temporaneo quando il runtime isolato è disponibile. Prima di un'altra fase impegnativa rileggere HEAD remoti e conservare checkpoint.

Nessun costo attivato, migrazione o scrittura su DB condivisi, merge o deploy Production. Nessuna nuova migrazione aggiunta in questa fase. Nessun segreto acquisito o pubblicato.
