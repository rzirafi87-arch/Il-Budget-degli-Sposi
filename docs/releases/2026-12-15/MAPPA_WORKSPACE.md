# Compleanno / Festa dei 50 anni — fonti e verifica

Il percorso privato è `/[locale]/anteprima/feste`. Route e API richiedono `CELEBRATION_PREVIEW=1` e rifiutano `VERCEL_ENV=production`. Il registro pubblico non cambia. Questo documento descrive il candidato; gli esiti autorevoli restano nel checkpoint e nella checklist canonica.

| Area | Fonte autorevole | Comportamento del candidato |
|---|---|---|
| Creazione | `events` + `celebration_party_plans` | RPC PR100 atomica; stessa identità e richiesta nei retry incerti |
| Rientro e cambio | `current-event`, membership e cookie server | Elenco completo degli eventi autorizzati; selezione confermata prima di navigare; identità mostrata verificata da ogni API |
| Budget | `events.total_budget`, `events.currency` | Budget modificabile; valuta bloccata quando esistono spese |
| Preventivi e spese | `expenses` | Preventivo con stato quote; accettazione aggiorna lo stesso UUID; preventivi esclusi dall'impegnato |
| Acconti e saldo | `expenses.paid_amount`, `payment_installments` | Append idempotente con UUID pagamento; saldo = impegnato meno pagato; nessuna seconda spesa per l'acconto |
| Invitati e conferme | `guests` | Modifica per UUID con risposte in attesa/presente/assente; nessuna sostituzione distruttiva dell'elenco |
| Catalogo fornitori | `saved_suppliers` + snapshot canonici | Preventivo e scelta aggiornati nella selezione; collegamento spesa allo stesso saved supplier |
| Catalogo location | `saved_locations` con ruolo party | Preventivo e scelta; una location scelta per ruolo, aggiornamento atomico |
| Contatti personali | `event_private_catalog_records` | Snapshot originale immutabile e modifiche negli override; non pubblicati nel catalogo globale |
| Dettagli, programma, checklist | `celebration_party_plans` | Modulo PR99/100 e revisione ottimistica conservati; scadenze relative, data facoltativa |
| Invito | Proiezione esplicita del piano | Testo nelle cinque lingue; note private e pagamenti esclusi; copia negli appunti con fallback |
| Concorrenza | Versioni e ricevute workspace | Metadati senza importi duplicati; lock evento, revisioni e invalidazione su modifiche canoniche |

Le ricevute workspace contengono i dati privati della richiesta per confrontare esattamente i retry: RLS attiva e nessun privilegio per anon/authenticated. RPC service-only; attore ricavato dall'autenticazione. Gli upsert proteggono l'evento anche quando una chiave UUID collidente proviene da una transazione concorrente non ancora visibile.

## Runner e limiti

- Unit/API/UI: suite dedicate alle celebrazioni, creazione, piano, workspace e gate privato.
- SQL: `database/tests/celebration_workspace.sql` sullo schema completo effimero; transazione e rollback finale.
- Concorrenza: `scripts/tests/celebration-workspace-concurrency.mjs`, solo database loopback; replay concorrente, depositi concorrenti, pagamento oltre il residuo e collisioni UUID tra feste.
- Browser: `playwright.celebrations.config.ts`, Chromium con touch/mobile a360/390px, IT/EN/FR/ES/DE,22 casi senza skip consentiti nel PASS conclusivo. Accesso reale Supabase, nessun mock della persistenza; nessun dispositivo Safari/iOS reale.
- Il browser processo non eredita la service key; trace, video e screenshot disattivati. Identità e dati sintetici rimossi al termine, stack distrutto anche in caso di errore.
- Una build Vercel READY con flag disattivato non è un'anteprima funzionale. Lo stack CI effimero non è un backend persistente per il link di anteprima.

## Vincoli di continuità

Nessun servizio a pagamento, merge o modifica Production. Le tre migrazioni celebrazioni e i prerequisiti canonici sono stati applicati anche al solo target gratuito dedicato qrfvnvixmbqtezrzjpeu il 21 dicembre, dopo riconciliazione dei blocchi. Preview collegata e collaudata: prevale docs/releases/2026-12-21/ANTEPRIMA_PRIVATA.md. QA condiviso e audience conservati. Backup configurazioni ancora STOP; password DB non richiesta nuovamente. Le modifiche locali Lenovo restano da riconciliare separatamente.
