# Anteprima privata Compleanno / 50 anni — 21 dicembre 2026

[Apri l'anteprima privata](https://il-budget-degli-sposi-c995hdd69-rzirafi87-archs-projects.vercel.app/it/anteprima/feste).

**Collegamento, collaudo funzionale e accesso personale completati.** La Preview usa il backend gratuito dedicato `qrfvnvixmbqtezrzjpeu`. L'utente ha creato il proprio account e completato il login: verificati nella Preview Le tue feste, Nuova festa ed Esci. Nessun utente reale è stato importato. L'identità temporanea usata nei controlli è stata rimossa dopo il logout; l'account personale successivo va conservato.

## Candidato e ambiente

- PR100, branch `cloud/restart-20261215`; codice applicativo `7eff86627014b6ce64a42e85438b4e02e20913a9`.
- Deployment `dpl_35tPDhUp6PkBxHD95QvRs3fVN8V7`, READY su `9c4c71f7ddf7952346601fa2ee8368264e496d0f`, target Preview (nel risultato API `target: null`). Il confronto GitHub da `7eff866` a `9c4c71f` contiene soltanto file in `docs/`: il codice già collaudato non è cambiato.
- Team Vercel `team_hWisKJxYWrN5qyiY4Rq032ic`, progetto `prj_XpMUJPpAssfvcBqyKx2SPrsXhizT`. SSO conservato, `all_except_custom_domains`; nessuna creazione di link con bypass.
- Supabase **Il Budget degli Sposi - Feste PR100**, organizzazione scelta `odgibpuzxasngrsudukz`, piano Free. Nessun servizio a pagamento attivato. QA condiviso, Production e lavoro Lenovo non modificati.

## Installazione verificata

I quattro blocchi baseline 000–003 sono stati confrontati con il file canonico: contenuti identici. La ripresa è partita dal carattere 55390 e ha applicato soltanto il resto della baseline, poi le 60 migrazioni della sequenza `scripts/rebuild-local-supabase.sh` e le tre migrazioni celebrazioni. Il preflight delle sedute Branch53 è stato eseguito prima della relativa migrazione.

Risultato: **65 tabelle public, 5 private, 68 voci di ledger**. I digest delle istruzioni conservate nel ledger coincidono con tutti i sorgenti locali attesi. Il manifest `INSTALLAZIONE_SUPABASE_PR100.json` conserva ordine, percorsi, intervalli della baseline, versioni applicate, MD5 osservati e SHA-256 dei sorgenti. Nessuna identità o dato reale trasferito.

Le quattro RPC del planner sono presenti, eseguibili da service_role e negate ad anon/authenticated. I drill `database/tests/celebration_preview_create.sql` e `database/tests/celebration_workspace.sql` hanno eseguito tutte le asserzioni senza errori sul target dedicato, con rollback delle fixture. Il ledger è un riscontro di installazione, non sostituisce queste prove funzionali.

## Configurazione effettiva

I cinque override sono limitati al **solo branch** `cloud/restart-20261215`, ambiente `preview`. I default condivisi e le variabili Production sono conservati.

| Variabile | Configurazione |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | URL del solo progetto dedicato |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Chiave publishable moderna dello stesso progetto |
| SUPABASE_EXPECTED_PROJECT_REF | qrfvnvixmbqtezrzjpeu |
| SUPABASE_SERVICE_ROLE_KEY | Chiave server moderna esistente, salvata come Secret tramite UI protetta |
| CELEBRATION_PREVIEW | 1, soltanto su questo branch Preview |

Nessun valore di credenziale è conservato nei documenti, nel repository o nei risultati di collaudo. Il nome storico delle due variabili delle chiavi è compatibile con le chiavi moderne utilizzate. Il collegamento è stato verificato con login reale, creazione e operazioni RPC, oltre alla build READY.

## Collaudo sulla Preview pubblicata

| Percorso | Esito osservato |
| --- | --- |
| Login sintetico e creazione Compleanno in prima persona | PASS; evento e piano creati insieme sul backend dedicato |
| Budget e preventivo | PASS; budget 1200 EUR, preventivo 180 EUR escluso dall'impegnato fino alla conferma |
| Conversione in spesa | PASS; stessa voce, una sola riga expenses verificata via SQL |
| Acconto e saldo | PASS; 50 EUR più 130 EUR, pagato 180 EUR, residuo zero |
| Invitati e contatti | PASS; un ospite confermato, un fornitore e una location personali salvati |
| Programma e checklist | PASS; data e programma salvati, attività completata e scadenze relative conservate al reload |
| Invito | PASS; copia negli appunti, note private escluse dal testo |
| Festa dei 50 anni organizzata da altri | PASS; scenario ristorante, età canonica 50, budget separato 500 EUR |
| Isolamento | PASS; nessuna spesa, ospite, contatto o nota del Compleanno nella festa dei 50 anni |
| Reload e cambio evento | PASS per entrambi; ritorno al Compleanno con importi e programma conservati |
| Logout e nuovo login | PASS; dati privati nascosti dopo uscita e recuperati al rientro |
| Pulizia | PASS; logout verificato prima della rimozione dell'utente e delle fixture |

Queste nuove prove sono state eseguite nel browser Chromium desktop in italiano. Rimangono validi, senza ripeterli, i 22 percorsi autenticati a 360/390px nelle cinque lingue del run `49774061897` sul medesimo codice applicativo: schema e concorrenza PostgreSQL, 116 test/10 suite, TypeScript, 49 controlli PGlite e build PASS. Safari/iOS reale non certificato.

La pulizia è stata limitata alle due feste e all'identità sintetica note, con guardie su proprietario e inventario. Verifica finale: **0 utenti Auth, 0 sessioni, 0 eventi, 0 spese, 0 invitati, 0 contatti personali, 0 piani e 0 ricevute workspace**. Gli audit del provider non sono stati eliminati. Evidenza strutturata: `ESITO_ANTEPRIMA_PRIVATA.json`.

Questi conteggi si riferiscono alla fine del collaudo sintetico, prima della creazione dell'account personale. Il successivo accesso dell'utente è PASS e non richiede una nuova pulizia: conservare account, sessione e dati inseriti nella revisione personale. Nessuna festa personale è stata creata automaticamente dall'agente.

## Limiti e prossima azione

Gli advisor non hanno restituito ERROR. Restano 1 WARN sul search_path di `public.ensure_subcategory` e 8 WARN sulle funzioni SECURITY DEFINER invocabili da authenticated già nello schema canonico. Conservare il riesame prima del rilascio; questo checkpoint non dichiara una certificazione di sicurezza generale. Gli 8 INFO sulle tabelle con RLS senza policy includono tabelle riservate al servizio: non richiedono l'apertura dei dati ai client. Riferimenti: [search_path](https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable), [funzioni SECURITY DEFINER](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).

La prova personale può iniziare da Nuova festa scegliendo Compleanno o Festa dei 50 anni. La scelta della password e il primo login sono stati completati direttamente dall'utente; nessuna credenziale è stata acquisita dall'agente. La registrazione pubblica degli eventi resta invariata.

**Gate backup e rilascio Production: STOP invariato.** Restano export Auth completo, valori sensibili originali Vercel e recupero dei servizi in isolamento. Nessuna nuova richiesta della password DB già acquisita. Comunione, Laurea, Cresima e gli altri eventi richiedono le rispettive fasi; questo PASS non si estende automaticamente a essi. Il pannello Sites non è stato ripubblicato in questa fase.
