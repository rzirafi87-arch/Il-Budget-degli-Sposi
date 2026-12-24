# Integrazione e perimetro verificato

Questi materiali non attivano automaticamente gli eventi. Il registro conserva disponibilità pubblica disattivata. Il JSON editoriale usa chiavi nuove e non sovrascrive i testi precedentemente approvati.

Gli slug canonici sono quelli di registry-map.json. Conservare le normalizzazioni engagement→engagement-party, babyshower→baby-shower e genderreveal→gender-reveal. Le pagine storiche Laurea/Cresima hanno percorsi diversi dal registro: la mappa elenca i file realmente letti. Non collegare i nuovi flussi a un endpoint legacy che seleziona il primo evento trovato.

Per i primi 13 eventi: integrare creazione/rientro, programma, checklist, budget e pagamenti canonici, invitati e messaggi; poi verificare isolamento, cambio evento e salvataggi su ciascun percorso. Nessun PASS applicativo viene dedotto dal materiale editoriale.

Per celibato e nubilato: implementazione nella PR101, codice 2ba9af8c759a6a9d86e4b79640ca9bd29048c6f3. CI completa run 50786849917: 42 casi autenticati nelle cinque lingue a 360/390 px PASS, schema/concorrenza/cleanup PASS. Build, TypeScript, 126 test e 67 PGlite PASS. Migrazione 20261221090000 soltanto nello stack effimero dei test; il progetto persistente PR100 non è stato modificato da questa lavorazione. La UI non implementa un motore automatico per quote o rimborsi. Safari/iOS reale non è certificato.

Per le immagini usare picture con source mobile a max-width 639 px e img wide, alt dalla lingua corrente, width/height nativi del manifest, object-fit cover nel riquadro di progetto. Testo e pulsanti restano HTML separato. Il caso decorativo richiede alt vuoto. La galleria è un’anteprima del materiale, non una preview autenticata dell’app.

Il rilascio pubblico resta subordinato al checkpoint del progetto. Nessun merge, servizio a pagamento o modifica Production è incluso in questa consegna.
