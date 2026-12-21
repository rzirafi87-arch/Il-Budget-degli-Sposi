# Celibato e nubilato - candidato privato, 21 dicembre 2026

Estensione autorizzata dall'utente: addio al celibato e addio al nubilato organizzati da amici/testimoni o da uno dei futuri sposi. Branch separato dalla PR100, basato su 05023f062d87ad2e35c42bfdd4550e361c5ea4c4. Nessuna riscrittura del lavoro dell'altra chat.

Implementati nel planner privato i tipi `bachelor-party` e `bachelorette-party`, con ruolo di chi festeggia o di chi organizza come amico, testimone o futuro coniuge; scenari ristorante, giornata insieme e weekend; programma anche su giorni successivi; checklist e inviti nelle cinque lingue. Eta non applicabile. La creazione e il workspace riutilizzano eventi, spese, pagamenti, invitati e contatti canonici, controllo dell'evento corrente e retry idempotenti. Le note private restano escluse dagli inviti.

Migrazione proposta: `20261221090000_prewedding_celebration_support.sql`, sostituzione mirata delle sei funzioni esistenti, senza riscrivere le migrazioni storiche. Applicazione soltanto su stack di test effimero. Nessuna migrazione a QA condiviso, anteprima persistente PR100 o Production. Tipi pubblici ancora disabilitati e route/API bloccate in Production.

Controlli locali: 126 test in 11 suite PASS; TypeScript PASS; 67 controlli SQL su PostgreSQL WASM/PGlite 0.6.1 PASS, comprendenti i controlli storici e i due nuovi tipi. Non certificano lo schema completo Supabase o la concorrenza. Build locale e CI completa ancora da concludere al salvataggio di questo checkpoint.

Predisposti test full-schema per creazione, replay, pagamenti canonici, ruoli e isolamento e ampliamento del lifecycle autenticato ai quattro tipi nelle cinque lingue, mantenendo i test preesistenti. Nessuna estensione automatica dei PASS storici ai due nuovi eventi; Safari/iOS reale non certificato.

Materiali: il perimetro editoriale passa da 13 a 15 eventi. I pacchetti dei 13 eventi e il checkpoint con 39 fotografie orizzontali e una verticale sono recuperabili nei file salvati del progetto. Restano da chiudere correzioni fotografiche, versioni mobile, contenuti e immagini dei due nuovi eventi, struttura definitiva, verifica degli allegati e consegna. L'app completa non e ancora dichiarata pronta al lancio. Nessun servizio a pagamento o modifica Production.

Prossima azione: leggere gli esiti della CI sul candidato pubblicato, correggere eventuali errori, completare il pacchetto fotografico/editoriale dei 15 eventi e aggiornare questo checkpoint con evidenze sullo SHA finale.
