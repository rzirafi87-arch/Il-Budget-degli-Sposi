# Ripresa dell'anteprima privata — 21 dicembre 2026

## Stato verificato

- PR100 aperta/draft, branch `cloud/restart-20261215`, HEAD recuperato `05023f062d87ad2e35c42bfdd4550e361c5ea4c4`. Copia cloud ricreata dal remoto e inizialmente pulita. Nessun recupero delle modifiche non pubblicate del Lenovo.
- Codice funzionale `7eff86627014b6ce64a42e85438b4e02e20913a9`. Run [49774061897](https://github.com/rzirafi87-arch/Il-Budget-degli-Sposi/actions/runs/49774061897) ancora SUCCESS. Riletti i log del job `153339926453`: creazione, workspace, concorrenza, collisioni UUID e pulizia PASS; browser `22 passed (2.3m)`. I test del 16 dicembre sono conservati, senza nuova esecuzione o estensione a Safari/iOS reale.
- Progetto Supabase dedicato `qrfvnvixmbqtezrzjpeu`, organizzazione `odgibpuzxasngrsudukz`, nome **Il Budget degli Sposi - Feste PR100**, stato attuale `ACTIVE_HEALTHY`.
- `list_migrations` ed `execute_sql` falliscono entrambi con `28P01: password authentication failed for user "postgres"`. Anche una lettura non modificante fallisce: il ledger e lo schema attuali NON sono verificati. L'applicazione dei blocchi baseline 000–003 e le 44 tabelle restano evidenze storiche del 16 dicembre; non dedurre lo stato attuale o ripetere il blocco 004 alla cieca.
- Il pannello Supabase richiede accesso. Il tentativo con GitHub, indicato dal sito come metodo precedente, termina con HTTP 503 e `upstream connect error or disconnect/reset before headers. reset reason: remote refused stream reset`. Nessun login completato e nessuna password cambiata.
- Vercel: team `team_hWisKJxYWrN5qyiY4Rq032ic`, progetto `prj_XpMUJPpAssfvcBqyKx2SPrsXhizT`. SSO attivo, `all_except_custom_domains`; passwordProtection disattivata. Nessuna modifica alle protezioni.
- Inventario delle variabili letto senza decifrare valori: zero override per `cloud/restart-20261215`, `CELEBRATION_PREVIEW` assente, default Preview condivisi ancora presenti. Nessuna configurazione dedicata applicata. `DATABASE_URL` è definita per Production e Preview: non acquisirne il valore. La ricerca nel runtime `src` non mostra utilizzi di `DATABASE_URL` o `POSTGRES_*`; il planner usa i client Supabase.

**Anteprima persistente funzionale: BLOCCATA dall'accesso al backend.** Nessun nuovo PASS remoto dello schema o link navigabile dichiarato. Nessuna migrazione, scrittura dati, modifica Vercel, attivazione del flag, nuovo servizio o costo eseguiti durante questa ripresa. Backup e rilascio Production restano STOP.

## Verifica dell'inventario preparato

Eseguito il nuovo SQL in PGlite 0.6.1 con sole fixture sintetiche e transazioni READ ONLY. Tre scenari PASS: schema assente senza errori, oggetti presenti con RPC riservate al servizio, rilevazione di RLS disattivata e permesso EXECUTE concesso ad anon. Nessun collegamento al database ospitato durante questa verifica; non è un PASS dello schema remoto. Il collaudo applicativo del 16 dicembre non è stato ripetuto.

## Ripartenza dopo il ripristino dell'accesso

1. Verificare nel pannello il nome e il ref del solo progetto dedicato; eseguire `INVENTARIO_ANTEPRIMA.sql`. Il file legge esclusivamente cataloghi PostgreSQL e permessi, senza dati applicativi o credenziali.
2. Individuare il ledger dei blocchi già applicati, poi confrontare oggetti e definizioni con baseline e migrazioni canoniche del repository. L'inventario non certifica parità dello schema. Non usare `scripts/rebuild-local-supabase.sh` sul target parzialmente installato: è lo script di ricostruzione dello stack locale.
3. Ricostruire il punto esatto di interruzione e completare solo gli SQL mancanti, in transazioni. La sequenza canonica è in `scripts/rebuild-local-supabase.sh`; le tre migrazioni celebrazioni, in ordine, sono `20261129084925`, `20261215153635`, `20261215175000`. Non avviare alcun replay prima della riconciliazione. Conservare file esatti, digest, transazioni, esiti e checkpoint dei blocchi per la prossima ripresa.
4. Verificare le colonne richieste, RLS, permessi, le quattro RPC e il wrapper autorevole di accesso; confermare il completamento nel ledger. Controllare anche la visibilità delle RPC attraverso REST.
5. Configurare il gruppo seguente esclusivamente come override del branch `cloud/restart-20261215`, target `preview`. Acquisire la credenziale server del nuovo progetto tramite canale protetto e inserirla come Secret, senza chat, repository o log. Non sostituire i default condivisi.

| Variabile | Valore / origine | Destinazione |
| --- | --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | https://qrfvnvixmbqtezrzjpeu.supabase.co | Preview del solo branch |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Chiave pubblica dello stesso progetto, compatibile con il client esistente | Preview del solo branch |
| SUPABASE_EXPECTED_PROJECT_REF | qrfvnvixmbqtezrzjpeu | Preview del solo branch |
| SUPABASE_SERVICE_ROLE_KEY | Credenziale server dello stesso progetto; Secret | Preview del solo branch |
| CELEBRATION_PREVIEW | 1, soltanto dopo i controlli del backend e delle quattro variabili precedenti | Preview del solo branch |

6. Creare un deployment **Preview** del candidato verificato e conservare SSO/audience. Nessuna promozione o modifica di main. Verificare il collegamento reale su `/it/anteprima/feste`: login, creazione di entrambi gli eventi, budget, preventivo, acconto/saldo, invitati, contatti, ricaricamento, nuovo accesso e cambio evento. Usare fixture sintetiche nel solo target e rimuoverle al termine. Non rieseguire l'intera matrice storica senza una variazione che lo richieda.
7. Consegnare il link solo dopo questa prova, con SHA/deployment/target/esito/limiti; aggiornare checklist, riepilogo persistente e PR100.

Il passaggio richiesto all'utente è l'accesso al pannello Supabase nel browser condiviso. Non è richiesta la password del database Production. Il completamento dell'anteprima resta distinto dal gate di recupero configurazioni e dall'autorizzazione al rilascio pubblico.
